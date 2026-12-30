import type { SportMatch } from "@/domain/matches";

/** Where to send someone from a match they can no longer play: the next kick-off, in the same league if there is one. */
export function nextMatchToPlay(match: SportMatch, fixtures: readonly SportMatch[], now: string): SportMatch | undefined {
  const from = Date.parse(now);
  return fixtures
    .filter((other) => other.sport === match.sport && other.id !== match.id && other.status === "scheduled" && Date.parse(other.kickoff) > from)
    .sort((a, b) => Number(b.leagueId === match.leagueId) - Number(a.leagueId === match.leagueId) || Date.parse(a.kickoff) - Date.parse(b.kickoff))[0];
}
