import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { marketCanBuy, ticketAnswers, type PickMarket, type PickPosition } from "../src/domain/predictions";
import { AuthProvider } from "../src/features/auth/components/auth-provider";
import { readEconomy } from "../src/features/economy";
import { isDrawOutcome } from "../src/features/matches/market-team";
import { apart } from "../src/features/matches/match-page/colors";
import { MarketDetailScreen } from "../src/features/picks/components/market-detail-screen";
import { revealForBatch, revealForPosition } from "../src/features/picks/components/pick-overlays";
import { Swap } from "../src/features/picks/components/pick-parts";
import { PicksScreen } from "../src/features/picks/components/picks-screen";
import { answersInOrder, chartScale, historyRanges, lineColors, matchOf, paidBack, pickHeading, pickSubject, scoreOf, spaceLabels } from "../src/features/picks/market-detail-presentation";
import { quotePickOrder } from "../src/features/picks/order";
import { betSummary, MyBets } from "../src/features/picks/components/my-bets";
import { openPicksLike, placePick, readPicks, settleAllClaimable, selectPositionsForMarket } from "../src/features/picks/state/picks-store";
import { matchDemoAnchor } from "../src/mocks/matches/anchor";
import { matchById } from "../src/mocks/matches/catalog";
import { pickMarketById, pickMarkets } from "../src/mocks/picks";

const router = { push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {} } as never;
const render = (node: ReactNode) => renderToStaticMarkup(<AppRouterContext.Provider value={router}><AuthProvider>{node}</AuthProvider></AppRouterContext.Provider>);
/** What is on the screen, without what is only read out. */
const seen = (html: string) => html.replace(/<(\w+)[^>]*class="sr-only"[^>]*>.*?<\/\1>/g, "").replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const pick = (id: string) => pickMarketById(id)!;
/** A pick's page without the tickets of the other picks under it. */
const page = (market: PickMarket) => render(<MarketDetailScreen market={market} />).split(/<section class="[^"]*\bmore"/)[0];
const names = (market: PickMarket) => answersInOrder(market).map(({ label }) => label);

test("every pick has a page: each answer once, a chance or a result on it, and a stake only while it is open", () => {
  for (const market of pickMarkets) {
    const html = page(market), text = seen(render(<MarketDetailScreen market={market} />));
    assert.equal(html.match(/<h1/g)?.length, 1, market.id);
    // A season pick with a whole league in it has three sides and one for everybody else (title-picks.test.tsx).
    assert.equal(html.match(/class="side"/g)?.length, Math.min(4, market.outcomes.length), market.id);
    assert.equal(/<form/.test(html), marketCanBuy(market), market.id);
    assert.equal(/>Won</.test(html), market.status === "settled", market.id);
    assert.doesNotMatch(text, /NaN|undefined|null|\[object|Invalid/, market.id);
    // Two crests and their chances already ask it.
    assert.doesNotMatch(text, /who wins/i, market.id);
  }
});

test("every answer has its own line on the chart, in a colour you can tell from the others", () => {
  for (const market of pickMarkets) {
    const { shown } = ticketAnswers(market), all = Object.values(lineColors(market, shown));
    assert.equal(all.length, shown.length, market.id);
    for (const [index, color] of all.entries()) for (const other of all.slice(index + 1)) assert.ok(apart(color, other) > 75, `${market.id}: ${color} and ${other}`);
    const ends = /class="ends"[^>]*>(.*?)<\/ul>/.exec(page(market))?.[1];
    if (ends) assert.equal(ends.match(/<li/g)?.length, shown.length, market.id);
  }
});

test("the chart stops at today, or at the close", () => {
  for (const market of pickMarkets) for (const { at } of market.priceHistory ?? []) {
    assert.ok(Date.parse(at) <= Date.parse(matchDemoAnchor) || matchById(market.matchId ?? "") != null, `${market.id}: ${at}`);
    if (market.closesAt) assert.ok(Date.parse(at) <= Date.parse(market.closesAt), `${market.id}: ${at}`);
  }
});

test("the draw stands between the two sides", () => {
  for (const market of pickMarkets.filter(({ outcomes }) => outcomes.length === 3)) {
    const draw = market.outcomes.find((outcome) => isDrawOutcome(market, outcome));
    if (draw) assert.equal(names(market)[1], draw.label, market.id);
  }
  assert.deepEqual(names(pick("epl_liv_mci_both_score")), ["Yes", "No"]);
});

test("a driver goes by the surname, as on the card, and is read out in full", () => {
  const html = page(pick("demo_f1_2027_drivers_champion"));
  assert.match(html, /class="name">Verstappen</);
  assert.match(html, /aria-label="Max Verstappen, \d+% chance"/);
});

test("a title only says what the crests cannot, and a result always names its match", () => {
  assert.equal(pickHeading(pick("epl_liv_mc_winner")), null);
  assert.equal(pickSubject(pick("epl_liv_mc_winner")), "Liverpool v Man City");
  assert.equal(pickHeading(pick("fifa_2026_winner")), "World Cup 2026 winner");
  assert.ok(pickHeading(pick("epl_mu_over_1_5")));
  for (const market of pickMarkets) assert.doesNotMatch(`${pickHeading(market)} ${pickSubject(market)}`, /who wins/i, market.id);
  const settled = pickMarkets.find((market) => market.status === "settled" && !pickHeading(market))!;
  const won = { marketId: settled.id, outcomeId: settled.resolvedOutcomeId!, stakeOz: 90, payoutOz: 200, status: "won" } as PickPosition;
  assert.equal(revealForPosition(won, settled, 1).title, pickSubject(settled));
  assert.equal(revealForPosition(won, settled, 1).verdict, "win");
});

test("a score is shown only once there is one, and never for a match that is over while the pick is open", () => {
  for (const market of pickMarkets) {
    const match = matchOf(market), score = scoreOf(market);
    if (market.status === "upcoming") assert.notEqual(match?.status, "finished", market.id);
    if (score) { assert.notEqual(match?.status, "scheduled", market.id); assert.doesNotMatch(score.join(), /\(/, market.id); }
  }
});

test("stakes can use a single Oz, an arbitrary amount or the entire balance", () => {
  const market = pick("ipl_pjk_rcb_winner"), outcome = market.outcomes[1];
  for (const stake of [1, 9, 57, 100, 1000]) {
    const quote = quotePickOrder(market, outcome, stake, 1000);
    assert.equal(quote.error, null);
    assert.equal(quote.maxStake, 1000);
    assert.equal(quote.maxPayoutOz, Math.floor(stake * 100 / 56));
    assert.equal(quote.balanceAfter, 1000 - stake);
  }
  assert.equal(quotePickOrder(market, outcome, 1, 1).error, null);
});

test("a linked match shows its score including zero, and an unlinked live market can provide its own", () => {
  const live = pick("epl_cfc_new_result");
  assert.deepEqual(scoreOf(live), ["0", "1"]);
  assert.match(seen(page(live)), /Chelsea 0 – 1 .*Newcastle/);
  const unlinked = pick("ipl_pjk_rcb_winner");
  assert.equal(scoreOf(unlinked), null);
  assert.deepEqual(scoreOf({ ...unlinked, homeScore: "150/4 (20 ov)", awayScore: "27/1 (3 ov)" }), ["150/4", "27/1"]);
});

test("the chart uses its height without making a small move look like a leap", () => {
  assert.deepEqual(chartScale([44, 46]), { min: 33, max: 57 });
  assert.deepEqual(chartScale([2, 98]), { min: 0, max: 100 });
  for (const values of [[10, 11], [50], [30, 70], [1, 2]]) { const { min, max } = chartScale(values); assert.ok(min >= 0 && max <= 100 && min < Math.min(...values) && max > Math.max(...values), String(values)); }
});

test("labels that would sit on each other move apart and keep their order", () => {
  assert.deepEqual(spaceLabels([10, 60], 17), [10, 60]);
  for (const places of [[50, 51], [98, 99, 97], [0, 1, 2, 3], [40, 41, 90, 91]]) {
    const spaced = spaceLabels(places, 17), order = places.map((_, index) => index).sort((a, b) => places[a] - places[b]);
    order.slice(1).forEach((label, at) => assert.ok(spaced[label] - spaced[order[at]] >= 17 - 1e-9, String(places)));
    assert.ok(Math.max(...spaced) <= 100 && Math.min(...spaced) >= 0, String(places));
  }
});

test("only ranges that change the picture are offered, the longest first", () => {
  const point = (at: string) => ({ at, percentsByOutcome: {} });
  assert.deepEqual(historyRanges([]), []);
  assert.deepEqual(historyRanges([point("2026-08-24T20:00:00Z"), point("2026-08-24T22:00:00Z")]), ["Day"]);
  assert.deepEqual(historyRanges(["2026-07-01T00:00:00Z", "2026-08-20T00:00:00Z", "2026-08-24T12:00:00Z", "2026-08-25T00:00:00Z"].map(point)), ["All", "Week", "Day"]);
});

test("more picks are open ones of the same sport, the nearest first", () => {
  for (const market of pickMarkets) {
    const more = openPicksLike(market), closes = more.map(({ closesAt }) => Date.parse(closesAt ?? "9999-12-31"));
    assert.ok(more.every((other) => other.id !== market.id && other.sport === market.sport && marketCanBuy(other)), market.id);
    assert.deepEqual(closes, closes.toSorted((a, b) => a - b), market.id);
  }
});

test("a refund and a loss are one figure, a win is two", () => {
  assert.equal(seen(renderToStaticMarkup(<Swap stake={94} back={200} end="won" />)), "94 200");
  assert.equal(seen(renderToStaticMarkup(<Swap stake={70} back={70} end="refunded" />)), "70");
  assert.equal(seen(renderToStaticMarkup(<Swap stake={64} back={0} end="lost" />)), "−64");
  assert.match(renderToStaticMarkup(<Swap stake={64} back={0} end="lost" />), /aria-label="64 Oz lost"/);
  assert.match(renderToStaticMarkup(<Swap stake={112} back={200} />), /aria-label="112 Oz in, 200 Oz to win"/);
});

/** Only a player has picks. */
const loggedIn: [string, string][] = [["statoz.next.sports-web.auth.v2", JSON.stringify({ version: 2, authenticated: true, email: "maya@example.test" })]];

test("repeat bets keep separate stakes, share buttons and locked returns", () => {
  const saved = new Map(loggedIn);
  Object.assign(globalThis, { window: { localStorage: { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => void saved.set(key, value) }, addEventListener() {}, removeEventListener() {} } });
  try {
    const start = readEconomy().coins;
    const bet = (stakeOz: number) => placePick({ marketId: "epl_cfc_new_result", outcomeId: "new", stakeOz });
    assert.equal(bet(2.5).ok, false);
    assert.equal(bet(start + 1).ok, false);
    assert.equal(bet(37).ok, true);
    assert.equal(bet(1).ok, true);
    assert.equal(readEconomy().coins, start - 38);
    const market = pick("epl_cfc_new_result");
    const positions = selectPositionsForMarket(readPicks(), market.id);
    assert.deepEqual(positions.map((p) => p.stakeOz), [1, 37]);
    assert.notEqual(positions[0].id, positions[1].id);
    const html = render(<MyBets market={market} positions={positions} onClaim={() => {}} />);
    assert.match(html, /Share bet on Newcastle, 1 Oz[\s\S]*Share bet on Newcastle, 37 Oz/);
    assert.doesNotMatch(html, /barcode|#000|>Share<|>Bet slip<|Chelsea vs Newcastle result/);
    const summary = betSummary(market, positions[1], "UTC");
    assert.match(summary.text, /Stake 37 Oz · To win 68 Oz/);
    assert.ok(!summary.text.includes(positions[1].id));
    assert.equal(paidBack({ ...market, status: "settled", resolvedOutcomeId: "new" }, positions[1]), 68);
  } finally { Reflect.deleteProperty(globalThis, "window"); }
});

test("claiming everything at once pays once, and a refund is neither won nor lost", () => {
  const saved = new Map(loggedIn);
  Object.assign(globalThis, { window: { localStorage: { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => void saved.set(key, value) }, addEventListener() {}, removeEventListener() {} } });
  try {
    const before = readEconomy().coins, waiting = readPicks().positions.filter(({ status }) => status === "settleable");
    const back = waiting.reduce((sum, position) => sum + paidBack(pick(position.marketId), position), 0);
    const result = settleAllClaimable();
    assert.deepEqual(result, { settledCount: 3, wonCount: 1, refundedCount: 1, stakeOz: 228, payoutOz: 270 });
    assert.equal(back, 270);
    assert.equal(readEconomy().coins, before + 270);
    const { title, subtitle, verdict } = revealForBatch(result, 1);
    assert.deepEqual([title, subtitle, verdict], ["3 picks", "1 won · 1 lost · 1 refunded", "mixed"]);
    assert.equal(settleAllClaimable().settledCount, 0);
    assert.equal(readEconomy().coins, before + 270);
  } finally { Reflect.deleteProperty(globalThis, "window"); }
  const only = (counts: Partial<Parameters<typeof revealForBatch>[0]>) => revealForBatch({ settledCount: 2, wonCount: 0, refundedCount: 0, stakeOz: 10, payoutOz: 0, ...counts }, 0).verdict;
  assert.deepEqual([only({ wonCount: 2 }), only({ refundedCount: 2 }), only({}), only({ wonCount: 1 })], ["win", "voided", "loss", "mixed"]);
});

test("All picks opens with its title, its tabs and a place kept for the tickets", () => {
  const html = render(<PicksScreen />);
  assert.match(html, /<h1[^>]*>All picks<\/h1>/);
  assert.match(html, /aria-busy="true"/);
  for (const label of ["All", "Matches", "Events", "Futures"]) assert.match(html, new RegExp(`<button type="button" aria-pressed="(?:true|false)">${label}</button>`));
});

// Next refuses a selector without a class of its own file, and every page that loads the file fails. Types, lint and the other tests do not notice.
test("every selector of the picks styles holds a class of its own", () => {
  const folder = new URL("../src/features/picks/components/", import.meta.url), files = readdirSync(folder).filter((file) => file.endsWith(".module.css"));
  assert.ok(files.length > 5);
  for (const file of files) {
    const css = readFileSync(new URL(file, folder), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/url\([^)]*\)|"[^"]*"/g, "\"\"");
    for (const [, prelude] of css.matchAll(/([^{};]+)\{/g)) {
      if (/^\s*(@|from\b|to\b|[\d.]+%)/.test(prelude)) continue;
      let depth = 0, selectors = [""];
      for (const letter of prelude) {
        depth += letter === "(" ? 1 : letter === ")" ? -1 : 0;
        if (letter === "," && depth === 0) selectors = [...selectors, ""]; else selectors[selectors.length - 1] += letter;
      }
      for (const selector of selectors) assert.match(selector, /[.#][a-z]/i, `${file}: ${selector.trim()}`);
    }
  }
});
