import type { Metadata } from "next";
import { Suspense } from "react";

import { LeaderboardDoor, LeaderboardScreen } from "@/features/leaderboard";
import { fantasyRounds } from "@/mocks/fantasy";

export const metadata: Metadata = {
  title: "Leaderboard | StatOz Sports",
  description: "Where you stand, for every league and every quiz: this week, this season and of all time.",
};

export default function LeaderboardPage() {
  return <Suspense fallback={<LeaderboardDoor />}><LeaderboardScreen fantasyRounds={fantasyRounds} /></Suspense>;
}
