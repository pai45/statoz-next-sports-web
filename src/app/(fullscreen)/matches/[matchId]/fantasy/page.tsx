import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { FantasyBuilderScreen } from "@/features/fantasy/components/fantasy-builder";
import { fantasyContestFor, fantasyRounds } from "@/mocks/fantasy";
import { matchById } from "@/mocks/matches";

export const metadata: Metadata = { title: "Fantasy team | StatOz" };

/** Teams can only be built before kick-off. */
export function generateStaticParams() {
  return fantasyRounds.filter((round) => !round.finished).map(({ matchId }) => ({ matchId }));
}

export default async function FantasyTeamPage({ params }: { params: Promise<{ matchId: string }> }) {
  const { matchId } = await params;
  const match = matchById(matchId);
  const contest = match?.status === "scheduled" ? fantasyContestFor(match) : undefined;
  if (!match || !contest) notFound();
  return <FantasyBuilderScreen match={match} contest={contest} />;
}
