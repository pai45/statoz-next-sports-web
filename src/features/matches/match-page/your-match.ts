import type { SportMatch } from "@/domain/matches";
import {
  applyMultiplier,
  isScoreline,
  rewardFor,
  type AnswerMark,
  type PredictionQuiz,
  type QuizMarker,
  type UserPrediction,
} from "@/domain/predictions";

import { questionKey, questionLabel, shortAnswer } from "./labels";

/** `todo` waits for an answer, `in` has one, `sealed` has a result not yet revealed. */
export type CoinMark = AnswerMark | "todo" | "in" | "sealed";
export type YourAnswer = { id: string; /** What its picture is chosen by. */ glyph: string; label: string; answer: string | null; mark: CoinMark; at?: string };

/**
 * open: can be entered · started: entered with gaps · in: entered and complete ·
 * playing: the match is on · ready: finished, not revealed · settled: revealed ·
 * missed: never entered, and now closed.
 */
export type QuizState = "open" | "started" | "in" | "playing" | "ready" | "settled" | "missed";
export type YourQuiz = {
  quiz: PredictionQuiz;
  state: QuizState;
  answers: YourAnswer[];
  /** Right, or right if the match stopped now. */
  good: number;
  /** What `good` is out of: the answers that can be told either way. */
  total: number;
  xp: number;
  boosted: boolean;
};

function stateOf(match: SportMatch, quiz: PredictionQuiz, prediction: UserPrediction | undefined): QuizState {
  if (!prediction) return match.status === "scheduled" ? "open" : "missed";
  if (match.status === "live") return "playing";
  if (match.status === "finished") return prediction.status === "settled" ? "settled" : "ready";
  return quiz.questions.every((question) => prediction.answers[question.id] != null) ? "in" : "started";
}

export function yourQuiz(match: SportMatch, quiz: PredictionQuiz, prediction: UserPrediction | undefined, marker: QuizMarker | null): YourQuiz {
  const state = stateOf(match, quiz, prediction);
  const told = state === "playing" || state === "settled";
  let xp = 0;
  const answers = quiz.questions.map((question): YourAnswer => {
    const picked = prediction?.answers[question.id];
    const base = { id: question.id, glyph: questionKey(match, quiz.id, question.id), label: questionLabel(question, match, quiz.id), answer: picked == null ? null : shortAnswer(question, picked) };
    if (picked == null) return { ...base, mark: "todo" };
    if (!told) return { ...base, mark: state === "ready" ? "sealed" : "in" };
    // A result is only ever shown here once the player has revealed it, or while the match is still on.
    const track = marker && !question.forcedVoid ? marker.track(quiz.id, question, picked) : { mark: "unknown" as const };
    if (track.mark === "right" || track.mark === "on") xp += applyMultiplier(rewardFor(question, picked, marker!.answer(quiz.id, question)), prediction?.multipliersByQuestion[question.id]);
    return { ...base, ...track };
  });
  const marked = answers.filter((answer) => answer.mark !== "unknown");
  return {
    quiz,
    state,
    answers,
    good: marked.filter((answer) => answer.mark === "right" || answer.mark === "on").length,
    total: marked.length,
    xp: state === "settled" ? prediction?.rewardEarned ?? xp : xp,
    boosted: Object.keys(prediction?.multipliersByQuestion ?? {}).length > 0,
  };
}

export type YourMatch = {
  quizzes: YourQuiz[];
  /** The headline: the state furthest along that still needs the player, or has something to say. */
  state: QuizState;
  good: number;
  total: number;
  xp: number;
  /** The quiz whose board the player is ranked on. Scoreline has its own, over every match. */
  ranked?: YourQuiz;
  ready?: YourQuiz;
};

export function yourMatch(quizzes: YourQuiz[]): YourMatch {
  const has = (state: QuizState) => quizzes.find((entry) => entry.state === state);
  const told = quizzes.filter((entry) => entry.state === "playing" || entry.state === "settled");
  const sum = (value: (entry: YourQuiz) => number) => told.reduce((total, entry) => total + value(entry), 0);
  const state = (["ready", "playing", "settled", "started"] as const).find((name) => has(name))
    ?? (quizzes.every((entry) => entry.state === "in") ? "in" : has("in") ? "started" : has("open") ? "open" : "missed");
  return {
    quizzes,
    state,
    good: sum((entry) => entry.good),
    total: sum((entry) => entry.total),
    xp: sum((entry) => entry.xp),
    ranked: told.find((entry) => !isScoreline(entry.quiz)),
    ready: has("ready"),
  };
}
