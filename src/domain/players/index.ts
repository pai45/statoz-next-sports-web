import type { Sport } from "@/domain/sports";
import type { PlayerStandings } from "./standing";

export * from "./competitions";
export * from "./search";
export * from "./stats";
export * from "./standing";
export * from "./matches";
export * from "./table";
export * from "./compare";
export * from "./files";
export * from "./season-map";
export * from "./about";

export type PlayerTeam = { league: string; team: string; code: string; id?: string };
export type PlayerMatch = {
  id: string; league: string; date: string; title: string;
  summary: string; partial?: boolean; box?: boolean;
  /** Known from a season log only; the app has no report to open. */
  archive?: boolean;
  result?: string; score?: string; opponent?: string; home?: boolean;
  /** Figures for this match by stat name. A stat that is missing was zero. */
  line?: Record<string, number | string>;
  /** Each innings of a match played over days, where one line would hide the other. */
  innings?: Record<string, number | string>[];
};
/** Where a player stands in their own league for one season stat. */
export type PlayerRank = { metric: string; place: number; league: string };
export type Player = {
  sport: Sport;
  id: string;
  name: string;
  role?: string;
  number?: string;
  country?: string;
  teams: PlayerTeam[];
  image?: string;
  /** Small copy of the portrait for lists. */
  thumb?: string;
  /** Club colours as hex without the hash, for players without a portrait. */
  kit?: (string | undefined)[];
  bio: Record<string, string>;
  season?: string;
  stats: Record<string, string>;
  matches: PlayerMatch[];
  ranks?: PlayerRank[];
};
/** One season at one club. Football counts league matches only. */
export type CareerSeason = { season: string; team?: string; stats: Record<string, string> };
export type PlayerCareer = {
  /** This season across every competition, for football. */
  competitions?: { name: string; team?: string; stats: Record<string, string> }[];
  seasons?: CareerSeason[]; totals?: Record<string, string>;
  teams?: { name: string; years: string; national?: boolean }[];
  /** Cricket: whole career by format, ICC tournaments by edition, and leagues over every season. */
  formats?: { name: string; stats: Record<string, string> }[];
  icc?: { name: string; season: string; stats: Record<string, string> }[];
  leagues?: { name: string; years: string; stats: Record<string, string> }[];
  honours?: { name: string; count: number; seasons: string[] }[];
};
/** One of cricket's formats or competitions on a player's page. */
export type PlayerView = {
  key: string; label: string; season?: string;
  stats: Record<string, string>; career?: Record<string, string>;
  ranks: PlayerRank[]; standings?: PlayerStandings; matches: PlayerMatch[];
};
export type IccRank = { format: string; kind: string; place: number; rating: number };
export type PlayerSummary = Omit<Player, "bio" | "matches" | "stats" | "ranks"> & {
  metric?: string; value?: string;
  /** Season numbers in the order of scoreKeys for the sport. */
  scores?: string[];
  /** Too little played for averages to rank: 1 the main numbers, 2 a cricketer's bowling, 3 both. */
  thin?: number;
  /** Cricket competitions with figures for this player. */
  formats?: string[];
  /** Named in a competition's table without a page of their own. */
  unlisted?: boolean;
};

export function playerPath(sport: Sport, id: string) {
  return `/players/${sport}/${id}`;
}
