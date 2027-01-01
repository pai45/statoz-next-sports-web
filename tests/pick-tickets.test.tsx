import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { marketCanBuy, ticketAnswers, type PickMarket, type PickPosition } from "../src/domain/predictions";
import { AuthProvider } from "../src/features/auth/components/auth-provider";
import { PickCover } from "../src/features/matches/match-page/picks";
import { hasMarketOutcomeMark } from "../src/features/matches/components/market-outcome-mark";
import { isDrawOutcome } from "../src/features/matches/market-team";
import { pickAbout, pickTitle } from "../src/features/matches/pick-titles";
import { pickMarkets } from "../src/mocks/picks";

const router = { push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {} } as never;
type Extra = { positions?: PickPosition[]; most?: number; home?: boolean };
const ticket = (market: PickMarket, { positions = [], most, home }: Extra = {}) => renderToStaticMarkup(
  <AppRouterContext.Provider value={router}><AuthProvider><PickCover market={market} positions={positions} about={home ? pickAbout(market) : undefined} most={most} onPick={() => {}} onClaim={() => {}} /></AuthProvider></AppRouterContext.Provider>,
);
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const kind = (html: string) => /<article[^>]*data-kind="(\w+)"/.exec(html)?.[1];
/** Each answer as the ticket shows it, in order. */
const answers = (html: string) => [...html.matchAll(/<b>([^<]+)<\/b>/g)].map(([, shown]) => shown);
const on = (market: PickMarket, outcomeId: string, status: PickPosition["status"], stakeOz = 110) => ({ id: outcomeId, marketId: market.id, outcomeId, stakeOz, shareCount: 2, status }) as PickPosition;
const markets = pickMarkets.filter(({ sport }) => sport !== "tennis");

test("a pick shows every answer once, with the draw between the two sides", () => {
  for (const market of markets) {
    const html = ticket(market), shown = answers(html), draw = market.outcomes.find((outcome) => isDrawOutcome(market, outcome));
    // A season pick with a whole league in it has the first three, and the way to the others as its fourth.
    const own = ticketAnswers(market).shown, count = Math.min(4, market.outcomes.length);
    assert.equal(shown.length, count, market.id);
    assert.match(html, new RegExp(`data-count="${count}"`), market.id);
    if (draw && market.outcomes.length === 3) assert.equal(shown[1], draw.id === market.resolvedOutcomeId ? "Won" : `${draw.probabilityPercent}%`, market.id);
    for (const { label, probabilityPercent } of marketCanBuy(market) ? own : []) assert.ok(html.includes(`aria-label="Pick ${label.replace("'", "&#x27;")}, ${probabilityPercent}% chance"`), `${market.id}: ${label}`);
    assert.equal(/<button/.test(html), marketCanBuy(market), `${market.id}: only an open pick can be tapped`);
    assert.doesNotMatch(text(html), /NaN|undefined|null|\[object/, market.id);
  }
});

test("away from its match, a ticket still says what it is on", () => {
  for (const market of markets) {
    const html = ticket(market, { home: true }), about = pickAbout(market);
    const crests = market.outcomes.some((outcome) => hasMarketOutcomeMark(market, outcome));
    // A title's figures stand in a tag of their own, so spaces do not count.
    if (market.type === "future") assert.ok(text(html).replace(/ /g, "").startsWith(about.text.replace(/ /g, "")), `${market.id}: ${text(html)}`);
    else if (!crests) assert.ok(about.teams ? about.teams.every(({ name }) => html.includes(`aria-label="${name.replace("&", "&amp;")}"`)) : text(html).includes(about.text), `${market.id}: ${text(html)}`);
    assert.equal(/<h3/.test(ticket(market)), pickTitle(market) != null, `${market.id}: on its own match page it takes only a question for a title`);
  }
});

test("your answer carries your coins, and is read out with them", () => {
  const market = markets.find((one) => one.status === "live" && one.outcomes.length === 3)!, [first] = market.outcomes;
  const html = ticket(market, { positions: [on(market, first.id, "live"), on(market, first.id, "live", 1200)] });
  assert.equal(html.match(/data-held="true"/g)?.length, 1);
  assert.ok(html.includes(`aria-label="Your pick, 1310 coins"`) && text(html).includes("1.3K"));
  assert.match(html, /% chance, you have 1310 coins on it"/);
});

test("only coins that come back are offered in gold", () => {
  const settled = markets.find(({ status }) => status === "settled")!, voided = markets.find(({ status }) => status === "voided")!;
  const lost = settled.outcomes.find(({ id }) => id !== settled.resolvedOutcomeId)!.id;
  const strip = (market: PickMarket, positions: PickPosition[]) => { const html = ticket(market, { positions }); return [/<button[^>]*><span>(\w+)<\/span>/.exec(html)?.[1], kind(html)]; };
  assert.deepEqual(strip(settled, [on(settled, settled.resolvedOutcomeId!, "settleable")]), ["Claim", "ready"]);
  assert.deepEqual(strip(settled, [on(settled, lost, "settleable")]), ["Result", "shut"]);
  assert.deepEqual(strip(settled, [on(settled, lost, "settleable"), on(settled, settled.resolvedOutcomeId!, "settleable")]), ["Claim", "ready"]);
  assert.deepEqual(strip(voided, [on(voided, voided.outcomes[0].id, "settleable")]), ["Refund", "ready"]);
  // Once collected, the stub is the way to the pick again.
  assert.deepEqual(strip(settled, [on(settled, settled.resolvedOutcomeId!, "won")]), [undefined, "shut"]);
  assert.ok(ticket(settled).includes(`href="/picks/${settled.id}"`));
});

test("cut short, a ticket keeps the answer that won and the one you backed", () => {
  const market = markets.find((one) => one.status === "settled" && one.outcomes.length === 4)!;
  const mine = market.outcomes.find(({ id }) => id !== market.resolvedOutcomeId)!;
  const html = ticket(market, { most: 2, positions: [on(market, mine.id, "lost")] });
  assert.deepEqual(answers(html).sort(), [`${mine.probabilityPercent}%`, "Won"].sort());
  assert.ok(text(html).endsWith("All 4"));
});

// Next refuses a selector without a class of its own file, and every page that loads the file fails. Types, lint and the other tests do not notice.
test("every selector of the match pages' styles holds a class of its own", () => {
  const files = ["match-page", "components"].flatMap((folder) => { const at = new URL(`../src/features/matches/${folder}/`, import.meta.url); return readdirSync(at).filter((file) => file.endsWith(".module.css")).map((file) => new URL(file, at)); });
  assert.ok(files.length > 5);
  for (const file of files) {
    const css = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/url\([^)]*\)|"[^"]*"/g, "\"\"");
    for (const [, prelude] of css.matchAll(/([^{};]+)\{/g)) {
      if (/^\s*(@|from\b|to\b|[\d.]+%)/.test(prelude)) continue;
      let depth = 0, selectors = [""];
      for (const letter of prelude) {
        depth += letter === "(" ? 1 : letter === ")" ? -1 : 0;
        if (letter === "," && depth === 0) selectors = [...selectors, ""]; else selectors[selectors.length - 1] += letter;
      }
      for (const selector of selectors) assert.match(selector, /[.#][a-z]/i, `${file.pathname.split("/").at(-1)}: ${selector.trim()}`);
    }
  }
});
