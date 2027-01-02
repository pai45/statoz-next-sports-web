"use client";

import { useEffect, useMemo } from "react";

import type { SportMatch } from "@/domain/matches";
import { useAuthSession } from "@/features/auth";
import { lockPrediction, predictionFor, saveDraft, settlePrediction, usePredictions } from "@/features/predictions/state/prediction-store";
import { matchById } from "@/mocks/matches";

import { scoreCall, scorelineOf, type ScoreCall } from "../calls";

/** Your calls on these matches, in their order. A guest has none, so every match still open is open to them. */
export function useScoreCalls(matches: readonly SportMatch[]): ScoreCall[] {
  const predictions = usePredictions();
  const { isAuthenticated } = useAuthSession();
  return useMemo(() => matches.flatMap((match) => {
    const quiz = scorelineOf(match);
    return quiz ? scoreCall(match, isAuthenticated ? predictionFor(predictions, match.id, quiz.id) : undefined) ?? [] : [];
  }), [matches, predictions, isAuthenticated]);
}

/** Your points by match, once their results are revealed. */
export function useScorelinePoints(): Record<string, number> {
  const { predictions } = usePredictions();
  const { isAuthenticated } = useAuthSession();
  return useMemo(() => Object.fromEntries((isAuthenticated ? Object.values(predictions) : []).flatMap((prediction) => {
    const match = prediction.status === "settled" ? matchById(prediction.matchId) : undefined;
    if (!match || scorelineOf(match)?.id !== prediction.quizId) return [];
    const call = scoreCall(match, prediction);
    return call?.state === "settled" ? [[match.id, call.points]] : [];
  })), [predictions, isAuthenticated]);
}

/** Puts scores in. They can still be changed until kick-off. */
export function submitScores(scores: readonly { match: SportMatch; score: number }[]): boolean {
  return scores.map(({ match, score }) => {
    const quiz = scorelineOf(match);
    return quiz ? saveDraft({ match, quizId: quiz.id, answers: { [quiz.questions[0].id]: score }, multipliersByQuestion: {} }) : false;
  }).some(Boolean);
}

export const revealCall = ({ match, quiz }: ScoreCall) => settlePrediction(match, quiz);

/** Kick-off seals a call where it stands. */
export function useSealAtKickoff(calls: readonly ScoreCall[], now: number | null): void {
  useEffect(() => {
    if (now == null) return;
    for (const { match, quiz, state, called } of calls) {
      if (state === "in" && called != null && Date.parse(match.kickoff) <= now) lockPrediction({ match, quizId: quiz.id, answers: { [quiz.questions[0].id]: called }, multipliersByQuestion: {} });
    }
  }, [calls, now]);
}
