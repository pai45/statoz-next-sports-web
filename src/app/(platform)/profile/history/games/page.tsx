import { redirect } from "next/navigation";

/** The old address. The history of games is now one of quizzes. */
export default function GamesHistoryPage() {
  redirect("/profile/history/quizzes");
}
