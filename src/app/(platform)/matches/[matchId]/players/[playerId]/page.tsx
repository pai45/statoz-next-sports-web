import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { playerPath } from "@/domain/players";
import { MatchPlayerScreen } from "@/features/matches";
import { matchById, matchDetailFor } from "@/mocks/matches";
import { espnPackPlayerParams } from "@/mocks/matches/espn";
import { playerByPath } from "@/mocks/players";

type Props = { params: Promise<{ matchId: string; playerId: string }> };

export function generateStaticParams() {
  return espnPackPlayerParams;
}
async function find({ params }: Props) {
  const { matchId, playerId } = await params;
  const match = matchById(matchId);
  const player = match && matchDetailFor(match).scoreboard.players?.find((entry) => entry.id === playerId);
  return match && player ? { match, player } : undefined;
}
export async function generateMetadata(props: Props): Promise<Metadata> {
  const found = await find(props);
  return { title: found ? `${found.player.name}, ${found.match.home.name} v ${found.match.away.name} · StatOz Sports` : "Match · StatOz Sports" };
}

export default async function MatchPlayerPage(props: Props) {
  const found = await find(props);
  if (!found) notFound();
  const { match, player } = found, known = playerByPath(playerPath(match.sport, player.id));
  return <MatchPlayerScreen match={match} player={player} profile={Boolean(known)} face={known && { sport: known.sport, name: known.name, number: known.number, image: known.image, thumb: known.thumb, kit: known.kit }} />;
}
