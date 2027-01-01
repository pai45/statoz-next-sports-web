import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { MatchDuelScreen } from "@/features/duels/components/match-duel-screen";
import { fantasyContestFor, fantasyRounds } from "@/mocks/fantasy";
import { allMockMatchIds, matchById } from "@/mocks/matches";

export const metadata: Metadata = { title: "Duel | StatOz Sports" };

const duelMatch = (matchId: string) => { const match = matchById(matchId); return match && match.sport !== "tennis" ? match : undefined; };

export const generateStaticParams = () => allMockMatchIds.filter(duelMatch).map((matchId) => ({ matchId }));

export default async function MatchDuelPage({ params }: { params: Promise<{ matchId: string }> }) {
  const match = duelMatch((await params).matchId);
  if (!match) notFound();
  return <Suspense><MatchDuelScreen match={match} contest={fantasyContestFor(match)} fantasy={fantasyRounds.filter(({ finished }) => !finished).map(({ matchId }) => matchId)} /></Suspense>;
}
