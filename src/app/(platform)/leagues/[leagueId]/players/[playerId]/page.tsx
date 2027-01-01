import { notFound, redirect } from "next/navigation";

import { playerPath } from "@/domain/players";
import { leagueHubById, leagueHubs } from "@/mocks/leagues";
import { leagueBoards, playerByPath } from "@/mocks/players";

/** The old address of a league's best players. Everybody has one page now, under /players. */
export function generateStaticParams() {
  return leagueHubs.flatMap((hub) => [...new Set(leagueBoards(hub.sport, hub.id).flatMap(({ top }) => top.map((player) => player.id)))].map((playerId) => ({ leagueId: hub.id, playerId })));
}

export default async function LeaguePlayerPage({ params }: { params: Promise<{ leagueId: string; playerId: string }> }) {
  const { leagueId, playerId } = await params;
  const hub = leagueHubById(leagueId), path = hub && playerPath(hub.sport, playerId);
  if (!path || !playerByPath(path)) notFound();
  redirect(path);
}
