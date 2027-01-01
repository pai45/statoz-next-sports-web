import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import { boardIn, boardsFor, neighbours, openBoard } from "../src/features/leaderboard/boards";
import { leaderboardCountdown, leaderboardWindow, shortCountdown, windowRange } from "../src/features/leaderboard/periods";
import { amountIn, climbFrom, rankByScore, scoreFor, searchEntries } from "../src/features/leaderboard/scoring";
import {
  leaderboardHref,
  normalizeSelection,
  parseLeaderboardSelection,
  searchBoardSelection,
} from "../src/features/leaderboard/selection";
import { leaderboardLeagues } from "../src/features/leaderboard/leagues";
import { sportGameDecks } from "../src/mocks/games";
import { rivalRoster } from "../src/mocks/leaderboard";
import { avatarForName } from "../src/mocks/onboarding/avatars";
import { sportOrder } from "../src/domain/sports";
import { podiumPlan } from "../scripts/illustrations/podium.mjs";

test("an empty or unknown URL opens the football Premier League weekly board", () => {
  const selection = parseLeaderboardSelection(new URLSearchParams("sport=darts&type=bogus&scope=forever&league=nope&mode=nope"));
  assert.deepEqual(selection, {
    type: "matches",
    sport: "football",
    league: "epl",
    mode: sportGameDecks.football[0],
    board: "players",
    scope: "weekly",
  });
});

test("a board's URL reads back as the same board", () => {
  const selection = normalizeSelection({ type: "games", sport: "cricket", league: "bbl", mode: sportGameDecks.cricket[1], board: "teams", scope: "allTime" });
  const href = leaderboardHref(selection);
  assert.ok(href.startsWith("/leaderboard?"));
  assert.deepEqual(parseLeaderboardSelection(new URLSearchParams(href.split("?")[1])), selection);
  assert.ok(leaderboardHref(selection, true).startsWith("/leaderboard/search?"));
});

test("changing sport keeps league and game valid for that sport", () => {
  const moved = normalizeSelection({ ...parseLeaderboardSelection(new URLSearchParams()), sport: "tennis" });
  assert.equal(moved.league, leaderboardLeagues.tennis[0].id);
  assert.ok(sportGameDecks.tennis.includes(moved.mode));
});

test("the search page reads an old returnTo link only when it points at the leaderboard", () => {
  const legacy = new URLSearchParams({ returnTo: "/leaderboard?type=matches&sport=basketball&league=wnba&scope=season" });
  assert.equal(searchBoardSelection(legacy).league, "wnba");
  assert.equal(searchBoardSelection(legacy).scope, "season");
  const foreign = new URLSearchParams({ returnTo: "https://example.com/leaderboard?sport=tennis" });
  assert.equal(searchBoardSelection(foreign).sport, "football");
});

test("the arrows go through every board of a sport once, and round again", () => {
  for (const sport of sportOrder) {
    const boards = boardsFor(sport);
    assert.equal(new Set(boards.map(({ type, id }) => `${type}:${id}`)).size, boards.length, sport);
    assert.equal(boards.some(({ type }) => type === "fantasy"), sport === "football");
    let selection = normalizeSelection({ ...parseLeaderboardSelection(new URLSearchParams({ sport })), ...openBoard(boards[0]) });
    for (const board of boards) {
      assert.deepEqual(neighbours(selection).current, board);
      const { next } = neighbours(selection);
      selection = normalizeSelection({ ...selection, ...openBoard(next) });
      assert.deepEqual(neighbours(selection).previous, board);
    }
    assert.deepEqual(neighbours(selection).current, boards[0]);
  }
});

test("every board has a name of its own among its kind, and no name shouts", () => {
  for (const sport of sportOrder) {
    const boards = boardsFor(sport);
    for (const type of ["matches", "fantasy", "games"]) {
      const names = boards.filter((board) => board.type === type).map(({ name }) => name);
      assert.equal(new Set(names).size, names.length, `${sport} ${type}`);
    }
    for (const { type, name } of boards) if (type === "games") assert.notEqual(name, name.toUpperCase(), name);
  }
  assert.ok(boardsFor("football").some(({ name }) => name === "Higher or Lower"));
  assert.ok(boardsFor("football").some(({ name }) => name === "Guess the Player"));
});

test("another sport opens the same quiz, or its first board of that kind", () => {
  const daily = boardsFor("football").find(({ name }) => name === "Daily Quiz")!;
  assert.equal(boardIn("tennis", daily).name, "Daily Quiz");
  const bingo = boardsFor("football").find(({ name }) => name === "Bingo")!;
  assert.equal(boardIn("cricket", bingo).type, "games");
  const fantasy = boardsFor("football").find(({ type }) => type === "fantasy")!;
  assert.deepEqual(boardIn("cricket", fantasy), boardsFor("cricket")[0]);
});

test("moving up takes one more than the next player has; the leader sees who is behind", () => {
  const board = [{ rank: 1, name: "a", score: 90 }, { rank: 2, name: "b", score: 70 }, { rank: 3, name: "c", score: 70 }];
  assert.deepEqual(climbFrom(board, 3), { other: board[1], gap: 1, leading: false });
  assert.deepEqual(climbFrom(board, 2), { other: board[0], gap: 21, leading: false });
  assert.deepEqual(climbFrom(board, 1), { other: board[1], gap: 20, leading: true });
  assert.equal(climbFrom([board[0]], 1), null);
  assert.deepEqual([amountIn("W", 1), amountIn("W", 2), amountIn("PTS", 1), amountIn("XP", 1981)], ["1 win", "2 wins", "1 point", "1,981 XP"]);
});

test("no two rivals share a face, and every face is there", () => {
  const faces = rivalRoster.map(({ name }) => avatarForName(name).src);
  assert.equal(new Set(faces).size, rivalRoster.length);
  for (const face of faces) assert.ok(fs.existsSync(`public${face}`), face);
});

test("the page sizes the podium as it was drawn", () => {
  const css = fs.readFileSync("src/shared/ui/podium.module.css", "utf8");
  const [phone, wide] = css.split("@media (min-width: 768px)");
  for (const [plan, part] of [[podiumPlan.phone, phone], [podiumPlan.wide, wide]] as const) {
    assert.match(part, new RegExp(`--all: ${plan.w}; --base: ${plan.base}; --deep: ${plan.deep};`));
    for (const [place, { x, w, h }] of Object.entries(plan.steps)) assert.match(part, new RegExp(`\\[data-place="${place}"\\] \\{ --x: ${x}; --w: ${w}; --h: ${h};`), `step ${place}`);
  }
});

test("a face fills its place on the podium, whichever stylesheet loads first", () => {
  // A face brings its own row size in one class, so the podium's rule needs two.
  assert.match(fs.readFileSync("src/shared/ui/podium.module.css", "utf8"), /^\.steps \.who > \* \{ width: 100%; \}/m);
});

test("weekly boards run Monday to Monday in UTC; seasons are calendar quarters", () => {
  const wednesday = Date.UTC(2026, 10, 11, 15, 30);
  const week = leaderboardWindow("weekly", wednesday);
  assert.equal(week.start, Date.UTC(2026, 10, 9));
  assert.equal(week.end, Date.UTC(2026, 10, 16));
  assert.match(windowRange(week)!, /9 Nov.*15 Nov 2026/);

  const season = leaderboardWindow("season", wednesday);
  assert.equal(season.start, Date.UTC(2026, 9, 1));
  assert.equal(season.end, Date.UTC(2027, 0, 1));
  assert.equal(season.label, "2026 Season 4");
  assert.match(windowRange(season)!, /1 Oct.*31 Dec 2026/);

  const allTime = leaderboardWindow("allTime", wednesday);
  assert.equal(allTime.end, null);
  assert.equal(windowRange(allTime), null);
});

test("the countdown shows days and hours, then hours and minutes", () => {
  const now = Date.UTC(2026, 10, 11, 18, 0);
  assert.equal(leaderboardCountdown(Date.UTC(2026, 10, 16), now), "4d 6h");
  assert.equal(leaderboardCountdown(now + 90 * 60_000, now), "1h 30m");
  assert.equal(leaderboardCountdown(now - 1, now), "0h 0m");
  assert.deepEqual([shortCountdown(Date.UTC(2026, 10, 16), now), shortCountdown(now + 90 * 60_000, now), shortCountdown(now + 5 * 60_000, now)], ["4d", "1h", "5m"]);
});

test("boards rank on the score they show, so scores always read top-down", () => {
  for (const scope of ["weekly", "season", "allTime"] as const) {
    const ranked = rankByScore(rivalRoster.map((seed) => ({ name: seed.name, score: scoreFor("matches", seed.base, scope, "football-quiz", `epl:${seed.name}`) })));
    ranked.forEach((entry, index) => {
      assert.equal(entry.rank, index + 1);
      if (index > 0) assert.ok(ranked[index - 1].score >= entry.score, `${scope}: rank ${index} out of order`);
    });
  }
  const tied = rankByScore([{ name: "b", score: 5 }, { name: "a", score: 5 }]);
  assert.deepEqual(tied.map((entry) => entry.name), ["a", "b"]);
});

test("a player with no XP scores zero, and no score is negative", () => {
  for (const league of ["epl", "ipl", "nba", "f1", "atp"]) {
    assert.equal(scoreFor("matches", 0, "weekly", "football-quiz", `${league}:PLAYER ONE`), 0);
    assert.ok(scoreFor("matches", 40, "weekly", "football-quiz", `${league}:PLAYER ONE`) >= 0);
  }
  assert.equal(scoreFor("games", 0, "season", sportGameDecks.football[0], "epl"), 0);
});

test("search needs two characters and matches every word", () => {
  const entries = [{ name: "NeoStrike" }, { name: "Echo Zero" }, { name: "Zenith" }];
  assert.deepEqual(searchEntries(entries, "n"), []);
  assert.deepEqual(searchEntries(entries, "  NEO ").map((entry) => entry.name), ["NeoStrike"]);
  assert.deepEqual(searchEntries(entries, "zero echo").map((entry) => entry.name), ["Echo Zero"]);
});
