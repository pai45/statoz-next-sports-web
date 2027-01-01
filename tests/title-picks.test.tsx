import assert from "node:assert/strict";
import test from "node:test";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { payoutForStake, stakeLimit, ticketAnswers, type PickMarket, type PickPosition } from "../src/domain/predictions";
import { AuthProvider } from "../src/features/auth/components/auth-provider";
import { readEconomy } from "../src/features/economy";
import { kindOf, teamForMarketOutcome } from "../src/features/matches/market-team";
import { PickCover } from "../src/features/matches/match-page/picks";
import { MarketDetailScreen } from "../src/features/picks/components/market-detail-screen";
import { AnswerList } from "../src/features/picks/components/more-answers";
import { findAnswers, lineColors } from "../src/features/picks/market-detail-presentation";
import { createPickOrderSubmission, placementError, quotePickOrder } from "../src/features/picks/order";
import { placePick, readPicks } from "../src/features/picks/state/picks-store";
import { leagueHubById } from "../src/mocks/leagues";
import { teamPageFor } from "../src/mocks/leagues/pages";
import { pickMarketById, pickMarkets } from "../src/mocks/picks";
import { titlePickLimitOz } from "../src/mocks/picks/title-picks";

const router = { push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {} } as never;
const render = (node: ReactNode) => renderToStaticMarkup(<AppRouterContext.Provider value={router}><AuthProvider>{node}</AuthProvider></AppRouterContext.Provider>);
const nba = pickMarketById("demo_nba_2027_champion")!, ucl = pickMarketById("demo_ucl_2027_champion")!, f1 = pickMarketById("demo_f1_2027_drivers_champion")!;
const titles = [nba, ucl, f1];
const answer = (market: PickMarket, id: string) => market.outcomes.find((outcome) => outcome.id === id)!;
const bet = (market: PickMarket, outcomeId: string, stakeOz: number, status: PickPosition["status"] = "pending") => ({ id: `${outcomeId}-${stakeOz}`, marketId: market.id, outcomeId, stakeOz, averageProbabilityPercent: answer(market, outcomeId).probabilityPercent, status }) as PickPosition;
const ids = (outcomes: { id: string }[]) => outcomes.map(({ id }) => id);

test("everybody who plays for a title can be backed, and the chances add up to 100", () => {
  assert.deepEqual(titles.map(({ outcomes }) => outcomes.length), [30, 36, 22]);
  for (const { id, outcomes } of titles) {
    assert.equal(new Set(ids(outcomes)).size, outcomes.length, id);
    assert.equal(new Set(outcomes.map(({ label }) => label)).size, outcomes.length, id);
    assert.equal(outcomes.reduce((sum, { probabilityPercent }) => sum + probabilityPercent, 0), 100, id);
    outcomes.slice(1).forEach((outcome, at) => assert.ok(outcomes[at].probabilityPercent >= outcome.probabilityPercent, `${id}: ${outcome.label}`));
    for (const { label, color } of outcomes) assert.match(color ?? "", /^#[0-9a-f]{6}$/i, label);
  }
  // Bets are saved on these.
  assert.deepEqual(titles.map(({ outcomes }) => ids(outcomes.slice(0, 3)).join()), ["bos,okc,lal", "rma,mci,bay", "ver,nor,lec"]);
});

test("every team wears its own crest, never that of a side in another league with the same letters", () => {
  for (const market of [nba, ucl]) {
    const crests = market.outcomes.map((outcome) => ({ outcome, team: teamForMarketOutcome(market, outcome) }));
    for (const { outcome, team } of crests) {
      assert.match(team?.shortName ?? "", /^[A-Z]{3}$/, outcome.label);
      if (outcome.crest) assert.equal(team!.name, outcome.label);
    }
    assert.equal(new Set(crests.map(({ team }) => team!.shortName)).size, crests.length, market.id);
  }
});

test("a ticket shows the likeliest three and the way to the others, or the one of them you asked for or backed", () => {
  for (const market of titles) assert.deepEqual([ticketAnswers(market).shown.length, ticketAnswers(market).others.length], [3, market.outcomes.length - 3], market.id);
  const fourth = (positions: PickPosition[], asked?: string) => ticketAnswers(nba, positions, asked).shown[3]?.id;
  assert.equal(fourth([], "gsw"), "gsw");
  assert.equal(fourth([bet(nba, "bos", 10), bet(nba, "den", 10), bet(nba, "gsw", 10)]), "den");
  assert.equal(fourth([bet(nba, "den", 10)], "gsw"), "gsw");
  assert.equal(fourth([bet(nba, "bos", 10)], "okc"), undefined);
  // Picks with up to four answers stay as they are.
  for (const market of pickMarkets.filter(({ outcomes }) => outcomes.length <= 4)) assert.deepEqual(ticketAnswers(market), { shown: market.outcomes, others: [] }, market.id);
});

test("once it is over the ticket shows who won and whom you backed", () => {
  const over: PickMarket = { ...nba, status: "settled", resolved: true, resolvedOutcomeId: "uta" };
  assert.deepEqual(ids(ticketAnswers(over, [bet(nba, "gsw", 10)]).shown), ["bos", "okc", "gsw", "uta"]);
  assert.deepEqual(ids(ticketAnswers(over, ["gsw", "den", "mia", "sac", "por"].map((id) => bet(nba, id, 10))).shown), ["den", "gsw", "mia", "uta"]);
  const html = render(<MarketDetailScreen market={over} />);
  assert.match(html, />Won</);
  assert.doesNotMatch(html, /More teams|<form/);
});

test("the page has three sides and one for everybody else, and a line for each side", () => {
  for (const market of titles) {
    const html = render(<MarketDetailScreen market={market} />).split(/<section class="[^"]*\bmore"/)[0], kind = kindOf(market), others = market.outcomes.length - 3;
    assert.equal(html.match(/class="side"/g)?.length, 4, market.id);
    assert.match(html, new RegExp(`aria-expanded="false" aria-label="More ${kind}s, ${others} to choose from"`));
    assert.match(html, new RegExp(`<b>\\+${others}</b>`));
    assert.equal(/class="ends"[^>]*>(.*?)<\/ul>/.exec(html)?.[1].match(/<li/g)?.length, 3, market.id);
  }
  // Whoever takes the fourth side gets a line of a colour of their own.
  for (const market of titles) for (const { id } of ticketAnswers(market).others) {
    const { shown } = ticketAnswers(market, [], id);
    assert.deepEqual(Object.keys(lineColors(market, shown)), ids(shown), id);
    assert.equal(new Set(Object.values(lineColors(market, shown))).size, 4, `${market.id}: ${id}`);
  }
});

test("the list starts with nine, says how many there are and marks the one on the ticket and the ones you backed", () => {
  const list = (market: PickMarket, positions: PickPosition[] = [], current?: string) => render(<AnswerList market={market} others={ticketAnswers(market).others} positions={positions} current={current ? answer(market, current) : undefined} onPick={() => {}} onClose={() => {}} />);
  for (const market of titles) {
    const html = list(market), kind = kindOf(market);
    assert.equal(html.match(/class="answer"/g)?.length, 9, market.id);
    assert.ok(html.includes(`placeholder="Search all ${market.outcomes.length} ${kind}s"`) && html.includes(`Show all ${market.outcomes.length - 3}<`), market.id);
  }
  const html = list(nba, [bet(nba, "den", 10)], "gsw");
  assert.match(html, /aria-pressed="true" aria-label="Golden State Warriors, 4% chance"/);
  assert.match(html, /aria-label="Denver Nuggets, 8% chance, you have Oz on it"/);
});

test("the search goes by the start of a word, by letters, without accents, and only then by a part of a word", () => {
  const found = (market: PickMarket, query: string) => ids(findAnswers(market, query)).join();
  for (const query of ["gsw", "GOLDEN st", " warriors ", "state"]) assert.equal(found(nba, query), "gsw", query);
  assert.equal(found(nba, "la"), "lal,lac");
  assert.equal(found(nba, "wolves"), "min");
  assert.equal(found(nba, "76"), "phi");
  for (const [query, id] of [["atletico", "atm"], ["bodo", "bod"], ["glimt", "bod"], ["saint-germain", "psg"], ["psg", "psg"], ["man city", "mci"], ["fenerbahce", "fen"], ["inter", "int"]]) assert.equal(found(ucl, query), id, query);
  assert.equal(found(f1, "perez"), "per");
  assert.equal(found(f1, "hulk"), "hul");
  for (const query of ["zzz", "zzzz", "-", "  "]) assert.equal(found(nba, query), "", query);
});

test("no answer of a title pick pays more than the limit, and the largest stake is the last that stays within it", () => {
  for (const market of titles) {
    assert.equal(market.maxPayoutOz, titlePickLimitOz);
    for (const outcome of market.outcomes) {
      const most = stakeLimit(market, outcome), p = outcome.probabilityPercent;
      assert.ok(most > 0 && payoutForStake(most, p) <= titlePickLimitOz && payoutForStake(most + 1, p) > titlePickLimitOz, `${outcome.label}: ${most}`);
    }
  }
  const utah = answer(nba, "uta"), rich = 50_000;
  assert.equal(stakeLimit(nba, utah), 100);
  assert.equal(quotePickOrder(nba, utah, 100, rich).maxPayoutOz, 10_000);
  assert.deepEqual([quotePickOrder(nba, utah, 100, rich).error, quotePickOrder(nba, utah, 100, rich).note], [null, "This pick pays 10,000 Oz at most."]);
  assert.equal(quotePickOrder(nba, utah, 101, rich).error, "This pick pays 10,000 Oz at most. Stake up to 100.");
  assert.equal(quotePickOrder(nba, utah, 1, rich).maxStake, 100);
  // With less than that to spend, it is the balance that counts.
  assert.deepEqual([quotePickOrder(nba, utah, 40, 40).error, quotePickOrder(nba, utah, 40, 40).note, quotePickOrder(nba, utah, 40, 40).maxStake], [null, null, 40]);
  assert.match(quotePickOrder(nba, utah, 41, 40).error!, /balance/);
});

test("your open bets on the same answer count towards the limit, others and finished ones do not", () => {
  const utah = answer(nba, "uta"), sixty = bet(nba, "uta", 60);
  assert.equal(stakeLimit(nba, utah, [sixty]), 40);
  assert.equal(stakeLimit(nba, utah, [sixty, bet(nba, "mia", 90), bet(nba, "uta", 30, "lost"), { ...sixty, marketId: "another" }]), 40);
  assert.equal(stakeLimit(nba, utah, [sixty, bet(nba, "uta", 40)]), 0);
  assert.equal(stakeLimit(nba, utah, [bet(nba, "uta", 900)]), 0);
  assert.match(quotePickOrder(nba, utah, 1, 1000, [sixty, bet(nba, "uta", 40)]).error!, /already reach that/);
  const place = () => assert.fail("nothing may be placed");
  assert.match(createPickOrderSubmission().submit({ market: nba, outcome: utah, stakeOz: 41, balanceOz: 1000, positions: [sixty] }, { authorize: () => true, place }).error!, /up to 40/);
});

test("the store holds the limit too, whatever the page asks for", () => {
  const saved = new Map<string, string>();
  Object.assign(globalThis, { window: { localStorage: { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => void saved.set(key, value) }, addEventListener() {}, removeEventListener() {} } });
  try {
    const before = readPicks().positions.length, coins = readEconomy().coins, utah = { marketId: nba.id, outcomeId: "uta" };
    assert.deepEqual(placePick({ ...utah, stakeOz: 101 }), { ok: false, reason: "limit" });
    assert.ok(placePick({ ...utah, stakeOz: 70 }).ok);
    assert.deepEqual(placePick({ ...utah, stakeOz: 31 }), { ok: false, reason: "limit" });
    assert.ok(placePick({ ...utah, stakeOz: 30 }).ok);
    assert.deepEqual(placePick({ ...utah, stakeOz: 1 }), { ok: false, reason: "limit" });
    // A bet that is refused takes no coins.
    assert.deepEqual([readPicks().positions.length, readEconomy().coins], [before + 2, coins - 100]);
  } finally { Reflect.deleteProperty(globalThis, "window"); }
  assert.ok(placementError("limit"));
});

test("only the title picks have a limit", () => {
  assert.deepEqual(pickMarkets.filter(({ maxPayoutOz }) => maxPayoutOz != null).map(({ id }) => id).toSorted(), titles.map(({ id }) => id).toSorted());
  const other = pickMarketById("laliga_title_2027")!;
  assert.equal(quotePickOrder(other, other.outcomes[2], 50_000, 50_000).error, null);
});

test("a small ticket has the way to the others too, straight to the list, and a team's own page shows that team", () => {
  const cover = (market: PickMarket, props = {}) => render(<PickCover market={market} positions={[]} onPick={() => {}} onClaim={() => {}} {...props} />);
  for (const market of titles) {
    const html = cover(market);
    assert.match(html, /data-count="4"/, market.id);
    assert.ok(html.includes(`href="/picks/${market.id}#more"`) && html.includes(`More ${kindOf(market)}s</span><b>+${market.outcomes.length - 3}</b>`), market.id);
  }
  const held = cover(nba, { positions: [bet(nba, "gsw", 25)] });
  assert.match(held, /Pick Golden State Warriors, 4% chance, you have 25 coins on it/);
  assert.doesNotMatch(held, /#more/);
  const hub = leagueHubById("nba")!;
  for (const { id, name } of hub.teams) {
    const data = teamPageFor("nba", id)!, title = data.markets.find((market) => market.id === nba.id);
    assert.ok(title, name);
    assert.ok(cover(title, { team: data.team }).includes(`aria-label="Pick ${name},`), name);
  }
});
