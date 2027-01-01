import type { Metadata } from "next";
import { Suspense } from "react";

import { QuizDuel } from "@/features/games/duel/components/quiz-duel";

export const metadata: Metadata = {
  title: "Five Questions | StatOz Sports",
  description: "Challenge a friend to the same five questions.",
};

export default function ChallengePage() {
  return <Suspense><QuizDuel /></Suspense>;
}
