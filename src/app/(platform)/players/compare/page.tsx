import { Suspense } from "react";
import { PlayerCompare, PlayersLoading } from "@/features/players";
import { matchUps } from "@/mocks/players";

export const metadata = { title: "Compare players · StatOz Sports" };

export default function ComparePage() {
  return <Suspense fallback={<PlayersLoading kind="duel" />}><PlayerCompare pairs={matchUps} /></Suspense>;
}
