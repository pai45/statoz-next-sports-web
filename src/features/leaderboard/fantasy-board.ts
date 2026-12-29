import type { FantasyRound } from "@/domain/fantasy";

import type { LeaderboardLeague } from "./leagues";
import type { LeaderboardWindow } from "./periods";
import { rankByScore } from "./scoring";

/** The boards fantasy has matches for; `all` counts every one of them. */
export const fantasyLeagues: LeaderboardLeague[] = [
  { id: "all", label: "ALL MATCHES", short: "ALL" },
  { id: "epl", label: "PREMIER LEAGUE", short: "PL" },
  { id: "fifa", label: "WORLD CUP", short: "WC" },
  { id: "mls", label: "MLS", short: "MLS" },
];

/**
 * A season board: points summed over the matches played in the period. An
 * upcoming match joins once the player has skipped it to full time, for
 * everyone at once, so nobody is ranked on a match the others have not played.
 *
 * `movement` is real: the board now against the board before its last match.
 */
export function fantasyBoard({ rounds, leagueId, period, own, ownName }: {
  rounds: readonly FantasyRound[];
  leagueId: string;
  period: LeaderboardWindow;
  /** The player's points by match; omitted while nobody is signed in. */
  own?: Record<string, number>;
  ownName?: string;
}): { matches: number; ranked: { name: string; score: number; rank: number; movement: number; isUser: boolean }[] } {
  const counted = rounds
    .filter((round) => {
      const kickoff = Date.parse(round.kickoff);
      return (leagueId === "all" || round.leagueId === leagueId)
        && (period.start === null || kickoff >= period.start) && (period.end === null || kickoff < period.end)
        && (round.finished || own?.[round.matchId] !== undefined);
    })
    .sort((a, b) => a.kickoff.localeCompare(b.kickoff));
  if (!counted.length) return { matches: 0, ranked: [] };

  const table = (played: readonly FantasyRound[]) => rankByScore([
    ...Object.keys(counted[0].scores).map((name) => ({ name, isUser: false, score: played.reduce((sum, round) => sum + (round.scores[name] ?? 0), 0) })),
    ...(own && ownName ? [{ name: ownName, isUser: true, score: played.reduce((sum, round) => sum + (own[round.matchId] ?? 0), 0) }] : []),
  ]);

  const key = (entry: { name: string; isUser: boolean }) => `${entry.isUser}:${entry.name}`;
  const before = new Map(counted.length > 1 ? table(counted.slice(0, -1)).map((entry) => [key(entry), entry.rank]) : []);
  return { matches: counted.length, ranked: table(counted).map((entry) => ({ ...entry, movement: (before.get(key(entry)) ?? entry.rank) - entry.rank })) };
}
