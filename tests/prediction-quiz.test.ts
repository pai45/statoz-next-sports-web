import test from "node:test";
import assert from "node:assert/strict";

import type { SportMatch } from "../src/domain/matches";
import { footballAnswer, quizMaxReward, rankedBoard, scorableCount, type PredictionQuiz, type UserPrediction } from "../src/domain/predictions";
import { moveBoost, suggestBoosts } from "../src/features/predictions/boosts";
import { resolveQuizHubVisual } from "../src/features/predictions/hub-visual";
import { lockCountdown } from "../src/features/predictions/lock-countdown";
import { boardPlaceFor, settlementFor } from "../src/features/predictions/state/prediction-store";
import { footballRecordFor, matchBoardRivals, matchById, quizForMatch, votesForQuestion } from "../src/mocks/matches";
import { bankQuestionsFor } from "../src/mocks/matches/quizzes/football-bank";

function card(matchId: string, quizId: string, answers: Record<string, number>, over: Partial<UserPrediction> = {}) {
  const match = matchById(matchId);
  assert.ok(match);
  const quiz = quizForMatch(match, quizId);
  assert.ok(quiz);
  return entry(match, quiz, answers, over);
}

function entry(match: SportMatch, quiz: PredictionQuiz, answers: Record<string, number>, over: Partial<UserPrediction> = {}) {
  const matchId = match.id, quizId = quiz.id;
  const prediction: UserPrediction = {
    matchId, quizId, answers, multipliersByQuestion: {}, submittedAt: match.kickoff,
    status: "locked", rewardEarned: 0, contestPrizeOz: 0, ...over,
  };
  return { match, quiz, prediction };
}

/** No quiz charges to enter today, but the rules for one that does are still there: the score and three questions from the bank. */
function contest(answers: Record<string, number>, over: Partial<UserPrediction> = {}, matchId = "401879213") {
  const { match, quiz: score } = card(matchId, "main", {});
  const record = footballRecordFor(match);
  const asked = bankQuestionsFor(match.id, match.home.name, match.away.name).map((question) => ({ ...question, settledOptionIndex: match.status === "finished" ? footballAnswer(record!, "main", question) ?? undefined : undefined }));
  return entry(match, { ...score, entryFee: 25, questions: [{ ...score.questions[0], reward: 125 }, ...asked] }, answers, over);
}

// CHE 3-0 LIV, first goal on 17 minutes: every answer here is right.
const chelsea = { exact_score: 300, match_result_mcq: 0, first_goal_window_mcq: 1, team_wins_match: 0 };

/** The same quiz with its first-goal question void, as it is when nobody logged the goals. */
const withVoid = (quiz: PredictionQuiz): PredictionQuiz => ({
  ...quiz,
  questions: quiz.questions.map((question) => question.id === "first_goal_window_mcq" ? { ...question, settledOptionIndex: undefined, forcedVoid: true } : question),
});

test("a score is out of the questions that could be marked, never the void ones", () => {
  const { match, quiz, prediction } = contest(chelsea);
  for (const [entry, scorable] of [[quiz, 4], [withVoid(quiz), 3]] as const) {
    assert.equal(entry.questions.length, 4);
    assert.equal(scorableCount(entry), scorable);
    const outcome = settlementFor(match, entry, prediction);
    assert.deepEqual([outcome.correctCount, outcome.scorable], [scorable, scorable]);
    assert.equal(outcome.rank, 1);
    assert.equal(outcome.prizeOz, 2000);
  }
});

test("a contest finish is the place the leaderboard shows", () => {
  const { match, quiz, prediction } = contest({ ...chelsea, exact_score: 101, team_wins_match: 1 });
  const outcome = settlementFor(match, quiz, prediction);
  const place = boardPlaceFor(match, quiz, outcome.correctCount, 4);
  const board = rankedBoard([...matchBoardRivals(match.id, quiz.id, quiz.questions.length), { rank: 0, name: "You", points: place.points, correct: 2, movement: 0, isUser: true, isNew: false }]);
  assert.equal(outcome.rank, board.find((entry) => entry.isUser)?.rank);
  assert.equal(outcome.fieldSize, board.length);
});

test("boosts pay only on right answers, and a void answer pays nothing", () => {
  const { match, quiz: full, prediction } = contest({ ...chelsea, exact_score: 101 }, {
    multipliersByQuestion: { match_result_mcq: "x2", exact_score: "x15" },
  });
  const quiz = withVoid(full);
  const outcome = settlementFor(match, quiz, prediction);
  assert.equal(outcome.correctCount, 2);
  assert.equal(outcome.xp, 90 * 2 + 60);
  assert.ok(outcome.xp < quizMaxReward(quiz));
});

test("the hub card shows the same score as the result", () => {
  const { match, quiz, prediction } = contest(chelsea, { status: "settled", correctCount: 4, rewardEarned: 365 });
  const visual = resolveQuizHubVisual(match, quiz, prediction);
  assert.equal(visual.ctaText, "4 / 4 CORRECT");
  assert.equal(visual.progress, 1);
});

test("a quiz with every question void reads as not scored", () => {
  const { match, quiz: marked, prediction } = card("f1_belgian_gp", "main", { q1: 0, pole_wins: 1 }, { status: "settled", correctCount: 0 });
  assert.equal(scorableCount(marked), marked.questions.length);
  const quiz = { ...marked, questions: marked.questions.map((question) => ({ ...question, settledOptionIndex: undefined, forcedVoid: true })) };
  assert.equal(scorableCount(quiz), 0);
  assert.equal(settlementFor(match, quiz, prediction).xp, 0);
  assert.equal(resolveQuizHubVisual(match, quiz, prediction).ctaText, "NOT SCORED");
});

test("the lock countdown is a clock on the day and days before that", () => {
  assert.equal(lockCountdown(null), "--:--:--");
  assert.equal(lockCountdown(-5), "00:00:00");
  assert.equal(lockCountdown((20 * 3600 + 59 * 60 + 58) * 1000), "20:59:58");
  assert.equal(lockCountdown((132 * 3600 + 59 * 60) * 1000), "5d 12h");
});

test("the boosts place themselves on the answers worth most, the bigger one first", () => {
  const { match, quiz } = contest({}, {}, "epl_liv_mci");
  const votes = Object.fromEntries(quiz.questions.map((question) => [question.id, votesForQuestion(match.id, quiz.id, question)]));
  const all = Object.fromEntries(quiz.questions.map((question) => [question.id, 0]));
  assert.deepEqual(suggestBoosts(quiz.questions, {}, votes), {});
  const one = quiz.questions[2].id;
  assert.deepEqual(suggestBoosts(quiz.questions, { [one]: 0 }, votes), { [one]: "x2" });
  const places = suggestBoosts(quiz.questions, all, votes);
  assert.deepEqual(Object.values(places).sort(), ["x15", "x2"]);
  // Liverpool to win pays 90 and is the popular call; the exact score pays more but few get it.
  assert.equal(places.match_result_mcq, "x2");
});

test("moving a boost leaves its old question, and two boosts swap", () => {
  const places = { a: "x2", b: "x15" } as const;
  assert.deepEqual(moveBoost(places, "x2", "c"), { c: "x2", b: "x15" });
  assert.deepEqual(moveBoost(places, "x2", "b"), { a: "x15", b: "x2" });
  assert.equal(moveBoost(places, "x2", "a"), places);
  assert.deepEqual(moveBoost({}, "x15", "a"), { a: "x15" });
});

test("an entered card reads as in, and can change until kickoff", () => {
  const { match, quiz, prediction } = card("epl_liv_mci", "main", { exact_score: 201 }, { status: "open" });
  const visual = resolveQuizHubVisual(match, quiz, prediction);
  assert.deepEqual([visual.tag, visual.ctaText, visual.blocked], ["YOU’RE IN", "SEE YOUR CARD", false]);
});
