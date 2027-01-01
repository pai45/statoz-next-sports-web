import type { Metadata } from "next";

import { ProfileHistoryScreen } from "@/features/profile/history/history-screen";

export const metadata: Metadata = {
  title: "Quiz History | StatOz",
  description: "Every quiz and duel you have finished, and how it went.",
};

export default function QuizHistoryPage() {
  return <ProfileHistoryScreen section="quizzes" />;
}
