"use client";

import type { SportMatch } from "@/domain/matches";
import { isScoreline, type PredictionQuiz } from "@/domain/predictions";
import { AuthBoundary } from "@/features/auth";
import { ScoreScreen } from "@/features/scoreline/components/score-screen";

import { MatchQuiz } from "./match-quiz";

/** The route-owned quiz shell: no platform chrome, only the match and the quiz. Scoreline has a screen of its own. */
export function MatchPredictionScreen({
  match,
  quiz,
}: {
  match: SportMatch;
  quiz: PredictionQuiz;
}) {
  const scoreline = isScoreline(quiz);
  const Screen = scoreline ? ScoreScreen : MatchQuiz;
  return (
    <AuthBoundary
      intent={scoreline ? "call the score" : "predict"}
      message={scoreline ? "Log in to call the score and follow how you do." : "Log in to answer match missions and save your prediction history."}
      returnTo={`/matches/${match.id}/predict/${quiz.id}`}
      fullScreen
    >
      <Screen key={`${match.id}:${quiz.id}`} match={match} quiz={quiz} />
    </AuthBoundary>
  );
}
