"use client";

import { useRouter } from "next/navigation";

import type { SportMatch } from "@/domain/matches";
import { useAuthSession, useRequireAuth } from "@/features/auth";

import { predictionFor, usePredictions } from "./prediction-store";

/** Opens a quiz, or says why it cannot be opened. A guest is asked to log in first. */
export function useOpenQuiz(match: SportMatch, onNotice: (message: string | null) => void): (quizId: string) => void {
  const router = useRouter();
  const predictions = usePredictions();
  const session = useAuthSession();
  const requireAuth = useRequireAuth();
  return (quizId) => {
    if (session.status === "guest") {
      requireAuth({ intent: "predict", message: "Log in to answer match missions and save your prediction history." });
      return;
    }
    if (match.status === "live" && !predictionFor(predictions, match.id, quizId)) {
      onNotice("Kickoff has passed. New predictions are closed.");
      return;
    }
    onNotice(null);
    router.push(`/matches/${match.id}/predict/${quizId}`);
  };
}
