import assert from "node:assert/strict";
import test from "node:test";
import { sportFixtures } from "../src/mocks/matches";
import { pickMarkets, pickMarketsForMatch } from "../src/mocks/picks/catalog";
import { matchDayMarkets } from "../src/mocks/picks/match-day";

// Yesterday to tomorrow in Indian time, around the demo's 25 August.
const from = Date.parse("2026-08-23T18:30:00Z"), to = Date.parse("2026-08-26T18:30:00Z");
const matchDay = sportFixtures.filter((match) => Date.parse(match.kickoff) >= from && Date.parse(match.kickoff) < to);

test("every match from yesterday to tomorrow has a pick on who wins", () => {
  assert.ok(matchDay.length >= 30);
  for (const match of matchDay) assert.ok(pickMarketsForMatch(match.id).some((market) => market.type === "match"), match.id);
  assert.equal(new Set(pickMarkets.map((market) => market.id)).size, pickMarkets.length);
});

test("chances and their history always add up to 100", () => {
  const ids = new Set(matchDayMarkets.map((market) => market.id));
  for (const market of pickMarkets.filter((entry) => ids.has(entry.id))) {
    assert.equal(market.outcomes.reduce((sum, outcome) => sum + outcome.probabilityPercent, 0), 100, market.id);
    for (const point of market.priceHistory ?? []) assert.equal(Object.values(point.percentsByOutcome).reduce((sum, percent) => sum + percent, 0), 100, market.id);
  }
});

test("a finished match settles its picks on one of the choices, and an open match settles none", () => {
  for (const match of matchDay) for (const market of matchDayMarkets.filter((entry) => entry.matchId === match.id)) {
    if (match.status !== "finished") { assert.equal(market.resolvedOutcomeId, undefined, market.id); continue; }
    assert.ok(market.outcomes.some((outcome) => outcome.id === market.resolvedOutcomeId), market.id);
    if (market.type !== "match") continue;
    const [home, away] = [match.homeScore, match.awayScore].map((score) => Number.parseInt(String(score), 10));
    const winner = home === away ? "draw" : (home > away ? match.home : match.away).shortName.toLowerCase();
    assert.equal(market.resolvedOutcomeId, winner, market.id);
  }
});
