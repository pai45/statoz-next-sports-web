import type { Sport } from "@/domain/sports";

/** A club or competitor available from the club picker. */
export type FollowableTeam = {
  id: string;
  name: string;
  /** How the match feeds write it, where the name above is cut short. */
  fullName?: string;
  shortName: string;
  color: string;
  /** The second colour, for its crest. */
  color2?: string;
};

/** A competition and the teams a player can follow within it. */
export type FollowableLeague = {
  sport: Sport;
  id: string;
  name: string;
  shortCode: string;
  teams: FollowableTeam[];
};

/** A club with the league it was picked from. Its key, "epl/ars", is what a profile stores. */
export type Club = FollowableTeam & { key: string; sport: Sport; league: string };
