import test from "node:test";
import assert from "node:assert/strict";

import { ScoreAnswer, isScoreline, scorelinePoints, settleQuiz, type UserPrediction } from "../src/domain/predictions";
import { boardsFor } from "../src/features/leaderboard/boards";
import { fantasyBoard } from "../src/features/leaderboard/fantasy-board";
import { leaderboardWindow } from "../src/features/leaderboard/periods";
import { leaderboardHref, parseLeaderboardSelection } from "../src/features/leaderboard/selection";
import { friendAnswers, matchSides } from "../src/features/duels/play";
import { nextToCall, sayScore, scoreCall, scorelineOf, shareOf, stepped } from "../src/features/scoreline/calls";
import { rivalCall, scorelineRounds } from "../src/features/scoreline/field";
import { rivalRoster } from "../src/mocks/leaderboard";
import { matchById, quizMarkerFor, sportFixtures, votesForQuestion } from "../src/mocks/matches";
import { matchDemoAnchor } from "../src/mocks/matches/anchor";

const score = ScoreAnswer.encode;
const entry = (matchId: string, called: number, over: Partial<UserPrediction> = {}): UserPrediction => ({
  matchId, quizId: "main", answers: { exact_score: called }, multipliersByQuestion: {}, submittedAt: "2026-08-24T12:00:00.000Z", status: "locked", rewardEarned: 0, contestPrizeOz: 0, ...over,
});
const football = sportFixtures.filter(({ sport }) => sport === "football");

test("three points for the exact score, two for the right result, nothing otherwise", () => {
  assert.equal(scorelinePoints(score(3, 0), score(3, 0)), 3);
  assert.equal(scorelinePoints(score(2, 0), score(3, 0)), 2);
  assert.equal(scorelinePoints(score(1, 1), score(0, 0)), 2);
  assert.equal(scorelinePoints(score(1, 1), score(1, 0)), 0);
  assert.equal(scorelinePoints(score(0, 1), score(3, 0)), 0);
});

test("every football match has Scoreline: one question, free, and nothing else does", () => {
  for (const match of sportFixtures) {
    const quiz = scorelineOf(match);
    assert.equal(quiz != null, match.sport === "football", match.id);
    if (quiz) assert.deepEqual([quiz.id, quiz.questions.length, quiz.entryFee, isScoreline(quiz)], ["main", 1, 0, true]);
  }
});

test("the first tap makes a whole score, and goals stay between nil and nine", () => {
  assert.equal(stepped(null, "home", 1), score(1, 0));
  assert.equal(stepped(null, "away", 1), score(0, 1));
  assert.equal(stepped(null, "home", -1), score(0, 0));
  assert.equal(stepped(score(0, 2), "home", -1), score(0, 2));
  assert.equal(stepped(score(9, 2), "home", 1), score(9, 2));
  // Scores up to 15 could be called before; one of those only goes down.
  assert.equal(stepped(score(12, 0), "home", 1), score(12, 0));
  assert.equal(stepped(score(12, 0), "home", -1), score(11, 0));
});

test("a call goes from open to settled, and pays 50 XP a point", () => {
  const scheduled = matchById("epl_liv_mci")!, live = matchById("401878753")!, over = matchById("401879213")!;
  assert.equal(scoreCall(scheduled, undefined)!.state, "open");
  assert.equal(scoreCall(scheduled, entry(scheduled.id, score(2, 1), { status: "open" }))!.state, "in");
  assert.deepEqual((({ state, points }) => [state, points])(scoreCall(live, entry(live.id, score(1, 2)))!), ["playing", 3]);
  assert.equal(scoreCall(live, undefined)!.state, "missed");
  assert.equal(scoreCall(over, entry(over.id, score(2, 0)))!.state, "ready");
  assert.deepEqual((({ state, points }) => [state, points])(scoreCall(over, entry(over.id, score(2, 0), { status: "settled" }))!), ["settled", 2]);
  for (const [called, xp] of [[score(3, 0), 150], [score(2, 0), 100], [score(0, 0), 0]]) assert.equal(settleQuiz(scorelineOf(over)!, entry(over.id, called)).xp, xp);
});

test("a card from the old four-question quiz still counts, by its score alone", () => {
  const over = matchById("401879213")!;
  const old = { ...entry(over.id, score(3, 0)), answers: { exact_score: score(3, 0), match_result_mcq: 1, first_goal_window_mcq: 5, team_wins_match: 1 } };
  assert.equal(scoreCall(over, old)!.points, 3);
  assert.equal(settleQuiz(scorelineOf(over)!, old).xp, 150);
});

test("how many called the same never gives a result away", () => {
  const over = matchById("fifa_fra_eng_result")!, call = scoreCall(over, undefined)!;
  assert.equal(sayScore(call.score!), "4–6");
  assert.equal(shareOf(call, call.score!), "Under 1%");
  const live = scoreCall(matchById("epl_liv_mci")!, undefined)!;
  const totals = votesForQuestion(live.match.id, live.quiz.id, live.quiz.questions[0]).totals;
  assert.ok(Object.keys(totals).length >= 10);
  for (const [home, away] of [[1, 0], [2, 1], [1, 1], [1, 2]]) assert.match(shareOf(live, score(home, away)), /^([5-9]|[12]\d)%$/);
});

test("next is the first match to kick off without a call, and there is an end to it", () => {
  const now = Date.parse(matchDemoAnchor), open = football.filter(({ status, kickoff }) => status === "scheduled" && Date.parse(kickoff) > now).sort((a, b) => a.kickoff.localeCompare(b.kickoff));
  assert.ok(open.length > 2);
  assert.equal(nextToCall(open[0], now, () => false)?.id, open[1].id);
  assert.equal(nextToCall(open[0], now, ({ id }) => id === open[1].id)?.id, open[2].id);
  assert.equal(nextToCall(open[0], now, () => true), undefined);
});

test("a rival has one call on a match, in a duel and on the board", () => {
  const over = matchById("401879213")!, quiz = scorelineOf(over)!, { name } = rivalRoster[0];
  assert.deepEqual(friendAnswers(name, over, quiz), { exact_score: rivalCall(name, over.id) });
  const round = scorelineRounds.find(({ matchId }) => matchId === over.id)!;
  assert.equal(round.scores[name], scorelinePoints(rivalCall(name, over.id), score(3, 0)));
  const sides = (called: number) => matchSides(name, over, quiz, entry(over.id, called), quizMarkerFor(over));
  assert.ok(sides(score(3, 0)).mine > sides(score(2, 0)).mine, "the exact score beats the right result");
  assert.equal(sides(score(0, 1)).mine, 0);
});

test("the Scoreline board adds up every finished match of the week, football only", () => {
  assert.equal(scorelineRounds.length, football.filter(({ status }) => status === "finished").length);
  const board = (own: Record<string, number>) => fantasyBoard({ rounds: scorelineRounds, leagueId: "all", period: leaderboardWindow("weekly", Date.parse(matchDemoAnchor)), own, ownName: "You" });
  const { ranked, matches } = board({ "401879213": 2 });
  assert.ok(matches > 1);
  assert.equal(ranked.length, rivalRoster.length + 1);
  assert.equal(ranked.find(({ isUser }) => isUser)!.score, 2);
  assert.ok(ranked.every(({ score: points }, index) => index === 0 || points <= ranked[index - 1].score));
  assert.ok(boardsFor("football").some(({ type, name }) => type === "scoreline" && name === "Scoreline"));
  assert.ok(!boardsFor("basketball").some(({ type }) => type === "scoreline"));
});

test("the board's address keeps Friends to Scoreline and Teams to the leagues", () => {
  const read = (query: string) => parseLeaderboardSelection(new URLSearchParams(query));
  assert.deepEqual((({ type, sport, board, scope, league }) => [type, sport, board, scope, league])(read("type=scoreline&sport=tennis&board=friends&scope=allTime")), ["scoreline", "football", "friends", "season", "all"]);
  assert.equal(read("type=scoreline&board=teams").board, "players");
  assert.equal(read("type=matches&board=friends").board, "players");
  const friends = read("type=scoreline&board=friends");
  assert.deepEqual(read(leaderboardHref(friends).split("?")[1]), friends);
});
