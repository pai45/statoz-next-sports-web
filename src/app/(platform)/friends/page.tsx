import type { Metadata } from "next";
import { Suspense } from "react";

import { FriendsScreen } from "@/features/friends";
import { fantasyRounds } from "@/mocks/fantasy";

export const metadata: Metadata = {
  title: "Friends | StatOz Sports",
  description: "Your friends by XP, and a duel with any of them in a quiz, a match or a fantasy team.",
};

export default function FriendsPage() {
  return <Suspense><FriendsScreen fantasy={fantasyRounds.filter(({ finished }) => !finished).map(({ matchId }) => matchId)} /></Suspense>;
}
