import { dayIndexFor } from "../../daily/day";
import { dailySlice } from "../../daily/seeded";
import { maxGuesses, whoAreYaXp, type WhoAreYaSport } from "../constants";
import { poolFor, type WhoAthlete } from "./pool";

export { maxGuesses, whoAreYaXp };

/** Bumped when the dealing rule or the pool changes. A day already begun keeps the player saved with it. */
const seedVersion = "v2";

/**
 * The mystery player for a sport on a day: the same for everyone, and no
 * repeat until every well-known player has been used once.
 */
export function mysteryFor(sport: WhoAreYaSport, dayKey: string): WhoAthlete | null {
  const pool = poolFor(sport).filter((athlete) => athlete.famous);
  const [index] = dailySlice(pool.length, `who-are-ya:${seedVersion}:${sport}`, dayIndexFor(dayKey), 1);
  return index === undefined ? null : pool[index];
}
