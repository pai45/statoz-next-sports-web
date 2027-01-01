import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { TeamScreen } from "@/features/leagues";
import { leagueTeamById } from "@/mocks/leagues";
import { leagueTeamParams, teamPageFor } from "@/mocks/leagues/pages";

type Props = { params: Promise<{ leagueId: string; teamId: string }> };

export function generateStaticParams() {
  return leagueTeamParams;
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { leagueId, teamId } = await params;
  return { title: `${leagueTeamById(leagueId, teamId)?.name ?? "Team"} · StatOz Sports` };
}

export default async function LeagueTeamPage({ params }: Props) {
  const { leagueId, teamId } = await params;
  const data = teamPageFor(leagueId, teamId);
  if (!data) notFound();
  return <TeamScreen data={data} />;
}
