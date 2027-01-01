import type { Metadata } from "next";

import { ProfileHistoryScreen } from "@/features/profile";

export const metadata: Metadata = {
  title: "Quiz History | StatOz",
  description: "Every quiz and Quiz Duel you have finished, and how it went.",
};

export default function QuizHistoryPage() {
  return <ProfileHistoryScreen section="quizzes" />;
}
