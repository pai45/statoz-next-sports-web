import type { Metadata } from "next";
import { Suspense } from "react";

import { LeaderboardSearchScreen } from "@/features/leaderboard";
import { fantasyRounds } from "@/mocks/fantasy";

export const metadata: Metadata = { title: "Player Search | StatOz" };

export default function LeaderboardSearchPage() {
  return <Suspense><LeaderboardSearchScreen fantasyRounds={fantasyRounds} /></Suspense>;
}
