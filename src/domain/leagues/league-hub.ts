import type { SportTeam } from "../matches";
import type { Sport } from "../sports";
import type { GameResult, LeagueGame } from "./season";

/** What a place in the table is worth. The tone is a colour of light: three steps up, one down. */
export type LeagueZone = { label: string; tone: "first" | "second" | "third" | "down" };

/** One figure of a table. A phone has room for the ones that are not `wide`. */
export type LeagueColumn = { id: string; label: string; name: string; wide?: boolean };

export type LeagueTableRow = {
  team: string;
  place: number;
  /** Places won since the round before, or lost. */
  move?: number;
  /** In the order of the columns; the last one is what the table goes by. */
  cells: string[];
  /** The latest results, oldest first. */
  form?: GameResult[];
  /** Which of the league's zones. */
  zone?: number;
};

export type LeagueTable = { id: string; label: string; rows: LeagueTableRow[] };

/** A competition and everybody in it. */
export type LeagueHub = {
  id: string;
  sport: Sport;
  name: string;
  fullName: string;
  shortCode: string;
  season: string;
  teams: SportTeam[];
  columns: LeagueColumn[];
  /** None where nobody keeps a table, such as T20 internationals. */
  tables: LeagueTable[];
  zones: LeagueZone[];
  /** Every match of the season this app may show, in the order they start. */
  games: LeagueGame[];
  /** Who won it, once it is over. */
  champion?: string;
  /** Formula 1: points after each race, for the first few. */
  rounds?: LeagueRound[];
};

/** One Grand Prix: the first three, and what everybody took from the weekend. */
export type LeagueRound = { id: string; code: string; name: string; podium: string[]; points: Record<string, number> };
