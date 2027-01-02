import test from "node:test";
import assert from "node:assert/strict";

import { dailyNumberFor, dayIndexFor } from "../src/features/games/daily/day";
import { dailySlice, seededPermutation } from "../src/features/games/daily/seeded";
import { shareTextFor } from "../src/features/games/daily/share";
import { answerXp, dailyQuizQuestions } from "../src/features/games/daily-quiz/engine/pick";
import { entryCostFor, starRewardsFor } from "../src/features/games/quiz/state/ladder";
import { entryCost, starCoinRewards } from "../src/features/games/quiz/constants";
import type { QuizMode, TriviaQuestion } from "../src/features/games/quiz/types";
import { dailyGamesFor, gameEntryFor, gameRegistry, playableGameHrefs, quizPathsGameFor, sportGameDecks } from "../src/mocks/games";
import { sportOrder } from "../src/domain/sports";
import { quizName, quizzesFor, tallyOf, trendingRows } from "../src/features/games/hub/rows";
import type { GameId } from "../src/features/games/types";
import { quizArt } from "../src/features/games/components/quiz-art.generated";

function pool(mode: QuizMode, size = 500): TriviaQuestion[] {
  return Array.from({ length: size }, (_, index) => ({
    id: `football_${mode}_q${String(index + 1).padStart(3, "0")}`,
    sport: "football",
    mode,
    prompt: `Q${index}`,
    options: ["a", "b", "c", "d"],
    correctIndex: 0,
  }));
}

const pools = { easy: pool("easy"), medium: pool("medium"), hard: pool("hard") };

test("daily numbers count local days from the epoch", () => {
  assert.equal(dailyNumberFor("2026-01-01"), 1);
  assert.equal(dailyNumberFor("2026-01-02"), 2);
  assert.equal(dayIndexFor("2026-11-11"), 314);
  // Across the March daylight-saving change the count still steps by one.
  assert.equal(dayIndexFor("2026-03-30") - dayIndexFor("2026-03-29"), 1);
});

test("seeded permutation is deterministic and a true permutation", () => {
  const a = seededPermutation(500, "seed");
  assert.deepEqual(a, seededPermutation(500, "seed"));
  assert.notDeepEqual(a, seededPermutation(500, "other"));
  assert.deepEqual([...a].sort((x, y) => x - y), Array.from({ length: 500 }, (_, i) => i));
});

test("daily quiz deals the same five questions for a day, in easy-medium-hard order", () => {
  const first = dailyQuizQuestions("football", "2026-11-11", pools);
  assert.equal(first.length, 5);
  assert.deepEqual(first.map((q) => q.id), dailyQuizQuestions("football", "2026-11-11", pools).map((q) => q.id));
  assert.deepEqual(first.map((q) => q.mode), ["easy", "easy", "medium", "medium", "hard"]);
  assert.notDeepEqual(first.map((q) => q.id), dailyQuizQuestions("football", "2026-11-12", pools).map((q) => q.id));
  // Each sport walks its own order.
  assert.notDeepEqual(
    dailyQuizQuestions("football", "2026-11-11", pools).map((q) => q.prompt),
    dailyQuizQuestions("cricket", "2026-11-11", pools).map((q) => q.prompt),
  );
});

test("no daily question repeats until its pool is exhausted (250 days of easy)", () => {
  const seen = new Set<string>();
  for (let day = 0; day < 250; day += 1) {
    for (const index of dailySlice(500, "daily-quiz:v1:football:easy", day, 2)) {
      const key = String(index);
      assert.ok(!seen.has(key), `repeat on day ${day}`);
      seen.add(key);
    }
  }
  assert.equal(seen.size, 500);
});

test("answer XP pays the mode rate plus a speed bonus inside five seconds", () => {
  const [easy] = pools.easy;
  const [hard] = pools.hard;
  assert.equal(answerXp(easy, true, 3), 2);
  assert.equal(answerXp(easy, true, 9), 1);
  assert.equal(answerXp(hard, true, 9), 4);
  assert.equal(answerXp(hard, false, 1), 0);
});

test("first play of a set is free, replays cost the entry fee", () => {
  assert.equal(entryCostFor({ completed: false, bestCorrect: 0, attempts: 0 }), 0);
  assert.equal(entryCostFor({ completed: true, bestCorrect: 4, attempts: 1 }), entryCost);
});

test("stars pay once each, by star index, with stable ids", () => {
  const first = starRewardsFor("football:easy:1", { newlyCleared: true, stars: 2, starsGained: 2, bestBefore: 0 });
  assert.deepEqual(first.map((r) => [r.star, r.coins]), [[1, starCoinRewards[0]], [2, starCoinRewards[1]]]);
  const later = starRewardsFor("football:easy:1", { newlyCleared: false, stars: 3, starsGained: 1, bestBefore: 8 });
  assert.deepEqual(later.map((r) => r.id), ["quiz-star:football:easy:1:3"]);
  assert.deepEqual(starRewardsFor("football:easy:1", { newlyCleared: false, stars: 2, starsGained: 0, bestBefore: 8 }), []);
});

test("share text is game, sport, number, score, then squares", () => {
  const text = shareTextFor({ game: "Daily Quiz", sport: "football", dailyNumber: 315, score: "4/5", steps: [true, true, false, true, true], detail: "⏱ 31s" });
  assert.equal(text, "StatOz Daily Quiz ⚽ #315 4/5\n🟩🟩🟥🟩🟩\n⏱ 31s");
});

test("every sport has a daily quiz and a quiz path; hidden games have no tile or route", () => {
  for (const sport of sportOrder) {
    assert.ok(dailyGamesFor(sport).some((id) => gameRegistry[id].format === "daily-quiz"), `${sport} daily quiz`);
    assert.ok(quizPathsGameFor(sport), `${sport} quiz path`);
    for (const id of sportGameDecks[sport]) assert.notEqual(gameRegistry[id].status, "hidden");
  }
  assert.equal(gameEntryFor("guess-driver"), undefined);
  assert.equal(gameEntryFor("tennis-guess-winner"), undefined);
  assert.ok(!playableGameHrefs().includes("/play/guess-driver"));
  assert.ok(playableGameHrefs().includes("/play/daily-quiz/tennis"));
});

test("the hub gives every quiz one podium, and moves the half-played ones to Keep Playing", () => {
  const all = sportOrder.flatMap(quizzesFor);
  const fresh = trendingRows(() => ({ state: "new" }));
  assert.deepEqual(fresh.map((row) => row.title), ["Daily Quiz", "Who Are Ya?", "Higher or Lower", "Guess the Player", "Football Puzzles", "Knowledge Arena"]);
  assert.deepEqual(fresh.flatMap((row) => row.games).sort(), [...all].sort());
  assert.deepEqual(fresh.at(-1)!.games, sportOrder.map(quizPathsGameFor));

  const started = ["football-who-are-ya", "cricket-who-are-ya", "basketball-who-are-ya", "cricket-daily-quiz"];
  const rows = trendingRows((game) => started.includes(game) ? { state: "in-progress", label: "2/8 GUESSES" } : { state: "new" });
  assert.deepEqual(rows.map((row) => row.title).slice(0, 3), ["Daily Quiz", "Keep Playing", "Higher or Lower"]);
  assert.deepEqual([...rows[1].games].sort(), [...started].sort());
  assert.deepEqual(rows.flatMap((row) => row.games).sort(), [...all].sort());

  assert.deepEqual(["football-bingo", "football-quiz", "guess-player"].map((id) => quizName(id as GameId)), ["BINGO", "Knowledge Arena", "GUESS THE PLAYER"]);
});

test("a coin counts what the game counts, and shows no number for a result without one", () => {
  assert.deepEqual(tallyOf({ state: "in-progress", label: "3/5 ANSWERED" }), { count: 3, of: 5 });
  assert.deepEqual(tallyOf({ state: "done", label: "SOLVED 3/8", won: true }), { count: 3, of: 8 });
  assert.equal(tallyOf({ state: "done", label: "MISSED", won: false }), null);
  assert.equal(tallyOf({ state: "new" }), null);
});

test("every daily is playable without an account; quiz paths are not", () => {
  for (const sport of sportOrder) {
    for (const id of dailyGamesFor(sport)) assert.equal(gameRegistry[id].guestPlayable, true, id);
    const paths = quizPathsGameFor(sport)!;
    assert.notEqual(gameRegistry[paths].guestPlayable, true);
  }
});

/* ---- Who Are Ya ------------------------------------------------------------ */

import { existsSync } from "node:fs";
import { ageOn, clueSpecs, poolFor, portraitPath, whoAreYaSports, type WhoAthlete } from "../src/features/games/who-are-ya/engine/pool";
import { clueRulesOut, compareGuess, factsOf, knownSoFar, sentenceFor } from "../src/features/games/who-are-ya/engine/compare";
import { mysteryFor } from "../src/features/games/who-are-ya/engine/daily";
import { lessonFor, lessonIds, tourOf } from "../src/features/games/who-are-ya/engine/lesson";

const dayAfter = (day: number) => {
  const date = new Date(2026, 0, 1 + day);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

test("who are ya players have every clue, and every portrait named is there", () => {
  for (const sport of whoAreYaSports) {
    const pool = poolFor(sport);
    assert.ok(pool.length >= 150, `${sport} pool ${pool.length}`);
    assert.equal(new Set(pool.map((player) => player.id)).size, pool.length);
    for (const player of pool) {
      const age = ageOn(player.born, "2026-12-30");
      assert.ok(age >= 15 && age <= 50, `${player.name} is ${age}`);
      for (const fact of factsOf(sport, player, "2026-12-30")) {
        assert.equal(fact.state, "hit", `${player.name} ${fact.label}`);
        assert.ok(fact.value && !/undefined|NaN/.test(fact.value), `${player.name} ${fact.label} ${fact.value}`);
      }
      const thumb = portraitPath(sport, player, "thumbs");
      if (thumb) assert.ok(existsSync(`public${thumb}`), thumb);
    }
  }
});

test("who are ya has its own ground for every sport", () => {
  for (const sport of whoAreYaSports) assert.ok(existsSync(`public/assets/backgrounds/who-are-ya/${sport}.svg`), sport);
});

test("every quiz on the hub has its own cover, and its own room to play in", () => {
  const rooms = ["daily-quiz", "guess-player", "higher-lower", "grid", "connections", "bingo"];
  for (const sport of sportOrder) {
    const paths = quizPathsGameFor(sport);
    for (const id of [...dailyGamesFor(sport), ...(paths ? [paths] : [])]) {
      const scene = quizArt[id];
      assert.ok(scene, `${id} borrows another game's cover`);
      for (const layer of scene.layers) assert.ok(existsSync(`public/assets/games/quiz/${layer.asset}`), layer.asset);
      const room = rooms.find((name) => id.endsWith(name));
      if (room) assert.ok(existsSync(`public/assets/backgrounds/quiz/${room}-${sport}.svg`), `${id} has no room`);
    }
  }
});

test("who are ya deals one well-known mystery a day, with a photo, and none twice until all are used", () => {
  for (const sport of whoAreYaSports) {
    const famous = poolFor(sport).filter((player) => player.famous);
    assert.ok(famous.length >= 40, `${sport} ${famous.length}`);
    const seen = new Set<string>();
    for (let day = 0; day < famous.length; day += 1) {
      const mystery = mysteryFor(sport, dayAfter(day))!;
      assert.ok(mystery.famous && existsSync(`public${portraitPath(sport, mystery, "photos")}`), mystery.name);
      seen.add(mystery.id);
    }
    assert.equal(seen.size, famous.length);
  }
});

function footballer(country: string, continent: string, team: string, league: string, position: string, part: string, born: string, number: number): WhoAthlete {
  return { id: `${country}${team}${born}`, name: "x", art: "", famous: false, born, facts: { country, team, position, number }, groups: { country: [continent], team: [league], position: [part] } };
}

test("who are ya clues: match, close by group or number, and which way to go", () => {
  const day = "2026-06-10";
  const target = footballer("Argentina", "South America", "Inter Miami", "MLS", "Winger", "Attack", "1990-06-11", 10);
  assert.equal(ageOn(target.born, day), 35);
  assert.equal(ageOn(target.born, "2026-06-11"), 36);
  const guess = footballer("Brazil", "South America", "Santos", "Brasileirão", "Striker", "Attack", "1992-01-01", 10);
  const tiles = Object.fromEntries(compareGuess("football", guess, target, day).map((tile) => [tile.key, tile]));
  assert.deepEqual([tiles.country.state, tiles.team.state, tiles.position.state, tiles.number.state], ["near", "miss", "near", "hit"]);
  assert.deepEqual([tiles.age.state, tiles.age.arrow, tiles.age.hint], ["near", "up", "Older"]);
  assert.equal(sentenceFor("football", compareGuess("football", guess, target, day)), "Same shirt number. Look for someone older.");

  const known = (...guesses: WhoAthlete[]) => Object.fromEntries(knownSoFar("football", guesses, target, day).map((clue) => [clue.key, clue.value]));
  assert.deepEqual(known(), { country: null, team: null, position: null, age: null, number: null });
  assert.deepEqual(known(guess), { country: "South America", team: null, position: "Attack", age: "35–36", number: "10" });
  const young = footballer("Spain", "Europe", "Barcelona", "La Liga", "Winger", "Attack", "2006-01-01", 19);
  assert.deepEqual(known(young), { country: null, team: null, position: "Winger", age: "23+", number: "Under 17" });
  assert.equal(known(young, guess).age, "35–36");
  // 34 is just under and 36 just over, so 35 is certain and the line stops pointing.
  const older = footballer("Brazil", "South America", "Santos", "Brasileirão", "Striker", "Attack", "1990-01-01", 9);
  assert.equal(known(guess, older).age, "35");
  assert.equal(sentenceFor("football", compareGuess("football", older, target, day), knownSoFar("football", [guess, older], target, day)), "Same continent.");
});

test("who are ya never tells the player something untrue about the mystery", () => {
  for (const sport of whoAreYaSports) {
    const pool = poolFor(sport);
    for (let day = 0; day < 40; day += 1) {
      const key = dayAfter(day);
      const mystery = mysteryFor(sport, key)!;
      const guesses = dailySlice(pool.length, `test:${sport}`, day, 5).map((index) => pool[index]);
      assert.equal(clueRulesOut(sport, mystery, mystery, guesses, key), null, `${mystery.name} on ${key}`);
    }
  }
});

test("who are ya practice rounds show every colour, and few well-known names fit after them", () => {
  for (const sport of whoAreYaSports) {
    for (let index = 0; index < 2; index += 1) {
      // The second round is dealt when the first would give today's answer away.
      const lesson = lessonFor(sport, index === 0 ? undefined : lessonIds[sport][0].target);
      assert.equal(lesson.target.id, lessonIds[sport][index].target);
      for (const day of ["2026-12-30", "2027-07-01", "2028-12-30"]) {
        const tiles = compareGuess(sport, lesson.guess, lesson.target, day);
        for (const state of ["hit", "near", "miss"]) assert.ok(tiles.some((tile) => tile.state === state), `${sport} ${index} ${state}`);
        assert.ok(tiles.some((tile) => tile.state === "miss" && tile.arrow), `${sport} ${index} arrow`);
        const close = tiles.find((tile) => tile.state === "near")!;
        assert.ok(clueSpecs[sport].find((spec) => spec.key === close.key)!.close);
        // Nobody is offered, so the clues have to lead there: the answer fits, and little else that is famous does.
        const fitting = poolFor(sport).filter((player) => player.famous && !clueRulesOut(sport, player, lesson.target, [lesson.guess], day));
        assert.ok(fitting.includes(lesson.target) && fitting.length <= 3, `${sport} ${index} ${fitting.map((player) => player.name)}`);
        // The coach goes through one tile of each colour, and each line is about the tile it points at.
        const tour = tourOf(sport, tiles);
        assert.deepEqual(tour.map(({ tile }) => tiles[tile].state), ["hit", "near", "miss"]);
        assert.match(tour[0].text, /^Green is a match: same \w/);
        assert.match(tour[1].text, /^Gold is close: \w/);
        assert.match(tour[2].text, /^Grey is no match: go (older|younger|higher|lower|taller|shorter)$/);
      }
    }
  }
});

/* ---- Football Grid --------------------------------------------------------- */

import { cpuCell, dailyGrid, minAnswersPerCell, winnerOf } from "../src/features/games/grid/engine/grid";

test("a year of daily grids: always dealt, six distinct clubs, every cell fair", () => {
  for (let day = 0; day < 365; day += 1) {
    const date = new Date(2026, 0, 1 + day);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    const grid = dailyGrid(key);
    assert.ok(grid, `no grid for ${key}`);
    assert.equal(new Set([...grid.rows, ...grid.cols].map((club) => club.id)).size, 6);
    for (const answers of grid.answers) assert.ok(answers.length >= minAnswersPerCell);
    assert.deepEqual(dailyGrid(key)?.answers, grid.answers);
  }
});

test("grid tic-tac-toe: wins are detected and the computer wins or blocks first", () => {
  assert.equal(winnerOf(["X", "X", "X", null, null, null, null, null, null]), "X");
  assert.equal(winnerOf(["O", null, null, null, "O", null, null, null, "O"]), "O");
  assert.equal(winnerOf(["X", "O", "X", null, null, null, null, null, null]), null);
  const all = () => true;
  // O can complete the middle row.
  assert.equal(cpuCell([null, null, null, "O", "O", null, "X", "X", null], all, "O"), 5);
  // Nothing to win: block X's top row.
  assert.equal(cpuCell(["X", "X", null, null, "O", null, null, null, null], all, "O"), 2);
  // Otherwise the centre, and never a cell with no answers left.
  assert.equal(cpuCell(Array(9).fill(null), all, "O"), 4);
  assert.equal(cpuCell(Array(9).fill(null), (cell) => cell !== 4, "O"), 0);
});

/* ---- Higher or Lower and Connections ---------------------------------------- */

import { chainFromSeed, dailyChain, isRightCall, poolFor as ratingPool } from "../src/features/games/higher-lower/engine/chain";
import { dailyRounds } from "../src/features/games/higher-lower/constants";
import { alreadyTried, closest, connect, connectionsFromSeed, dailyConnections, foundAlone, freshProgress, isOver, judge, practicePuzzle, reveal } from "../src/features/games/connections/engine/connections";
import { alsoAt, knownFor } from "../src/features/games/connections/data/known-for";
import { connectionsXp } from "../src/features/games/connections/state/connections-store";
import { bingoCareers } from "../src/features/games/football-bingo/data/careers";
import { bingoPuzzles } from "../src/features/games/football-bingo/data/puzzles";
import { applySelection, currentCell, fitsCell, newProgressForDay, puzzleFor, safeProgress } from "../src/features/games/football-bingo/engine/archive";
import { startingLifelines } from "../src/features/games/football-bingo/constants";
import { seededRandom } from "../src/features/games/daily/seeded";
import { dayKeyFor } from "../src/features/games/daily/day";

test("higher or lower: every sport deals a full daily chain with no tied neighbours", () => {
  for (const sport of sportOrder) {
    assert.ok(ratingPool(sport).length >= 50, `${sport} pool`);
    const chain = dailyChain(sport, "2026-11-11");
    assert.equal(chain.length, dailyRounds + 1);
    assert.equal(new Set(chain.map((card) => card.id)).size, chain.length);
    for (let index = 1; index < chain.length; index += 1) assert.notEqual(chain[index].rating, chain[index - 1].rating);
    assert.deepEqual(dailyChain(sport, "2026-11-11").map((card) => card.id), chain.map((card) => card.id));
  }
  const [a, b] = chainFromSeed("football", "x", 2);
  assert.equal(isRightCall(a, b, b.rating > a.rating ? "higher" : "lower"), true);
  assert.equal(isRightCall(a, b, b.rating > a.rating ? "lower" : "higher"), false);
});

test("connections: a year of puzzles, four groups of four, each player in exactly one group", () => {
  for (let day = 0; day < 365; day += 1) {
    const date = new Date(2026, 0, 1 + day);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    const puzzle = dailyConnections(key);
    assert.ok(puzzle, `no puzzle for ${key}`);
    assert.equal(puzzle.groups.length, 4);
    assert.equal(new Set(puzzle.tiles).size, 16);
    assert.deepEqual(puzzle.groups.map((group) => group.level), [0, 1, 2, 3]);
    for (const group of puzzle.groups) assert.equal(judge(puzzle, group.playerIds)?.clubId, group.clubId);
  }
  const puzzle = dailyConnections("2026-11-11")!;
  const [first, second] = puzzle.groups;
  const near = [...first.playerIds.slice(0, 3), second.playerIds[0]], split = [...first.playerIds.slice(0, 2), ...second.playerIds.slice(0, 2)];
  assert.equal(judge(puzzle, near), null);
  assert.deepEqual(closest(puzzle, near, second.clubId), { group: first, count: 3 });
  // Two and two: told about the club the player was going for.
  for (const group of [first, second]) assert.deepEqual(closest(puzzle, split, group.clubId), { group, count: 2 });
});

test("connections: any four players who share a club on record are one of the groups", () => {
  for (let index = 0; index < 1000; index += 1) {
    const puzzle = connectionsFromSeed(`connections:v1:football:${index}`);
    assert.ok(puzzle, `no puzzle for ${index}`);
    const byClub = new Map<string, string[]>();
    for (const career of bingoCareers) {
      if (!puzzle.tiles.includes(career.playerId)) continue;
      for (const clubId of new Set(career.clubHistory.map((spell) => spell.clubId))) {
        byClub.set(clubId, [...(byClub.get(clubId) ?? []), career.playerId]);
      }
    }
    const shared = [...byClub].filter(([, ids]) => ids.length >= 4);
    assert.deepEqual(shared.map(([clubId]) => clubId).sort(), puzzle.groups.map((group) => group.clubId).sort(), `puzzle ${index}`);
    for (const [clubId, ids] of shared) assert.equal(judge(puzzle, ids)?.clubId, clubId);
  }
});

test("connections: a day begun on the earlier deal keeps its board", () => {
  // 28 December 2026 as first dealt, where four Chelsea players were not a group.
  const guess = ["bingo-willian", "bingo-pato", "bingo-joao-felix", "bingo-torres"];
  const fresh = dailyConnections("2026-12-28")!;
  assert.ok(guess.some((id) => !fresh.tiles.includes(id)));
  const kept = dailyConnections("2026-12-28", [guess])!;
  assert.ok(guess.every((id) => kept.tiles.includes(id)));
  assert.deepEqual(dailyConnections("2026-12-28", [fresh.groups[0].playerIds])!.tiles, fresh.tiles);
  // Guesses from neither board fall back to the day's own puzzle.
  assert.deepEqual(dailyConnections("2026-12-28", [["nobody"]])!.tiles, fresh.tiles);
});

test("connections: a player only stands for a club they are known for, and never beside another of their clubs", () => {
  const record = new Map(bingoCareers.map((career) => [career.playerId, new Set(career.clubHistory.map((spell) => spell.clubId))]));
  for (const [id, clubs] of knownFor) for (const clubId of clubs) assert.ok(record.get(id)?.has(clubId), `${id} is not on record at ${clubId}`);
  for (const [id, clubs] of alsoAt) for (const clubId of clubs) assert.ok(record.has(id) && !record.get(id)!.has(clubId), `${id} at ${clubId} is on the record already`);
  const fours = new Map<string, number>();
  for (let index = 0; index < 1000; index += 1) {
    const puzzle = connectionsFromSeed(`connections:v1:football:${index}`)!;
    for (const group of puzzle.groups) {
      const key = [...group.playerIds].sort().join();
      fours.set(key, (fours.get(key) ?? 0) + 1);
      for (const id of group.playerIds) {
        assert.ok(knownFor.get(id)?.includes(group.clubId), `puzzle ${index}: ${id} is not known for ${group.clubId}`);
        for (const other of puzzle.groups) if (other !== group) assert.ok(!record.get(id)!.has(other.clubId) && !alsoAt.get(id)?.includes(other.clubId), `puzzle ${index}: ${id} was at ${other.clubId} too`);
      }
    }
  }
  // No four comes round often enough to be learnt by heart.
  assert.ok(Math.max(...fours.values()) <= 40, `${Math.max(...fours.values())} times in 1,000 days`);
});

test("connections: a wrong four costs a life, the same four again does not", () => {
  const puzzle = dailyConnections("2027-01-02")!;
  const [first, second] = puzzle.groups;
  const near = [...first.playerIds.slice(0, 3), second.playerIds[0]];
  const missed = connect(puzzle, freshProgress, near);
  assert.deepEqual(missed, { solved: [], revealed: [], guesses: [near], mistakes: 1 });
  assert.ok(alreadyTried(missed, [...near].reverse()));
  assert.equal(connect(puzzle, missed, [...near].reverse()), missed);
  const found = connect(puzzle, missed, second.playerIds);
  assert.deepEqual([found.solved, found.mistakes], [[second.clubId], 1]);

  const out = { ...found, mistakes: 3 };
  const lost = connect(puzzle, out, puzzle.groups.map((group) => group.playerIds[1]));
  assert.ok(isOver(puzzle, lost));
  assert.equal(connect(puzzle, lost, first.playerIds), lost, "a day that is over stays as it is");
  assert.equal(reveal(puzzle, lost, first.clubId), lost);
});

test("connections: up to two clubs can be revealed, for no life and no XP", () => {
  const puzzle = dailyConnections("2027-01-02")!;
  const [first, second, third, fourth] = puzzle.groups;
  const once = reveal(puzzle, freshProgress, third.clubId);
  assert.deepEqual(once, { solved: [third.clubId], revealed: [third.clubId], guesses: [], mistakes: 0 });
  assert.equal(reveal(puzzle, once, third.clubId), once, "the same club twice is not a second one");
  assert.equal(reveal(puzzle, once, "nobody"), once);
  const twice = reveal(puzzle, connect(puzzle, once, first.playerIds), second.clubId);
  assert.equal(reveal(puzzle, twice, fourth.clubId), twice, "two is the most");
  const done = connect(puzzle, twice, fourth.playerIds);
  assert.ok(isOver(puzzle, done));
  assert.deepEqual(foundAlone(done), [first.clubId, fourth.clubId]);
  // Two found at 2 XP each and four lives left.
  assert.equal(connectionsXp({ ...done, dayKey: "2027-01-02" }), 8);
});

test("connections: the practice round has one answer", () => {
  const own = new Set(practicePuzzle.groups.map((group) => group.clubId));
  const counts = new Map<string, number>();
  for (const group of practicePuzzle.groups) {
    for (const id of group.playerIds) {
      const clubs = new Set([...bingoCareers.find((career) => career.playerId === id)!.clubHistory.map((spell) => spell.clubId), ...(alsoAt.get(id) ?? [])]);
      assert.deepEqual([...clubs].filter((clubId) => own.has(clubId)), [group.clubId], id);
      for (const clubId of clubs) counts.set(clubId, (counts.get(clubId) ?? 0) + 1);
    }
  }
  assert.deepEqual([...counts].filter(([, count]) => count >= 4).map(([clubId]) => clubId).sort(), [...own].sort());
});

/* ---- Football Bingo --------------------------------------------------------- */

const bingoStart = "2026-01-01";
const bingoDay = (index: number) => dayKeyFor(new Date(2026, 0, 1 + index));

test("bingo: a true answer never costs a lifeline and every grid can still be finished", () => {
  const seen = { placed: 0, moved: 0, needed: 0 };
  for (let index = 0; index < bingoPuzzles.length; index += 1) {
    const dayKey = bingoDay(index);
    for (let run = 0; run < 5; run += 1) {
      const random = seededRandom(`bingo:${index}:${run}`);
      let progress = newProgressForDay(bingoStart, dayKey);
      while (!progress.completed) {
        const board = puzzleFor(progress);
        const target = currentCell(board, progress, false)!;
        // Tap the cells this player fits in a random order until one is taken.
        const options = board.cells.filter((cell) => !progress.solvedCellIds.includes(cell.id) && fitsCell(target.playerId, cell));
        const order = seededPermutation(options.length, String(random())).map((at) => options[at]);
        for (const cell of order) {
          const result = applySelection(progress, board, cell.id, false)!;
          assert.notEqual(result.outcome, "missed");
          assert.equal(result.progress.lifelines, startingLifelines);
          if (result.outcome === "needed") {
            assert.notEqual(cell.id, target.id);
            assert.equal(result.progress, progress);
            seen.needed += 1;
            continue;
          }
          seen[cell.id === target.id ? "placed" : "moved"] += 1;
          assert.equal(result.progress.solvedCellIds.length, progress.solvedCellIds.length + 1);
          const next = puzzleFor(result.progress);
          assert.equal(next.cells.find((candidate) => candidate.id === cell.id)!.playerId, target.playerId);
          // Players already placed stay put, and nobody is on the board twice.
          for (const id of progress.solvedCellIds) {
            assert.equal(next.cells.find((c) => c.id === id)!.playerId, board.cells.find((c) => c.id === id)!.playerId);
          }
          assert.equal(new Set(next.cells.map((c) => c.playerId)).size, 9);
          assert.ok(next.cells.every((c) => fitsCell(c.playerId, c)));
          assert.deepEqual(safeProgress(result.progress, dayKey, bingoStart).movedPlayers, result.progress.movedPlayers);
          progress = result.progress;
          break;
        }
      }
    }
  }
  assert.ok(seen.placed > 0 && seen.moved > 0 && seen.needed > 0, JSON.stringify(seen));
});

test("bingo: a wrong cell costs one lifeline, a solved cell nothing, and broken moves are dropped", () => {
  const progress = newProgressForDay(bingoStart, bingoStart);
  const board = puzzleFor(progress);
  const target = currentCell(board, progress, false)!;
  const wrong = board.cells.find((cell) => !fitsCell(target.playerId, cell))!;
  const miss = applySelection(progress, board, wrong.id, false)!;
  assert.equal(miss.outcome, "missed");
  assert.equal(miss.progress.lifelines, startingLifelines - 1);
  const hit = applySelection(progress, board, target.id, false)!.progress;
  assert.equal(applySelection(hit, puzzleFor(hit), target.id, false), null);
  assert.deepEqual(safeProgress({ ...progress, movedPlayers: { [target.id]: "bingo-nobody" } }, bingoStart, bingoStart).movedPlayers, {});
});
