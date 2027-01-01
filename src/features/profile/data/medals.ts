/**
 * The twelve medals. Each is made of bronze first and can rise to platinum, and
 * every one of them can be won by what Sports really has: predictions, picks,
 * quizzes, streaks, looks and duels. Pure, so a rival's can be told the same way.
 */
export const medalIds = ["eye", "sweep", "days", "call", "profit", "shot", "quiz", "solve", "all", "fire", "look", "rival"] as const;
export type MedalId = (typeof medalIds)[number];
export const medalGroups = ["Predictions", "Picks", "Quizzes", "You"] as const;
export type MedalGroup = (typeof medalGroups)[number];

export type Medal = {
  id: MedalId;
  name: string;
  group: MedalGroup;
  /** What is counted: "50 right answers", "1 right answer". */
  many: string;
  one: string;
  /** What each metal takes, bronze to platinum. */
  steps: readonly [number, number, number, number];
  /** What to press to get closer, and where that is. */
  todo: { label: string; href: string };
};

const medal = (id: MedalId, name: string, group: MedalGroup, many: string, one: string, steps: Medal["steps"], label: string, href: string): Medal => ({ id, name, group, many, one, steps, todo: { label, href } });

export const medals: readonly Medal[] = [
  medal("eye", "Sharp Eye", "Predictions", "right answers", "right answer", [10, 50, 150, 500], "Predict a match", "/"),
  medal("sweep", "Clean Sweep", "Predictions", "matches all right", "match all right", [1, 5, 15, 40], "Predict a match", "/"),
  medal("days", "Ever Present", "Predictions", "matches", "match", [5, 15, 50, 150], "Predict a match", "/"),
  medal("call", "Good Call", "Picks", "picks won", "pick won", [3, 15, 50, 150], "Make a pick", "/picks"),
  medal("profit", "In Profit", "Picks", "coins up", "coin up", [100, 1000, 5000, 25000], "Make a pick", "/picks"),
  medal("shot", "Long Shot", "Picks", "wins at 25% or less", "win at 25% or less", [1, 5, 15, 40], "Find a long shot", "/picks"),
  medal("quiz", "Quiz Regular", "Quizzes", "quizzes finished", "quiz finished", [5, 15, 30, 100], "Play a quiz", "/quiz"),
  medal("solve", "Solver", "Quizzes", "quizzes solved", "quiz solved", [5, 25, 100, 300], "Play a quiz", "/quiz"),
  medal("all", "All Rounder", "Quizzes", "sports with a quiz solved", "sport with a quiz solved", [2, 3, 4, 5], "Try another sport", "/quiz"),
  medal("fire", "On Fire", "You", "days in a row", "day in a row", [3, 7, 30, 100], "Play today", "/quiz"),
  medal("look", "Full Look", "You", "full looks", "full look", [1, 3, 6, 12], "Go to the Shop", "/shop"),
  medal("rival", "Rival", "You", "duels won", "duel won", [1, 10, 40, 100], "Duel a friend", "/friends"),
];

export const medalById = (id: string | null | undefined): Medal | undefined => medals.find((one) => one.id === id);

export const metals = ["none", "bronze", "silver", "gold", "platinum"] as const;
export type Metal = (typeof metals)[number];
/** 0 is not won yet, 4 is platinum. */
export type MedalTier = 0 | 1 | 2 | 3 | 4;
export const metalName = (tier: number) => ["", "Bronze", "Silver", "Gold", "Platinum"][tier];

export type MedalCounts = Record<MedalId, number>;
export type MedalStanding = Medal & {
  have: number;
  tier: MedalTier;
  /** What the next metal takes, and how much of that is still to do. Platinum has neither. */
  next: number | null;
  left: number;
  /** How far the next metal has risen in it, 0 to 1. */
  share: number;
};

export function medalStanding(one: Medal, count: number): MedalStanding {
  const have = Math.max(0, Math.floor(count));
  const tier = one.steps.filter((step) => have >= step).length as MedalTier;
  const next = one.steps.at(tier) ?? null, from = tier ? one.steps[tier - 1] : 0;
  return { ...one, have, tier, next, left: next === null ? 0 : next - have, share: next === null ? 0 : (have - from) / (next - from) };
}

export const medalStandings = (counts: MedalCounts): MedalStanding[] => medals.map((one) => medalStanding(one, counts[one.id]));

/** "4 more right answers", "1 more match predicted". Nothing once it is platinum. */
export const stillToDo = ({ left, many, one }: MedalStanding) => (left ? `${left.toLocaleString("en-GB")} more ${left === 1 ? one : many}` : "");

/** The closest to their next metal, of those with something in them. */
export const nearest = (all: readonly MedalStanding[]): MedalStanding[] => all.filter(({ next, have }) => next !== null && have > 0).sort((a, b) => b.share - a.share);

/** The finest first, and of the same metal the one that is further on. */
export const finest = (all: readonly MedalStanding[]): MedalStanding[] => all.filter(({ tier }) => tier > 0).sort((a, b) => b.tier - a.tier || b.share - a.share);

/** What hangs on the stage: what they chose, and their finest in the places that are left. */
export function hanging(all: readonly MedalStanding[], pins: readonly string[]): MedalStanding[] {
  const chosen = pins.flatMap((id) => all.find((one) => one.id === id && one.tier > 0) ?? []);
  return [...chosen, ...finest(all).filter((one) => !chosen.includes(one))].slice(0, 3);
}

/** The name under theirs: the medal they chose, or their finest. */
export const titleOf = (all: readonly MedalStanding[], title: string | null): MedalStanding | undefined => all.find((one) => one.id === title && one.tier > 0) ?? finest(all)[0];
