import type { MatchDetailScoreboard, SportMatch } from "@/domain/matches";

import { espnScoreboardFor } from "../espn";

/** Report fields the seeded builder may invent; an ESPN pack either supplies them or clears them. */
const reportKeys = ["trace", "chase", "scorers", "leaders", "boxScore", "innings", "feed", "shots", "runRate", "players", "basketballShots"] as const;

/** Swaps the seeded scoreboard for the ESPN one, so nothing invented sits beside real data. */
export function applyEspnPack(match: SportMatch, scoreboard: MatchDetailScoreboard): void {
  const pack = espnScoreboardFor(match);
  if (!pack) return;
  for (const key of reportKeys) delete scoreboard[key];
  Object.assign(scoreboard, pack);
}
