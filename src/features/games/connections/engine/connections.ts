import { bingoCareers } from "../../football-bingo/data/careers";
import { clubLabel } from "../../football-bingo/data/clubs";
import { dayIndexFor } from "../../daily/day";
import { seededRandom } from "../../daily/seeded";
import { gridClubIds } from "../../grid/engine/grid";
import { maxMistakes, maxReveals } from "../constants";
import { alsoAt, knownFor } from "../data/known-for";

/**
 * Football Connections: sixteen players and the four clubs they belong to, all
 * on show. Find the four players of each club.
 *
 * A wrong four costs a life and says how many of them were right. A player who
 * is stuck can have up to two clubs revealed: their four line up, for no life
 * and no XP.
 *
 * Built from the same senior-club record as the Grid and Bingo. A puzzle is
 * only dealt when every player is known for the club they stand for and played
 * for none of the other three, and when no other club links four of the
 * sixteen, so any four who really shared a club are one of the groups.
 */

export type ConnectionGroup = {
  clubId: string;
  label: string;
  playerIds: string[];
  /** 0 = easiest to 3 = hardest. */
  level: 0 | 1 | 2 | 3;
};

export type ConnectionsPuzzle = {
  id: string;
  /** Easiest first. */
  groups: ConnectionGroup[];
  /** All the player ids in their dealt order. */
  tiles: string[];
};

/** How a puzzle stands. */
export type Progress = {
  /** Clubs whose four are on their row, in order: found, or revealed. */
  solved: string[];
  /** The ones among them that were revealed. */
  revealed: string[];
  /** Every four put forward, right or wrong. */
  guesses: string[][];
  /** Lives gone. */
  mistakes: number;
};

export const freshProgress: Progress = { solved: [], revealed: [], guesses: [], mistakes: 0 };

const recorded = new Map(bingoCareers.map((career) => [career.playerId, new Set(career.clubHistory.map((spell) => spell.clubId))]));
/** The record, with the clubs it leaves out. */
const careerClubs = new Map([...recorded].map(([id, clubs]) => [id, new Set([...clubs, ...(alsoAt.get(id) ?? [])])]));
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

export const reshuffled = (ids: readonly string[]): string[] => shuffled(ids, Math.random);

/* ---- Dealing -------------------------------------------------------------------- */

type Rules = {
  /** Four clubs to try. */
  clubs: (random: () => number) => string[];
  /** The players who can stand for a club. */
  playersOf: (clubId: string) => readonly string[];
  /** Whether a player's record has the club. */
  played: (id: string, clubId: string) => boolean;
  strayAllowed: boolean;
  /** Higher is easier. */
  ease: (group: ConnectionGroup) => number;
};

const sizeOf = (clubs: ReadonlyMap<string, ReadonlySet<string>>) => new Map(gridClubIds.map((id) => [id, [...clubs.values()].filter((own) => own.has(id)).length]));
const clubSize = sizeOf(recorded);
const knownAt = new Map(gridClubIds.map((clubId) => [clubId, [...knownFor].filter(([, clubs]) => clubs.includes(clubId)).map(([id]) => id).sort()]));

const dealt = gridClubIds.filter((clubId) => knownAt.get(clubId)!.length >= 4);

const fair: Rules = {
  // The more players a club has to choose from, the more often it comes up: the same four never stand in every week.
  clubs: (random) =>
    dealt
      .map((clubId) => ({ clubId, draw: random() ** (1 / knownAt.get(clubId)!.length) }))
      .sort((a, b) => b.draw - a.draw)
      .slice(0, 4)
      .map(({ clubId }) => clubId),
  playersOf: (clubId) => knownAt.get(clubId)!,
  played: (id, clubId) => careerClubs.get(id)?.has(clubId) ?? false,
  strayAllowed: false,
  // The club whose four are best known for it is the easiest; the bigger club settles it.
  ease: ({ clubId, playerIds }) => playerIds.filter((id) => knownFor.get(id)![0] === clubId).length * 1000 + (clubSize.get(clubId) ?? 0),
};

/** The deal before January 2027, which took any club on the record. Only a day begun on it still needs it. */
const earlier = (strayAllowed: boolean): Rules => ({
  clubs: (random) => shuffled(gridClubIds, random).slice(0, 4),
  playersOf: (clubId) => [...recorded].filter(([, clubs]) => clubs.has(clubId)).map(([id]) => id).sort(),
  played: (id, clubId) => recorded.get(id)?.has(clubId) ?? false,
  strayAllowed,
  ease: ({ clubId }) => clubSize.get(clubId) ?? 0,
});

/** Whether a club outside the puzzle's own links four or more of the players. */
function hasStrayGroup(groups: readonly ConnectionGroup[], { played }: Rules): boolean {
  const own = new Set(groups.map((group) => group.clubId));
  const ids = groups.flatMap((group) => group.playerIds);
  const others = new Set(ids.flatMap((id) => [...(careerClubs.get(id) ?? [])]).filter((clubId) => !own.has(clubId)));
  return [...others].some((clubId) => ids.filter((id) => played(id, clubId)).length >= 4);
}

function deal(seed: string, rules: Rules): ConnectionsPuzzle | null {
  const random = seededRandom(seed);
  // Most deals fail on a club that links four by accident; the cap is far above the worst day.
  for (let attempt = 0; attempt < 4000; attempt += 1) {
    const clubs = rules.clubs(random);
    const groups: ConnectionGroup[] = [];
    for (const clubId of clubs) {
      const others = clubs.filter((other) => other !== clubId);
      const eligible = rules.playersOf(clubId).filter((id) => others.every((other) => !rules.played(id, other)));
      if (eligible.length < 4) break;
      groups.push({ clubId, label: clubLabel(clubId), playerIds: shuffled(eligible, random).slice(0, 4), level: 0 });
    }
    if (groups.length !== 4) continue;
    if (!rules.strayAllowed && hasStrayGroup(groups, rules)) continue;
    const ranked = [...groups].sort((a, b) => rules.ease(b) - rules.ease(a));
    ranked.forEach((group, index) => (group.level = index as 0 | 1 | 2 | 3));
    return { id: seed, groups: ranked, tiles: shuffled(ranked.flatMap((group) => group.playerIds), random) };
  }
  return null;
}

export function connectionsFromSeed(seed: string): ConnectionsPuzzle | null {
  return deal(seed, fair);
}

/**
 * The day's puzzle. `guesses` are the fours already put forward that day: a day
 * begun on an earlier deal holds players the new one lacks, and keeps the board
 * it was started on.
 */
export function dailyConnections(dayKey: string, guesses: readonly string[][] = []): ConnectionsPuzzle | null {
  const seed = `connections:v1:football:${dayIndexFor(dayKey)}`;
  const puzzle = connectionsFromSeed(seed);
  const onBoard = (deck: ConnectionsPuzzle | null) => guesses.every((guess) => guess.every((id) => deck?.tiles.includes(id)));
  if (onBoard(puzzle)) return puzzle;
  return [false, true].map((strayAllowed) => deal(seed, earlier(strayAllowed))).find(onBoard) ?? puzzle;
}

/** The practice round's: three clubs, and players nobody has to think about. */
export const practicePuzzle: ConnectionsPuzzle = (() => {
  const groups = ([["barca", "messi", "neymar", "ronaldinho", "rivaldo"], ["manutd", "rooney", "rio-ferdinand", "vidic", "nani"], ["bayern", "neuer", "ribery", "klose", "boateng"]] as const).map(
    ([clubId, ...ids], index): ConnectionGroup => ({ clubId, label: clubLabel(clubId), playerIds: ids.map((id) => `bingo-${id}`), level: index as 0 | 1 | 2 }),
  );
  return { id: "connections:practice", groups, tiles: shuffled(groups.flatMap((group) => group.playerIds), seededRandom("connections:practice")) };
})();

/* ---- Playing -------------------------------------------------------------------- */

/** The club most of the picks played for. On a tie it is the one the player was going for. */
export function closest(puzzle: ConnectionsPuzzle, picks: readonly string[], aim?: string): { group: ConnectionGroup; count: number } {
  return puzzle.groups
    .map((group) => ({ group, count: picks.filter((id) => group.playerIds.includes(id)).length }))
    .reduce((best, next) => (next.count > best.count || (next.count === best.count && next.group.clubId === aim) ? next : best));
}

/** The club four picks complete, whichever one the player was going for. */
export function judge(puzzle: ConnectionsPuzzle, picks: readonly string[]): ConnectionGroup | null {
  const { group, count } = closest(puzzle, picks);
  return count === 4 ? group : null;
}

export function groupOf(puzzle: ConnectionsPuzzle, playerId: string): ConnectionGroup | undefined {
  return puzzle.groups.find((group) => group.playerIds.includes(playerId));
}

export const isOver = (puzzle: ConnectionsPuzzle, { solved, mistakes }: Progress): boolean => solved.length >= puzzle.groups.length || mistakes >= maxMistakes;

/** Whether these four have been put forward before. */
export const alreadyTried = ({ guesses }: Progress, picks: readonly string[]): boolean => guesses.some((guess) => guess.length === picks.length && guess.every((id) => picks.includes(id)));

/** The clubs the player found without a reveal. Only these count, for XP and against a friend. */
export const foundAlone = ({ solved, revealed }: Progress): string[] => solved.filter((clubId) => !revealed.includes(clubId));

/** Puts four players forward. */
export function connect(puzzle: ConnectionsPuzzle, progress: Progress, picks: readonly string[]): Progress {
  if (isOver(puzzle, progress) || picks.length !== 4 || alreadyTried(progress, picks)) return progress;
  const group = judge(puzzle, picks);
  const guesses = [...progress.guesses, [...picks]];
  return group ? { ...progress, guesses, solved: [...progress.solved, group.clubId] } : { ...progress, guesses, mistakes: progress.mistakes + 1 };
}

export const revealsLeft = ({ revealed }: Progress): number => maxReveals - revealed.length;

/** Shows the four of one club. */
export function reveal(puzzle: ConnectionsPuzzle, progress: Progress, clubId: string): Progress {
  const unknown = puzzle.groups.some((group) => group.clubId === clubId) && !progress.solved.includes(clubId);
  if (!unknown || isOver(puzzle, progress) || revealsLeft(progress) <= 0) return progress;
  return { ...progress, solved: [...progress.solved, clubId], revealed: [...progress.revealed, clubId] };
}
