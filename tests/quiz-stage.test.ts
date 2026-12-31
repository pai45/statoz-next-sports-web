import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";

import { quizzesFor } from "../src/features/games/hub/rows";
import { nextQuiz } from "../src/features/games/shared/stage/next-quiz";
import { clubCrests } from "../src/features/games/shared/data/club-crests.generated";
import { clubKits } from "../src/features/games/shared/data/club-kits";
import { bingoPuzzles } from "../src/features/games/football-bingo/data/puzzles";
import { gridClubIds } from "../src/features/games/grid/engine/grid";
import { gridGuessLog, type GridDay } from "../src/features/games/grid/state/grid-store";
import { longestRun, runAt } from "../src/features/games/higher-lower/engine/runs";
import { clueLine } from "../src/features/games/guess-player/engine/clue-line";
import { deckFor, playerById } from "../src/features/games/guess-player/engine/deck";
import { portraitPath, poolFor } from "../src/features/games/who-are-ya/engine/pool";
import { poolFor as cardsFor } from "../src/features/games/higher-lower/engine/chain";
import { portraitForCard } from "../src/features/packs/data/portraits";

/** The daily games on the shared stage: what is on it, and where it leads. */

test("after a game comes one already begun, then the next in the day's order, then nothing", () => {
  const quizzes = quizzesFor("football");
  const [first, second, third] = quizzes;
  const all = (state: "new" | "done" | "in-progress") => () => state;
  assert.equal(nextQuiz(quizzes, first, all("new")), second);
  assert.equal(nextQuiz(quizzes, first, (id) => (id === third ? "in-progress" : "new")), third);
  assert.notEqual(nextQuiz(quizzes, second, (id) => (id === third ? "done" : "new")), third);
  assert.equal(nextQuiz(quizzes, first, (id) => (id === quizzes.at(-1) ? "new" : "done")), quizzes.at(-1), "with the day done, Knowledge Arena is left");
  assert.equal(nextQuiz([first], first, all("new")), null);
});

test("a run counts back from the last call and the longest is kept", () => {
  assert.equal(runAt([true, true, false, true]), 1);
  assert.equal(runAt([true, true]), 2);
  assert.equal(runAt([true, false]), 0);
  assert.equal(longestRun([true, true, false, true]), 2);
  assert.equal(longestRun([]), 0);
});

test("every club on a board has a crest, and every Grid club a shirt", () => {
  const axes = new Set(bingoPuzzles.flatMap((puzzle) => [...puzzle.rows, ...puzzle.columns]).map((club) => club.id));
  for (const id of [...axes, ...gridClubIds]) {
    assert.ok(clubCrests[id], `no crest for ${id}`);
    assert.ok(existsSync(`public${clubCrests[id]}`), `no file for ${id}`);
  }
  for (const id of gridClubIds) assert.ok(clubKits[id], `no shirt for ${id}`);
});

test("Grid's nine guesses come back in order, and older days still read", () => {
  const day: GridDay = { dayKey: "2026-12-31", cells: { 4: "a", 0: "b" }, guessesUsed: 3, done: false, tries: [{ cell: 4, id: "x" }, { cell: 4, id: "a" }, { cell: 0, id: "b" }] };
  assert.deepEqual(gridGuessLog(day).map((one) => one.state), ["miss", "hit", "hit", ...Array(6).fill("open")]);
  const older: GridDay = { dayKey: day.dayKey, cells: day.cells, guessesUsed: day.guessesUsed, done: day.done };
  assert.deepEqual(gridGuessLog(older).map((one) => one.state), ["hit", "hit", "miss", ...Array(6).fill("open")]);
  assert.equal(gridGuessLog(null).every((one) => one.state === "open"), true);
});

test("Guess the Player hangs up six true clues and never gives away a hint that is for sale", () => {
  for (const sport of ["football", "cricket", "basketball"] as const) {
    const deck = deckFor(sport);
    for (const puzzle of deck.puzzles) {
      const player = playerById(deck, puzzle.playerId);
      assert.ok(player);
      const line = clueLine(sport, puzzle, player);
      const athlete = poolFor(sport).find((one) => one.id === player.id);
      assert.equal(line.length, 6);
      const facts = line.filter((clue) => clue.kind === "fact");
      assert.equal(new Set(facts.map((clue) => clue.topic)).size, facts.length, `${player.name} is told something twice`);
      for (const fact of facts) {
        assert.ok(!/undefined|NaN|No more/.test(fact.value), `${player.name}: ${fact.value}`);
        assert.notEqual(fact.value, player.country, `${player.name}'s ${fact.topic} is for sale`);
        assert.notEqual(fact.value, athlete?.facts.position);
      }
      assert.equal(line.findIndex((clue) => clue.kind === "fact") === -1 || line.slice(line.findIndex((clue) => clue.kind === "fact")).every((clue) => clue.kind === "fact"), true, "clubs come first");
    }
  }
});

test("the mystery player's large picture is there for everyone it is shown for", () => {
  for (const sport of ["football", "cricket", "basketball"] as const) {
    for (const puzzle of deckFor(sport).puzzles) {
      const athlete = poolFor(sport).find((one) => one.id === puzzle.playerId);
      assert.ok(athlete, puzzle.playerId);
      // These two pictures look like somebody else, so the game leaves them out.
      if (["gsw-stephen-curry", "lal-luka-doncic"].includes(athlete.id)) continue;
      const file = portraitPath(sport, athlete, "photos");
      assert.ok(file && existsSync(`public${file}`), `no picture of ${athlete.name}`);
    }
  }
});

test("no two players in Higher or Lower wear the same face", () => {
  // scripts/sync-shop-assets.mjs matches names loosely: it once gave Ederson Son's picture, and Krunal Pandya his brother's.
  for (const sport of ["football", "cricket", "basketball", "motorsport", "tennis"] as const) {
    const wornBy = new Map<string, string>();
    for (const card of cardsFor(sport)) {
      const picture = portraitForCard(card);
      if (!picture) continue;
      assert.equal(wornBy.get(picture), undefined, `${card.name} has the picture of ${wornBy.get(picture)}`);
      assert.ok(existsSync(`public${decodeURIComponent(picture)}`), `no picture of ${card.name}`);
      wornBy.set(picture, card.name);
    }
  }
});
