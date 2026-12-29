import { bingoCareers } from "../../football-bingo/data/careers";
import { clubLabel } from "../../football-bingo/data/clubs";
import { dayIndexFor } from "../../daily/day";
import { seededRandom } from "../../daily/seeded";
import { gridClubIds } from "../../grid/engine/grid";

/**
 * Football Connections: sixteen players, four hidden clubs. Find the four
 * players who share each club.
 *
 * Built from the same senior-club record as the Grid and Bingo. A puzzle is
 * only dealt when every player played for exactly one of its four clubs, and
 * when no other club on record links four of the sixteen, so any four who
 * really shared a club are one of the groups.
 */

export type ConnectionGroup = {
  clubId: string;
  label: string;
  playerIds: string[];
  /** 0 = easiest (most-represented club) to 3 = hardest. */
  level: 0 | 1 | 2 | 3;
};

export type ConnectionsPuzzle = {
  id: string;
  groups: ConnectionGroup[];
  /** All sixteen player ids in their dealt order. */
  tiles: string[];
};

const careerClubs = new Map(
  bingoCareers.map((career) => [career.playerId, new Set(career.clubHistory.map((spell) => spell.clubId))]),
);
const names = new Map(bingoCareers.map((career) => [career.playerId, career.name]));

export function playerName(id: string): string {
  return names.get(id) ?? id;
}

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items];
  for (let index = out.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [out[index], out[swap]] = [out[swap], out[index]];
  }
  return out;
}

const clubSize = new Map(gridClubIds.map((id) => [id, [...careerClubs.values()].filter((clubs) => clubs.has(id)).length]));

/** Whether a club outside the puzzle's own links four or more of the players. */
function hasStrayGroup(groups: ConnectionGroup[]): boolean {
  const own = new Set(groups.map((group) => group.clubId));
  const counts = new Map<string, number>();
  for (const id of groups.flatMap((group) => group.playerIds)) {
    for (const clubId of careerClubs.get(id) ?? []) {
      if (!own.has(clubId)) counts.set(clubId, (counts.get(clubId) ?? 0) + 1);
    }
  }
  return [...counts.values()].some((count) => count >= 4);
}

function deal(seed: string, allowStrayGroups: boolean): ConnectionsPuzzle | null {
  const random = seededRandom(seed);
  // About one deal in fourteen is free of stray groups; the cap is far above the worst day.
  for (let attempt = 0; attempt < 4000; attempt += 1) {
    const clubs = shuffled(gridClubIds, random).slice(0, 4);
    const groups: ConnectionGroup[] = [];
    for (const clubId of clubs) {
      const others = clubs.filter((other) => other !== clubId);
      // Played for this club and none of the other three.
      const eligible = [...careerClubs]
        .filter(([, played]) => played.has(clubId) && others.every((other) => !played.has(other)))
        .map(([id]) => id)
        .sort();
      if (eligible.length < 4) break;
      groups.push({ clubId, label: clubLabel(clubId), playerIds: shuffled(eligible, random).slice(0, 4), level: 0 });
    }
    if (groups.length !== 4) continue;
    if (!allowStrayGroups && hasStrayGroup(groups)) continue;
    // The best-known clubs are the easiest groups.
    const ranked = [...groups].sort((a, b) => (clubSize.get(b.clubId) ?? 0) - (clubSize.get(a.clubId) ?? 0));
    ranked.forEach((group, index) => (group.level = index as 0 | 1 | 2 | 3));
    return { id: seed, groups: ranked, tiles: shuffled(ranked.flatMap((group) => group.playerIds), random) };
  }
  return null;
}

export function connectionsFromSeed(seed: string): ConnectionsPuzzle | null {
  return deal(seed, false);
}

/**
 * The day's puzzle. `guesses` are the fours already submitted that day: a day
 * begun before stray groups were ruled out holds players the new deal lacks,
 * and keeps the board it was started on.
 */
export function dailyConnections(dayKey: string, guesses: readonly string[][] = []): ConnectionsPuzzle | null {
  const seed = `connections:v1:football:${dayIndexFor(dayKey)}`;
  const puzzle = connectionsFromSeed(seed);
  const onBoard = (deck: ConnectionsPuzzle | null) => guesses.every((guess) => guess.every((id) => deck?.tiles.includes(id)));
  if (onBoard(puzzle)) return puzzle;
  const earlier = deal(seed, true);
  return onBoard(earlier) ? earlier : puzzle;
}

/** The group four picks complete, if any, and how close the best group came. */
export function judge(puzzle: ConnectionsPuzzle, picks: string[]): { group: ConnectionGroup | null; bestOverlap: number } {
  let bestOverlap = 0;
  for (const group of puzzle.groups) {
    const overlap = picks.filter((id) => group.playerIds.includes(id)).length;
    if (overlap === 4) return { group, bestOverlap: 4 };
    bestOverlap = Math.max(bestOverlap, overlap);
  }
  return { group: null, bestOverlap };
}

export function groupOf(puzzle: ConnectionsPuzzle, playerId: string): ConnectionGroup | undefined {
  return puzzle.groups.find((group) => group.playerIds.includes(playerId));
}
