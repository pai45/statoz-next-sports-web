import test from "node:test";
import assert from "node:assert/strict";

import { ScoreAnswer, answerLabel, footballAnswer, rewardFor, settledAnswerFor, trackFootballAnswer, type FootballRecord } from "../src/domain/predictions";
import { allMockMatchIds, footballRecordFor, matchById, quizzesForMatch } from "../src/mocks/matches";

const football = allMockMatchIds.map((id) => matchById(id)!).filter((match) => match.sport === "football");
const quizOf = (id: string, quizId: string) => quizzesForMatch(matchById(id)!).find((quiz) => quiz.id === quizId)!;
const answers = (id: string, quizId: string) => quizOf(id, quizId).questions.map((question) => answerLabel(question, settledAnswerFor(question)));

/** A made-up match, so every rule can be checked against facts written here. */
const record = (over: Partial<FootballRecord> = {}): FootballRecord => ({
  finished: true, minute: 90, half: true, score: { home: 2, away: 1 },
  log: [
    { side: "home", kind: "yellow", minute: 12, stamp: "12'" },
    { side: "away", kind: "goal", minute: 31, stamp: "31'" },
    { side: "home", kind: "goal", minute: 45, stamp: "45'+2'" },
    { side: "away", kind: "red", minute: 60, stamp: "60'" },
    { side: "home", kind: "goal", minute: 90, stamp: "90'+4'" },
  ],
  figures: {
    possession: { home: 60.5, away: 39.5 }, shots: { home: 9, away: 15 }, onTarget: { home: 4, away: 4 },
    corners: { home: 5, away: 4 }, fouls: { home: 9, away: 12 }, yellow: { home: 1, away: 0 }, red: { home: 0, away: 1 },
  },
  ...over,
});
const answer = (id: string, over?: Partial<FootballRecord>) => footballAnswer(record(over), id.startsWith("q") ? "events" : "main", { id });
const track = (id: string, picked: number, over?: Partial<FootballRecord>) => trackFootballAnswer(record(over), id.startsWith("q") ? "events" : "main", { id }, picked);

test("every finished football match marks every question", () => {
  const finished = football.filter((match) => match.status === "finished");
  assert.equal(finished.length, 7);
  for (const match of finished) for (const quiz of quizzesForMatch(match)) for (const question of quiz.questions) {
    assert.notEqual(question.forcedVoid, true, `${match.id} ${quiz.id} ${question.id}`);
    assert.notEqual(settledAnswerFor(question), null, `${match.id} ${quiz.id} ${question.id}`);
  }
});

test("a match not finished yet carries no answers", () => {
  for (const match of football.filter((entry) => entry.status !== "finished")) for (const quiz of quizzesForMatch(match)) for (const question of quiz.questions) {
    assert.equal(settledAnswerFor(question), null, `${match.id} ${question.id}`);
    assert.notEqual(question.forcedVoid, true);
  }
});

test("Chelsea 3-0 Liverpool marks from its goals and cards", () => {
  assert.deepEqual(answers("401879213", "main"), ["3 - 0"]);
  assert.deepEqual(answers("401879213", "events"), ["Chelsea", "Chelsea", "Yes"]);
});

test("a goalless draw has no first scorer", () => {
  assert.deepEqual(answers("mls_ne_tor", "main"), ["0 - 0"]);
  assert.deepEqual(answers("mls_ne_tor", "events"), ["Draw", "No goal", "No"]);
});

test("each question in the bank reads the fact it asks about", () => {
  const expected: Record<string, number> = {
    exact_score: 201, match_result_mcq: 0, match_ends_in_draw: 1, team_wins_match: 0, match_three_or_more_goals: 0,
    total_goals_range_mcq: 1, both_teams_to_score: 0, team_goals_range_mcq: 2, team_scores_two_plus: 1, team_clean_sheet: 1,
    first_scorer_wins: 1, first_goal_team_mcq: 1, first_goal_window_mcq: 2, first_goal_before_30: 1,
    halftime_leader_mcq: 2, halftime_leader_wins: 1, match_has_red_card: 0, team_red_card_a: 1, team_red_card_b: 0,
    team_yellow_card_a: 0, team_yellow_card_b: 1, match_over_4_yellow_cards: 1, total_yellow_cards_range_mcq: 0,
    total_cards_range_mcq: 0, match_over_8_corners: 0, total_corners_range_mcq: 1, team_five_plus_corners: 0,
    team_corners_range_mcq: 1, team_shots_range_mcq: 1, team_five_plus_shots_on_target: 1, team_ten_plus_fouls: 1,
    team_possession_over_60: 0, q1: 0, q2: 1, q3: 0,
  };
  for (const [id, value] of Object.entries(expected)) assert.equal(answer(id), value, id);
});

test("a missing fact voids its question and nothing else", () => {
  assert.equal(answer("team_ten_plus_fouls", { figures: {} }), null);
  assert.equal(answer("first_goal_window_mcq", { log: null }), null);
  assert.equal(answer("match_result_mcq", { log: null, figures: {} }), 0);
  assert.equal(answer("not_a_question"), null);
});

test("an answer is decided at the event that decided it", () => {
  assert.deepEqual(track("first_goal_team_mcq", 1), { mark: "right", at: "31'" });
  assert.deepEqual(track("first_goal_window_mcq", 1), { mark: "wrong", at: "31'" });
  assert.deepEqual(track("q3", 1), { mark: "wrong", at: "60'" });
  assert.deepEqual(track("halftime_leader_mcq", 0), { mark: "wrong", at: "HT" });
  // A score is right with the right result, so nothing but full time decides it.
  assert.deepEqual(track("exact_score", ScoreAnswer.encode(2, 0)), { mark: "right", at: "FT" });
  assert.deepEqual(track("exact_score", ScoreAnswer.encode(1, 1)), { mark: "wrong", at: "FT" });
  assert.deepEqual(track("match_result_mcq", 0), { mark: "right", at: "FT" });
});

test("a live answer is on or off until something settles it", () => {
  const live = { finished: false, minute: 70, score: { home: 1, away: 1 }, log: record().log!.slice(0, 4) };
  assert.equal(track("match_result_mcq", 2, live).mark, "on");
  assert.equal(track("match_result_mcq", 0, live).mark, "off");
  assert.equal(track("exact_score", 201, live).mark, "off");
  assert.equal(track("exact_score", 0, live).mark, "on");
  assert.deepEqual(track("both_teams_to_score", 0, live), { mark: "right", at: "45'+2'" });
  assert.equal(track("match_three_or_more_goals", 0, live).mark, "off");
  assert.equal(track("q2", 0, { ...live, log: null }).mark, "unknown");
  const goalless = { finished: false, minute: 40, half: false, score: { home: 0, away: 0 }, log: [] };
  assert.equal(track("first_goal_window_mcq", 1, goalless).mark, "wrong");
  assert.equal(track("first_goal_window_mcq", 3, goalless).mark, "off");
  assert.equal(track("first_goal_before_30", 0, goalless).mark, "wrong");
});

test("a card log that disagrees with the official total never decides a card question", () => {
  const over = { figures: { yellow: { home: 0, away: 0 } } };
  assert.equal(answer("team_yellow_card_a", over), 1);
  assert.deepEqual(track("team_yellow_card_a", 1, over), { mark: "right", at: "FT" });
});

test("following a finished match agrees with settling it, for every option", () => {
  for (const match of football.filter((entry) => entry.status === "finished")) for (const quiz of quizzesForMatch(match)) for (const question of quiz.questions) {
    const right = settledAnswerFor(question)!;
    const picks = question.options.length ? question.options.map((_, index) => index) : [right, 0, 101, 909];
    for (const picked of picks) assert.equal(trackFootballAnswer(footballRecordFor(match)!, quiz.id, question, picked).mark, rewardFor(question, picked, right) > 0 ? "right" : "wrong", `${match.id} ${question.id} ${picked}`);
  }
});
