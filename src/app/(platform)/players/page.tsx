import { Suspense } from "react";
import { PlayerDirectory, PlayersLoading } from "@/features/players";
import { openingBoards } from "@/mocks/players";

export const metadata = { title: "Players · StatOz Sports" };

export default function PlayersPage() {
  return <Suspense fallback={<PlayersLoading kind="boards" />}><PlayerDirectory opening={openingBoards} /></Suspense>;
}

