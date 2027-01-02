import type { SportMatch } from "@/domain/matches";
import { ScoreAnswer, isScoreline, scorelinePoints, voteShare, type PredictionQuiz, type UserPrediction } from "@/domain/predictions";
import { quizzesForMatch, sportFixtures, votesForQuestion } from "@/mocks/matches";

/*
 * Scoreline is one question: what will the score be? A call is kept as the
 * answer to that question in the prediction store, home x 100 + away, so
 * everything that reads a player's predictions knows about it already.
 */

/** open: not called yet · in: called · playing: called, and the match is on · ready: over, not revealed · settled: revealed · missed: closed, and never called. */
export type CallState = "open" | "in" | "playing" | "ready" | "settled" | "missed";

export type ScoreCall = {
  match: SportMatch;
  quiz: PredictionQuiz;
  state: CallState;
  /** What you called. */
  called: number | null;
  /** The score as it stands. Keep it to yourself while the state is `ready`. */
  score: number | null;
  /** What the call is worth at that score. */
  points: number;
};

export const scorelineOf = (match: SportMatch) => quizzesForMatch(match).find(isScoreline);

export function scoreCall(match: SportMatch, prediction: UserPrediction | undefined): ScoreCall | null {
  const quiz = scorelineOf(match);
  if (!quiz) return null;
  const called = prediction?.answers[quiz.questions[0].id] ?? null;
  const score = match.status === "scheduled" || match.homeScore == null || match.awayScore == null ? null : ScoreAnswer.encode(Number(match.homeScore), Number(match.awayScore));
  const state = match.status === "scheduled" ? (called == null ? "open" : "in")
    : called == null ? "missed"
      : match.status === "live" ? "playing"
        : prediction!.status === "settled" ? "settled" : "ready";
  return { match, quiz, state, called, score, points: called == null || score == null ? 0 : scorelinePoints(called, score) };
}

/* ---- Setting one ----------------------------------------------------------- */

export const mostGoals = 9;

/** One goal more or less for a side. The first tap already makes a whole score: the other side stands at nil. */
export function stepped(score: number | null, side: "home" | "away", by: 1 | -1): number {
  const goals = score == null ? { home: 0, away: 0 } : ScoreAnswer.decode(score);
  goals[side] = Math.max(0, Math.min(Math.max(mostGoals, goals[side]), goals[side] + by));
  return ScoreAnswer.encode(goals.home, goals.away);
}

/* ---- Saying one ------------------------------------------------------------ */

export function sayScore(score: number): string {
  const { home, away } = ScoreAnswer.decode(score);
  return `${home}–${away}`;
}

/** How many called the same. */
export function shareOf({ match, quiz }: Pick<ScoreCall, "match" | "quiz">, score: number): string {
  const share = Math.round(voteShare(votesForQuestion(match.id, quiz.id, quiz.questions[0]), score) * 100);
  return share < 1 ? "Under 1%" : `${share}%`;
}

/* ---- What is next ---------------------------------------------------------- */

/** The next match to kick off that still has no score from you. */
export function nextToCall(from: SportMatch, now: number, called: (match: SportMatch) => boolean): SportMatch | undefined {
  return sportFixtures
    .filter((match) => match.status === "scheduled" && match.id !== from.id && Date.parse(match.kickoff) > now && scorelineOf(match) && !called(match))
    .sort((one, other) => one.kickoff.localeCompare(other.kickoff))[0];
}
