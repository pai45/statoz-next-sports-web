import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { LeagueScreen } from "@/features/leagues";
import { allLeagueIds, leagueHubById } from "@/mocks/leagues";
import { leaguePageFor } from "@/mocks/leagues/pages";

type Props = { params: Promise<{ leagueId: string }> };

export function generateStaticParams() {
  return allLeagueIds.map((leagueId) => ({ leagueId }));
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const hub = leagueHubById((await params).leagueId);
  return { title: hub ? `${hub.name} ${hub.season} · StatOz Sports` : "League · StatOz Sports" };
}

export default async function LeaguePage({ params }: Props) {
  const data = leaguePageFor((await params).leagueId);
  if (!data) notFound();
  return <LeagueScreen data={data} />;
}
