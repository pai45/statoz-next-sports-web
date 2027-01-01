import type { Sport } from "@/domain/sports";

/**
 * Everything the player chose about themselves, and the small settings that
 * belong to them rather than to any one mode.
 *
 * Flutter keeps these as eight separate keys in `SecureGameStorage`; on the web
 * they are one record, because a single parse is what the profile actually
 * wants and a partial write can never leave two keys disagreeing.
 */
export type ProfileIdentity = {
  /** The name chosen during first-run setup. */
  displayName: string;
  avatarId: string;
  bannerId: string;
  primarySport: Sport;
  followedLeagueIds: string[];
  /** The clubs they follow, first picked first, each by its key: "epl/ars". */
  clubs: string[];
  /**
   * The shareable `XXXX-XXXX` tag. Minted on first read in the browser and
   * never regenerated, so it can be handed to another player.
   */
  playerTag: string | null;
  /** IANA zone id, or `device` to follow the browser. Null until chosen. */
  timeZoneId: string | null;
  /** How they read a clock: 19:30, or 7:30 pm. */
  clock: Clock;
  /** The medal whose name stands under theirs. Without one it is their best. */
  title: string | null;
  /** The medals hanging on their stage and on their pass, the last one chosen first. */
  pins: string[];
  /** The metal of each medal when it was last celebrated. Null until the first look. */
  medalsSeen: Record<string, number> | null;
  /** The levels whose coins they have taken. */
  levelsTaken: number[];
};

export type Clock = "24" | "12";

export type TimeZoneOption = {
  /** IANA zone id. */
  id: string;
  label: string;
  /** Pre-formatted standard offset, e.g. `UTC+05:30`. */
  utcOffset: string;
};
