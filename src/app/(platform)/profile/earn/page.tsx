import type { Metadata } from "next";

import { EarnScreen } from "@/features/profile/components/earn-screen";
import { fantasyRounds } from "@/mocks/fantasy";

export const metadata: Metadata = {
  title: "Get coins | StatOz",
  description: "Every way to more coins: picks, fantasy teams, streaks, levels, friends and the Shop.",
};

export default function EarnPage() {
  const next = fantasyRounds.filter(({ finished }) => !finished).sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff))[0];
  return <EarnScreen fantasy={next?.matchId} />;
}
