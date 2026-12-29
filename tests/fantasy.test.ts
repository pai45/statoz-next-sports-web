import test from "node:test";
import assert from "node:assert/strict";

import {
  changeFormation, countFrom, creditsSpent, emptyTeam, fantasyBudget, fantasyEntryFee, fantasyPrizes, fillTeam, formationOrder, formationRows, formations,
  giveArmband, indexPlayers, maxFromOneTeam, pickBlock, pickedPlayers, placePlayer, playerPoints, pointsBreakdown, rankEntrants,
  slotPositions, spendableOn, swapSlots, teamPoints, teamProblem, teamSize, withArmband,
  type FantasyLine, type FantasyPosition,
} from "../src/domain/fantasy";
import { bestTeam } from "../src/domain/fantasy/best-team";
import { pitchSpots } from "../src/features/fantasy/pitch-layout";
import { fantasyBoard } from "../src/features/leaderboard/fantasy-board";
import { leaderboardWindow } from "../src/features/leaderboard/periods";
import { leaderboardHref, normalizeSelection, parseLeaderboardSelection } from "../src/features/leaderboard/selection";
import { fantasyContestFor, fantasyRounds } from "../src/mocks/fantasy";
import { matchById, matchDemoAnchor } from "../src/mocks/matches";

const score = (position: FantasyPosition, line: FantasyLine) => playerPoints({ position, line });
const contest = fantasyContestFor({ id: "401879213" })!;
const index = indexPlayers(contest.players);
const named = (name: string) => contest.players.find((player) => player.name === name)!;
const always = () => 0.5;

test("minutes, goals and clean sheets pay by position", () => {
  assert.equal(score("FWD", { min: 59 }), 1);
  assert.equal(score("FWD", { min: 60 }), 2);
  assert.deepEqual((["GK", "DEF", "MID", "FWD"] as const).map((position) => score(position, { min: 90, g: 1, gc: 1 })), [12, 8, 7, 6]);
  assert.deepEqual((["GK", "DEF", "MID", "FWD"] as const).map((position) => score(position, { min: 90 })), [6, 6, 3, 2]);
  assert.equal(score("DEF", { min: 59 }), 1, "a clean sheet needs 60 minutes");
});

test("steps only pay when they are complete", () => {
  assert.equal(score("MID", { min: 90, gc: 1, pass: 24 }), 2);
  assert.equal(score("MID", { min: 90, gc: 1, pass: 50 }), 4);
  assert.equal(score("MID", { min: 90, gc: 1, tkl: 1, int: 1 }), 2);
  assert.equal(score("MID", { min: 90, gc: 1, tkl: 1, int: 1, clr: 1, blk: 3 }), 4);
  assert.equal(score("GK", { min: 90, gc: 3, sav: 5 }), 3);
});

test("cards and mistakes cost points, and a red replaces the yellow", () => {
  assert.equal(score("FWD", { min: 90, yc: 1 }), 1);
  assert.equal(score("FWD", { min: 90, yc: 1, rc: 1 }), -1);
  assert.equal(score("FWD", { min: 90, pms: 1, og: 1 }), -2);
  assert.equal(score("FWD", { min: 90, gc: 4 }), 2, "forwards are not charged for goals conceded");
});

test("a player who never came on scores nothing", () => {
  assert.equal(playerPoints({ position: "GK", line: null }), 0);
  assert.deepEqual(pointsBreakdown({ position: "GK", line: null }), []);
});

test("Caicedo's goal, assist and clean sheet against Liverpool add up", () => {
  const rows = pointsBreakdown(named("Moisés Caicedo"));
  assert.equal(rows.find((row) => row.label === "Goal")?.points, 5);
  assert.equal(rows.find((row) => row.label === "Assist")?.points, 3);
  assert.equal(rows.reduce((sum, row) => sum + row.points, 0), playerPoints(named("Moisés Caicedo")));
});

test("armbands multiply, and a half point rounds up", () => {
  assert.deepEqual([withArmband(7, "captain"), withArmband(7, "vice"), withArmband(7, null)], [14, 11, 7]);
  assert.equal(withArmband(-1, "vice"), -1);
});

test("every formation fields eleven with one goalkeeper", () => {
  for (const formation of formationOrder) {
    const slots = slotPositions(formation);
    assert.equal(slots.length, teamSize, formation);
    assert.equal(slots.filter((slot) => slot === "GK").length, 1);
    assert.equal(formations[formation].slice(1).map((line) => line.count).join("-"), formation);
  }
});

test("a slot refuses the wrong position, a repeat, an eighth team-mate and a price out of reach", () => {
  let team = emptyTeam("4-3-3");
  const keeper = named("Emiliano Martínez");
  const forward = contest.players.find((player) => player.position === "FWD")!;
  assert.equal(pickBlock(team, index, 0, forward), "position");
  assert.equal(pickBlock(team, index, 0, keeper), null);
  team = placePlayer(team, 0, keeper.id);
  assert.equal(pickBlock(team, index, 0, keeper), "picked");

  const positions = slotPositions("4-3-3");
  for (let slot = 1; countFrom(team, index, "home") < maxFromOneTeam; slot += 1) {
    const cheap = contest.players.filter((player) => player.side === "home" && player.position === positions[slot] && !team.picks.includes(player.id)).sort((a, b) => a.price - b.price)[0];
    if (cheap) team = placePlayer(team, slot, cheap.id);
  }
  const slot = team.picks.lastIndexOf(null);
  const eighth = contest.players.find((player) => player.side === "home" && player.position === positions[slot] && !team.picks.includes(player.id))!;
  assert.equal(pickBlock(team, index, slot, eighth), "team-limit");
  assert.equal(pickBlock(team, index, slot, { ...eighth, id: "x", side: "away", price: 90 }), "credits");
});

test("credits set aside for open slots always leave a finishable team", () => {
  let team = emptyTeam("4-3-3");
  slotPositions("4-3-3").forEach((_, slot) => {
    const spendable = spendableOn(team, index, slot);
    const dearest = contest.players.filter((player) => pickBlock(team, index, slot, player, spendable) === null).sort((a, b) => b.price - a.price)[0];
    assert.ok(dearest, `slot ${slot} still has someone affordable`);
    team = placePlayer(team, slot, dearest.id);
  });
  assert.ok(creditsSpent(team, index) <= fantasyBudget);
});

test("changing shape keeps everyone who fits and drops the cheapest of the rest", () => {
  const full = fillTeam(emptyTeam("4-3-3"), index, always)!;
  const { team, dropped } = changeFormation(full, index, "3-5-2");
  assert.deepEqual(dropped.map((player) => player.position).sort(), ["DEF", "FWD"]);
  assert.equal(team.picks.filter(Boolean).length, 9);
  for (const gone of dropped) {
    for (const stays of pickedPlayers(team, index).filter((player) => player.position === gone.position)) assert.ok(stays.price >= gone.price);
    assert.ok(team.captainId !== gone.id && team.viceId !== gone.id);
  }
  assert.equal(changeFormation(full, index, "4-3-3").dropped.length, 0);
});

test("one player never holds both armbands, and a swap passes the armband on", () => {
  const full = fillTeam(emptyTeam(), index, always)!;
  const traded = giveArmband(full, "captain", full.viceId!);
  assert.deepEqual([traded.captainId, traded.viceId], [full.viceId, full.captainId]);
  const slot = full.picks.indexOf(full.captainId);
  assert.equal(placePlayer(full, slot, "new").captainId, "new");
  assert.equal(placePlayer(full, slot, null).captainId, null);
});

test("filling a team keeps the user's own picks and ends legal", () => {
  const star = named("Moisés Caicedo");
  const slot = slotPositions("5-4-1").indexOf("MID");
  const team = fillTeam(placePlayer(emptyTeam("5-4-1"), slot, star.id), index, always)!;
  assert.equal(team.picks[slot], star.id);
  assert.equal(teamProblem(team, index), null);
});

test("a formation's rows hold every slot once, one position to a row", () => {
  for (const formation of formationOrder) {
    const rows = formationRows(formation);
    assert.deepEqual(rows.flat(), Array.from({ length: teamSize }, (_, slot) => slot));
    for (const row of rows) assert.equal(new Set(row.map((slot) => slotPositions(formation)[slot])).size, 1);
  }
});

test("an unfinished or unled team cannot be entered", () => {
  const full = fillTeam(emptyTeam(), index, always)!;
  assert.equal(teamProblem(emptyTeam(), index), "players");
  assert.equal(teamProblem({ ...full, captainId: null }, index), "captain");
  assert.equal(teamProblem({ ...full, viceId: full.captainId }, index), "vice");
  assert.equal(teamProblem({ ...full, picks: full.picks.map(() => full.picks[0]) }, index), "players");
});

test("level teams rank by credits spent", () => {
  const full = fillTeam(emptyTeam(), index, always)!;
  const [first, second] = rankEntrants([{ name: "A", team: full }, { name: "B", team: { ...full, picks: full.picks.map((id) => id) } }], index);
  assert.deepEqual([first.name, second.name, first.prize, second.prize], ["A", "B", 500, 300]);
});

test("every contest matches its fixture and gives every rival a legal team", () => {
  for (const round of fantasyRounds) {
    const match = matchById(round.matchId)!;
    const entry = fantasyContestFor(match)!;
    const players = indexPlayers(entry.players);
    assert.equal(match.sport, "football");
    if (match.status === "finished") assert.deepEqual([entry.score.home, entry.score.away], [Number(match.homeScore), Number(match.awayScore)], match.id);
    assert.equal(players.size, entry.players.length, "no repeated player");
    assert.equal(entry.players.filter((player) => player.starter).length, 22);
    // Goals and own goals explain the score; anything else means a bad download.
    const goals = (side: "home" | "away") => entry.players.reduce((sum, player) => sum + ((player.side === side ? player.line?.g : player.line?.og) ?? 0), 0);
    assert.deepEqual([goals("home"), goals("away")], [entry.score.home, entry.score.away], match.id);
    assert.equal(entry.rivals.length, 23);
    for (const rival of entry.rivals) {
      assert.equal(teamProblem(rival.team, players), null, `${rival.name} in ${match.id}`);
      assert.equal(round.scores[rival.name], teamPoints(rival.team, players));
    }
  }
});

test("prizes never pay out more than the entries bring in", () => {
  assert.ok(fantasyPrizes.reduce((sum, prize) => sum + prize, 0) <= fantasyEntryFee * 24);
});

test("a season board adds up finished matches, and a skipped one counts for everybody", () => {
  const season = leaderboardWindow("season", Date.parse(matchDemoAnchor));
  const finished = fantasyRounds.filter((round) => round.finished);
  const board = fantasyBoard({ rounds: fantasyRounds, leagueId: "all", period: season });
  assert.equal(board.matches, finished.length);
  assert.equal(board.ranked.length, 23);
  for (const entry of board.ranked) assert.equal(entry.score, finished.reduce((sum, round) => sum + round.scores[entry.name], 0));

  const upcoming = fantasyRounds.find((round) => !round.finished)!;
  const own = { [upcoming.matchId]: 999, unknown: 50 };
  const joined = fantasyBoard({ rounds: fantasyRounds, leagueId: "all", period: season, own, ownName: "ME" });
  assert.equal(joined.matches, finished.length + 1);
  const me = joined.ranked.find((entry) => entry.isUser)!;
  assert.deepEqual([me.name, me.score, me.rank], ["ME", 999, 1]);
  assert.equal(me.movement, 23, "last before that match, first after it");
  assert.equal(joined.ranked.reduce((sum, entry) => sum + entry.movement, 0), 0, "places are only traded");
});

test("a board counts its own league and period only", () => {
  const now = Date.parse(matchDemoAnchor);
  const mls = fantasyBoard({ rounds: fantasyRounds, leagueId: "mls", period: leaderboardWindow("weekly", now) });
  assert.equal(mls.matches, 2, "two of the four MLS matches kicked off on Sunday, in the week before");
  const quiet = fantasyBoard({ rounds: fantasyRounds, leagueId: "all", period: leaderboardWindow("weekly", now + 30 * 86_400_000) });
  assert.deepEqual(quiet, { matches: 0, ranked: [] });
});

test("fantasy boards are football only and have no all-time view", () => {
  const cricket = parseLeaderboardSelection(new URLSearchParams("type=matches&sport=cricket&league=bbl&scope=allTime"));
  const fantasy = normalizeSelection({ ...cricket, type: "fantasy" });
  assert.deepEqual([fantasy.sport, fantasy.league, fantasy.scope], ["football", "all", "season"]);
  assert.deepEqual(parseLeaderboardSelection(new URLSearchParams(leaderboardHref(fantasy).split("?")[1])), fantasy);
  assert.equal(normalizeSelection({ ...fantasy, type: "matches" }).league, "epl");
});

test("a full line offers only the players who can really make way", () => {
  const full = fillTeam(emptyTeam("4-3-3"), index, always)!;
  const waiting = contest.players.filter((player) => !full.picks.includes(player.id));
  for (const player of waiting) {
    for (const slot of swapSlots(full, index, player)) {
      assert.equal(teamProblem(placePlayer(full, slot, player.id), index), null, `${player.name} into ${slot} leaves a legal team`);
    }
  }
  assert.ok(waiting.some((player) => swapSlots(full, index, player).length > 0));
  assert.deepEqual(swapSlots(emptyTeam("4-3-3"), index, waiting[0]), [], "an open slot is a pick, not a swap");
});

test("the best team is legal and nobody beats it", () => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const { matchId } of fantasyRounds) {
    const { best, players, rivals } = fantasyContestFor({ id: matchId })!;
    const all = indexPlayers(players);
    const top = teamPoints(best, all);
    assert.equal(teamProblem(best, all), null, matchId);
    assert.ok(rivals.every((rival) => teamPoints(rival.team, all) <= top), matchId);
    for (let at = 0; at < 70; at += 1) {
      assert.ok(teamPoints(fillTeam(emptyTeam(formationOrder[at % formationOrder.length]), all, random)!, all) <= top, matchId);
    }
  }
});

test("the best team agrees with trying every team from a small squad", () => {
  const pool = (["GK", "DEF", "MID", "FWD"] as const).flatMap((position, at) =>
    contest.players.filter((player) => player.position === position && player.starter).slice(0, [2, 5, 5, 3][at]));
  const small = indexPlayers(pool);
  const choose = (list: string[], count: number): string[][] => (count === 0 ? [[]] : list.flatMap((id, at) => choose(list.slice(at + 1), count - 1).map((rest) => [id, ...rest])));
  let top = -Infinity;
  for (const formation of formationOrder) {
    const lines = (["GK", "DEF", "MID", "FWD"] as const).map((position) =>
      choose(pool.filter((player) => player.position === position).map((player) => player.id), slotPositions(formation).filter((slot) => slot === position).length));
    const teams = lines.reduce<string[][]>((sofar, line) => sofar.flatMap((picks) => line.map((more) => [...picks, ...more])), [[]]);
    for (const picks of teams) {
      const ranked = [...picks].sort((a, b) => playerPoints(small.get(b)!) - playerPoints(small.get(a)!));
      const team = { formation, picks, captainId: ranked[0], viceId: ranked[1] };
      if (teamProblem(team, small) === null) top = Math.max(top, teamPoints(team, small));
    }
  }
  assert.ok(top > 0);
  assert.equal(teamPoints(bestTeam(pool), small), top);
});

test("nobody overlaps on the pitch, whatever the shape", () => {
  // The builder's smallest pitch: 296 by 420 pixels on a 320-pixel phone.
  const [width, height] = [296, 420];
  // The name and price under a shirt, with the gap between them.
  const plate = 36;
  for (const formation of formationOrder) {
    const boxes = pitchSpots(formation).map((spot) => {
      const shirt = Math.min(width * 0.126, height * 0.096, 64) * spot.scale;
      const [x, y, w, h] = [(spot.x * width) / 100, (spot.y * height) / 100, Math.min((spot.width * width) / 100, 150), shirt + plate];
      return { x, shirt, left: x - w / 2, right: x + w / 2, top: y - h / 2, bottom: y + h / 2 };
    });
    for (const [at, box] of boxes.entries()) {
      assert.ok(box.top >= 0 && box.bottom <= height, `${formation} slot ${at} stays on the pitch`);
      assert.ok(box.x - box.shirt / 2 >= 0 && box.x + box.shirt / 2 <= width, `${formation} slot ${at} shows its whole shirt`);
      for (const other of boxes.slice(at + 1)) {
        const across = Math.min(box.right, other.right) - Math.max(box.left, other.left);
        const down = Math.min(box.bottom, other.bottom) - Math.max(box.top, other.top);
        assert.ok(across <= 0.5 || down <= 0.5, `${formation}: two players overlap by ${across.toFixed(0)} by ${down.toFixed(0)}`);
      }
    }
  }
});
