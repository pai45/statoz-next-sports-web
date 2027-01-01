import type { SportMatch, SportTeam } from "../matches";
import type { PlayerSummary } from "../players";
import type { PickMarket } from "../predictions";
import type { LeagueHub } from "./league-hub";
import type { LeagueGame } from "./season";

/* What the league and team pages are given: a season cut down to what they show. */

export type LeagueFace = Pick<PlayerSummary, "sport" | "name" | "number" | "image" | "thumb" | "kit">;

/** Somebody on a board: a player with a face, or a side with its crest. */
export type LeagueEntry = { name: string; note?: string; value: string; face?: LeagueFace; team?: string; href?: string };
export type LeagueBoard = { id: string; label: string; top: LeagueEntry[] };

/** Points after each round for the sides at the top. `round` is what the rounds are called. */
export type LeagueRace = { round: string; rounds: string[]; lines: { team: string; points: number[] }[] };

/** A game with a page of its own in the app can be opened. */
export type PageGame = LeagueGame & { page?: true };

export type LeaguePageData = Pick<LeagueHub, "id" | "sport" | "name" | "season" | "columns" | "tables" | "zones" | "champion" | "rounds"> & {
  teams: Record<string, SportTeam>;
  /** Where a side's or a driver's name leads. */
  links: Record<string, string>;
  /** Drivers are shown by their faces. */
  faces?: Record<string, LeagueFace>;
  /** The latest first. */
  results: PageGame[];
  /** The soonest first. */
  ahead: PageGame[];
  /** The matches there is something to play in. */
  matches: SportMatch[];
  markets: PickMarket[];
  players: LeagueBoard[];
  sides: LeagueBoard[];
  race?: LeagueRace;
  /** Everybody in the league, where there is a list of them. */
  everyone?: string;
};

export type TeamFigure = { label: string; value: string; place?: number };

export type TeamPageData = {
  league: Pick<LeagueHub, "id" | "sport" | "name" | "season" | "zones">;
  team: SportTeam;
  teams: Record<string, SportTeam>;
  /** Their row: where they stand, in which of the league's tables. */
  standing?: { place: number; of: number; table?: string; zone?: number; champion?: true };
  results: PageGame[];
  ahead: PageGame[];
  matches: SportMatch[];
  markets: PickMarket[];
  /** Place after each match they played, as far back as the results go. */
  path: { game: string; place: number }[];
  figures: TeamFigure[];
  /** Their best in the figures that matter most. */
  stars: (LeagueEntry & { label: string })[];
  squad: { label: string; players: (LeagueEntry & { face: LeagueFace })[] }[];
};
