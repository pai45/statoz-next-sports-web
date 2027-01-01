import type { Metadata } from "next";
import { Suspense } from "react";

import { LeaderboardDoor, LeaderboardScreen } from "@/features/leaderboard";
import { fantasyRounds } from "@/mocks/fantasy";

export const metadata: Metadata = { title: "Find a player | StatOz Sports" };

/** The leaderboard with its search open: older links come here. */
export default function LeaderboardSearchPage() {
  return <Suspense fallback={<LeaderboardDoor />}><LeaderboardScreen fantasyRounds={fantasyRounds} searching /></Suspense>;
}
