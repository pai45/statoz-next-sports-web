/** Fantasy football: eleven players picked from the two teams in one match. */

export type FantasyPosition = "GK" | "DEF" | "MID" | "FWD";
export type FantasySide = "home" | "away";

/** What a player did in the match. A missing figure is zero. */
export type FantasyLine = {
  min: number;
  g?: number;
  a?: number;
  /** Shots on target. */
  sot?: number;
  /** Chances created. */
  kp?: number;
  /** Passes completed. */
  pass?: number;
  tkl?: number;
  int?: number;
  clr?: number;
  blk?: number;
  sav?: number;
  /** Penalties saved, and missed. */
  psv?: number;
  pms?: number;
  /** Goals conceded while on the pitch. */
  gc?: number;
  yc?: number;
  rc?: number;
  og?: number;
};

export type FantasyPlayer = {
  id: string;
  name: string;
  shortName: string;
  side: FantasySide;
  number: string;
  position: FantasyPosition;
  /** Named in the starting eleven rather than on the bench. */
  starter: boolean;
  /** Credits. */
  price: number;
  season: { games: number; goals: number; assists: number; cleanSheets: number };
  /** Null for a substitute who never came on. */
  line: FantasyLine | null;
};

/**
 * A team as it is being built. `picks` runs in formation order, goalkeeper
 * first, with null for a slot that is still open.
 */
export type FantasyTeam = {
  formation: string;
  picks: (string | null)[];
  captainId: string | null;
  viceId: string | null;
};

/** One match on the season board: what every rival scored in it. */
export type FantasyRound = {
  matchId: string;
  leagueId: string;
  kickoff: string;
  finished: boolean;
  scores: Record<string, number>;
};

export type FantasyRival = { name: string; team: FantasyTeam };

export type FantasyContest = {
  matchId: string;
  /** When the real match was played, and how it ended. */
  playedAt: string;
  score: { home: number; away: number };
  /** Shirt and trim colours. */
  kits: Record<FantasySide, [string, string]>;
  players: FantasyPlayer[];
  rivals: FantasyRival[];
  /** The legal team that would have scored the most. */
  best: FantasyTeam;
};
