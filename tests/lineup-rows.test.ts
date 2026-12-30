import test from "node:test";
import assert from "node:assert/strict";

import { lineupRows, type MatchDetailLineup } from "../src/domain/matches";
import { allMockMatchIds, matchById, matchDetailFor } from "../src/mocks/matches";

const lineups = allMockMatchIds.flatMap((id) => {
  const match = matchById(id)!;
  if (match.sport !== "football") return [];
  const { homeLineup, awayLineup } = matchDetailFor(match).scoreboard;
  return [homeLineup, awayLineup].filter((lineup) => lineup.players.length).map((lineup) => ({ id, lineup }));
});
const roles = (lineup: MatchDetailLineup) => lineupRows(lineup).map((row) => row.map((player) => player.role).join(" "));

test("every football line-up fills its formation and keeps each player once", () => {
  assert.equal(lineups.length, 18);
  for (const { id, lineup } of lineups) {
    const rows = lineupRows(lineup);
    assert.deepEqual(rows.map((row) => row.length), [1, ...lineup.formation.split("-").map(Number)], `${id} ${lineup.formation}`);
    assert.equal(new Set(rows.flat()).size, 11);
    assert.match(rows[0][0].role, /^G/);
  }
});

test("defenders stand in defence and forwards up front, whatever number they were listed under", () => {
  for (const { id, lineup } of lineups) {
    const rows = lineupRows(lineup);
    for (const player of rows[1]) assert.match(player.role, /^(LB|CB|CD|RB|LWB|RWB)/, `${id} ${player.name} ${player.role}`);
    for (const player of rows[rows.length - 1]) assert.match(player.role, /^(F|CF|LF|RF|ST|LW|RW|AM)/, `${id} ${player.name} ${player.role}`);
  }
});

test("each ESPN shape reads left to right", () => {
  const seen = new Map(lineups.map(({ lineup }) => [`${lineup.formation} ${lineup.players[0].role}`, roles(lineup)]));
  assert.deepEqual(seen.get("4-2-3-1 G"), ["G", "LB CD-L CD-R RB", "LM RM", "AM-L AM AM-R", "F"]);
  assert.deepEqual(seen.get("3-4-2-1 G"), ["G", "CD-L CD CD-R", "LM CM-L CM-R RM", "CF-L CF-R", "F"]);
  assert.deepEqual(seen.get("4-4-2 G"), ["G", "LB CD-L CD-R RB", "LM CM-L CM-R RM", "CF-L CF-R"]);
  assert.deepEqual(seen.get("4-3-3 G"), ["G", "LB CD-L CD-R RB", "LM CM RM", "LF F RF"]);
  assert.deepEqual(seen.get("4-1-4-1 G"), ["G", "LB CD-L CD-R RB", "DM", "LM CM-L CM-R RM", "F"]);
  assert.deepEqual(seen.get("4-2-2-2 G"), ["G", "LB CD-L CD-R RB", "CM-L CM-R", "AM-L AM-R", "CF-L CF-R"]);
});

test("an unknown role falls back to the listed order", () => {
  const players = Array.from({ length: 11 }, (_, index) => ({ name: `P${index}`, number: index + 1, role: index === 4 ? "Libero" : "CM", formationPlace: index + 1 }));
  const rows = lineupRows({ formation: "4-4-2", players });
  assert.deepEqual(rows.map((row) => row.map((player) => player.number)), [[1], [2, 3, 4, 5], [6, 7, 8, 9], [10, 11]]);
});
