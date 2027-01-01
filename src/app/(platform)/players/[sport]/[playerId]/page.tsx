import Link from "next/link";
import type { SportTeam } from "@/domain/matches";
import { ageOn, competitionNames, sameTeam, type Player } from "@/domain/players";
import { PlayerProfile, type NextMatch, type ProfileTeam } from "@/features/players";
import { allPlayers, careerFor, iccRanksOf, inClubColours, mapFor, playerByPath, recordFor, similarPlayers, standingsFor, viewsOf } from "@/mocks/players";
import { leagueHubById, leagueTeamById } from "@/mocks/leagues";
import { sportFixtures } from "@/mocks/matches";

type Props = { params: Promise<{ sport: string; playerId: string }> };
export function generateStaticParams() {
  return allPlayers.map(({sport, id}) => ({sport, playerId:id}));
}
async function resolvePlayer({params}: Props) {
  const { sport, playerId } = await params;
  return playerByPath(`/players/${sport}/${playerId}`);
}
export async function generateMetadata(props: Props) {
  const player = await resolvePlayer(props);
  return { title: player ? `${player.name} · StatOz Sports` : "Player profile · StatOz Sports" };
}

function profileTeam(p: Player, { league, id, code, team }: Player["teams"][number]): ProfileTeam {
  const hub = leagueHubById(league);
  const found = (id && leagueTeamById(league, id)) || hub?.groups.flatMap(g => g.rows).find(r => r.competitor.shortName === code)?.competitor;
  return {
    crest: found && inClubColours(league, found),
    name: team, league, teamUrl: found && `/leagues/${league}/teams/${found.id}?tab=players`,
    leagueUrl: hub ? `/leagues/${league}` : `/players?sport=${p.sport}&league=${league}`,
  };
}
/** The soonest open fixture in the app for any of the player's teams, a live one first. */
function nextMatch(p: Player): NextMatch | undefined {
  if (p.sport === "motorsport" || p.sport === "tennis") return undefined;
  const open = sportFixtures.filter(f => f.sport === p.sport && f.status !== "finished" && p.teams.some(t => t.league === f.leagueId
    && [f.home, f.away].some(side => side.id === t.id || side.shortName === t.code || sameTeam(t.team, side.name) || sameTeam(t.team, side.shortName))));
  const match = open.sort((a, b) => Number(b.status === "live") - Number(a.status === "live") || a.kickoff.localeCompare(b.kickoff))[0];
  return match && { id: match.id, home: match.home, away: match.away, league: competitionNames[match.leagueId] ?? match.leagueLabel, live: match.status === "live" };
}
/** Badges for the opponents in the match list, by the short code in each title. */
function opponentCrests(matches: Player["matches"]): Record<string, SportTeam> {
  const met = new Set(matches.flatMap(m => m.title.split(" vs ")));
  const sides = [...new Set(matches.map(m => m.league))].flatMap(league => leagueHubById(league)?.groups.flatMap(g => g.rows.map(r => inClubColours(league, r.competitor))) ?? []);
  return Object.fromEntries(sides.filter(team => met.has(team.shortName)).map(team => [team.shortName, team]));
}

export default async function PlayerPage(props: Props) {
  const player = await resolvePlayer(props);
  if (!player) return <main style={{padding:"3rem 1.5rem"}}><h1>Player profile unavailable</h1><p>This profile is not currently available on the published site.</p><Link href="/players">Browse available players</Link></main>;
  const { views, opening } = viewsOf(player);
  // The formats carry a cricketer's figures and matches, so the player need not send them again.
  return <PlayerProfile player={views.length ? { ...player, stats: {}, matches: [], ranks: undefined } : player} views={views} opening={opening} icc={player.sport === "cricket" ? iccRanksOf(player.id) : undefined} teams={player.teams.map(t => profileTeam(player, t))} age={ageOn(player.bio.Born, new Date())} next={nextMatch(player)}
    standings={views.length ? undefined : standingsFor(player)} career={careerFor(player)} record={recordFor(player)} map={mapFor(player)} similar={similarPlayers(player)} crests={opponentCrests(views.length ? views.flatMap(v => v.matches) : player.matches)} />;
}
