"use client";

import type { SportMatch } from "@/domain/matches";
import type { PredictionQuiz } from "@/domain/predictions";
import { AuthBoundary } from "@/features/auth";

import { MatchQuiz } from "./match-quiz";

/** The route-owned quiz shell: no platform chrome, only the match and the quiz. */
export function MatchPredictionScreen({
  match,
  quiz,
}: {
  match: SportMatch;
  quiz: PredictionQuiz;
}) {
  return (
    <AuthBoundary
      intent="predict"
      message="Log in to answer match missions and save your prediction history."
      returnTo={`/matches/${match.id}/predict/${quiz.id}`}
      fullScreen
    >
      <MatchQuiz key={`${match.id}:${quiz.id}`} match={match} quiz={quiz} />
    </AuthBoundary>
  );
}
