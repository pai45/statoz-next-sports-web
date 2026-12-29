"use client";

import Link from "next/link";

import { ChevronLeftIcon } from "@statoz/design-system/web";
import type { SportMatch } from "@/domain/matches";
import type { PredictionQuiz } from "@/domain/predictions";
import { AuthBoundary } from "@/features/auth";

import { PredictionQuizScreen } from "./match-predict-tab";
import { SceneGround } from "./quiz-scene";
import styles from "./predictions.module.css";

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
      <div className={styles.screen} data-prediction-fullscreen>
        <SceneGround sport={match.sport} />
        <Link href={`/matches/${match.id}#predict`} aria-label="Back to match" className={styles.back}>
          <ChevronLeftIcon size={34} aria-hidden="true" />
        </Link>
        <PredictionQuizScreen key={`${match.id}:${quiz.id}`} match={match} quiz={quiz} />
      </div>
    </AuthBoundary>
  );
}
