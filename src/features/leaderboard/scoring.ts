import type {
  GameMode,
  LeaderboardType,
  BoardMeta,
  MatchesBoard,
  TournamentScope,
} from "./types";

/**
 * How a board reads the field.
 *
 * Every rival has exactly one canonical XP; a board is a lens on it, never a
 * separate table of numbers. Keeping the arithmetic here — pure, with no store
 * or hook behind it — is what makes that checkable.
 */

export const leaderboardTypeOrder: LeaderboardType[] = ["matches", "scoreline", "fantasy", "games"];

/** Boards that add up what each match gave, on the demo's own calendar. Nothing is known from before this season. */
export const addsUpMatches = (type: LeaderboardType): type is "scoreline" | "fantasy" => type === "scoreline" || type === "fantasy";

export const matchesBoardOrder: MatchesBoard[] = ["players", "teams"];

export const tournamentScopeOrder: TournamentScope[] = [
  "weekly",
  "season",
  "allTime",
];

export function jsSafeHash(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) % 0x7fffffff;
  }
  return hash;
}

/** An empty record stays at zero, and no score drops below it. */
export function leagueAdjustedScore(base: number, leagueId: string): number {
  if (base <= 0) return 0;
  return Math.max(0, base + (jsSafeHash(leagueId) % 700) - 320);
}

/** What the score column is measured in. All-time still moves weekly; a board that adds up matches moves with each of them. */
export function scoreMetaFor(
  type: LeaderboardType,
  isTeamBoard: boolean,
  scope: TournamentScope,
): BoardMeta {
  if (addsUpMatches(type)) return { unit: "PTS", comparison: "last match" };
  const comparison = scope === "season" ? "last season" : "last week";
  if (isTeamBoard) return { unit: "PTS", comparison };
  return { unit: type === "games" ? "W" : "XP", comparison };
}

/** A season is six weeks of play, and all-time is twenty-seven. */
function weeksIn(scope: TournamentScope): number {
  return scope === "weekly" ? 1 : scope === "season" ? 6 : 27;
}

/** A rival's canonical XP, read through the active board's lens. */
export function scoreFor(
  type: Exclude<LeaderboardType, "scoreline" | "fantasy">,
  base: number,
  scope: TournamentScope,
  mode: GameMode,
  leagueId: string,
): number {
  switch (type) {
    case "matches":
      return leagueAdjustedScore(base * weeksIn(scope), leagueId);
    case "games":
      // Wins, not XP — a rough weekly win count with a nudge per mode.
      if (base <= 0) return 0;
      return Math.max(0, Math.round(base / 55) + (jsSafeHash(mode) % 9) - 4) * weeksIn(scope);
  }
}

/**
 * Places a scored field in order. The board ranks on the score it shows, so
 * the numbers always read top-down; equal scores fall back to the name, which
 * keeps the order stable between renders.
 */
export function rankByScore<T extends { name: string; score: number }>(field: readonly T[]): (T & { rank: number })[] {
  return [...field]
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

/**
 * What it takes to move up: whoever is just above, and how much passes them.
 * The leader gets whoever is behind, and how far. Level scores rank by name, so
 * to pass somebody takes one more than they have.
 */
export function climbFrom<T extends { rank: number; score: number }>(ranked: readonly T[], rank: number): { other: T; gap: number; leading: boolean } | null {
  const own = ranked.find((entry) => entry.rank === rank);
  const other = ranked.find((entry) => entry.rank === (rank === 1 ? 2 : rank - 1));
  if (!own || !other) return null;
  return rank === 1 ? { other, gap: own.score - other.score, leading: true } : { other, gap: other.score - own.score + 1, leading: false };
}

/** An amount in a board's unit, in words: "1 win", "36 wins", "1,981 XP". */
export function amountIn(unit: string, amount: number): string {
  const word = unit === "W" ? "win" : unit === "PTS" ? "point" : null;
  return `${amount.toLocaleString("en-US")} ${word ? (amount === 1 ? word : `${word}s`) : unit}`;
}

/** Entries whose name holds every word of the query; two characters minimum. */
export function searchEntries<T extends { name: string }>(entries: readonly T[], query: string): T[] {
  const normalized = query.trim().toLocaleLowerCase().replace(/\s+/g, " ");
  if (normalized.length < 2) return [];
  const words = normalized.split(" ");
  return entries.filter((entry) => words.every((word) => entry.name.toLocaleLowerCase().includes(word)));
}
