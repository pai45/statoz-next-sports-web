import { creditsSpent, fantasyPrizeFor, type PlayerIndex } from "./rules";
import type { FantasyLine, FantasyPlayer, FantasyPosition, FantasyTeam } from "./types";

export type PointsRow = { label: string; amount?: number; points: number };

const goal: Record<FantasyPosition, number> = { GK: 10, DEF: 6, MID: 5, FWD: 4 };
const shutout: Record<FantasyPosition, number> = { GK: 4, DEF: 4, MID: 1, FWD: 0 };
const guards = (position: FantasyPosition) => position === "GK" || position === "DEF";
const defensiveActions = (line: FantasyLine) => (line.tkl ?? 0) + (line.int ?? 0) + (line.clr ?? 0) + (line.blk ?? 0);

type Rule = {
  label: string;
  /** Shown in the rules table: one value for everyone, or one per position. */
  worth: number | Record<FantasyPosition, number>;
  score: (line: FantasyLine, position: FantasyPosition) => { amount?: number; points: number };
};

const each = (label: string, key: keyof FantasyLine, points: number): Rule => ({
  label, worth: points, score: (line) => ({ amount: line[key] ?? 0, points: (line[key] ?? 0) * points }),
});

/** Every rule once: the rules table and the scoring both read this list. */
export const scoringRules: Rule[] = [
  { label: "Played under 60 minutes", worth: 1, score: (line) => ({ points: line.min > 0 && line.min < 60 ? 1 : 0 }) },
  { label: "Played 60 minutes or more", worth: 2, score: (line) => ({ points: line.min >= 60 ? 2 : 0 }) },
  { label: "Goal", worth: goal, score: (line, position) => ({ amount: line.g ?? 0, points: (line.g ?? 0) * goal[position] }) },
  each("Assist", "a", 3),
  each("Shot on target", "sot", 1),
  each("Chance created", "kp", 1),
  { label: "Every 25 passes completed", worth: 1, score: (line) => ({ amount: line.pass ?? 0, points: Math.floor((line.pass ?? 0) / 25) }) },
  { label: "Every 3 defensive actions", worth: 1, score: (line) => ({ amount: defensiveActions(line), points: Math.floor(defensiveActions(line) / 3) }) },
  { label: "No goals conceded in 60+ minutes", worth: shutout, score: (line, position) => ({ points: line.min >= 60 && !line.gc ? shutout[position] : 0 }) },
  { label: "Every 2 saves", worth: { GK: 1, DEF: 0, MID: 0, FWD: 0 }, score: (line, position) => ({ amount: line.sav ?? 0, points: position === "GK" ? Math.floor((line.sav ?? 0) / 2) : 0 }) },
  { label: "Penalty saved", worth: { GK: 5, DEF: 0, MID: 0, FWD: 0 }, score: (line, position) => ({ amount: line.psv ?? 0, points: position === "GK" ? (line.psv ?? 0) * 5 : 0 }) },
  { label: "Every 2 goals conceded", worth: { GK: -1, DEF: -1, MID: 0, FWD: 0 }, score: (line, position) => ({ amount: line.gc ?? 0, points: guards(position) ? 0 - Math.floor((line.gc ?? 0) / 2) : 0 }) },
  { label: "Yellow card", worth: -1, score: (line) => ({ points: line.yc && !line.rc ? -1 : 0 }) },
  { label: "Red card", worth: -3, score: (line) => ({ points: line.rc ? -3 : 0 }) },
  each("Penalty missed", "pms", -2),
  each("Own goal", "og", -2),
];

/** Where a player's points came from. Empty when they never came on. */
export function pointsBreakdown(player: Pick<FantasyPlayer, "position" | "line">): PointsRow[] {
  const { line, position } = player;
  if (!line) return [];
  return scoringRules.flatMap((rule) => {
    const { amount, points } = rule.score(line, position);
    return points ? [{ label: rule.label, amount, points }] : [];
  });
}

export function playerPoints(player: Pick<FantasyPlayer, "position" | "line">): number {
  return pointsBreakdown(player).reduce((sum, row) => sum + row.points, 0);
}

export type Armband = "captain" | "vice" | null;

export function armbandOf(team: FantasyTeam, playerId: string): Armband {
  return playerId === team.captainId ? "captain" : playerId === team.viceId ? "vice" : null;
}

/** A half point rounds up, the way a prediction boost does. */
export function withArmband(points: number, armband: Armband): number {
  return armband === "captain" ? points * 2 : armband === "vice" ? Math.ceil(points * 1.5) : points;
}

export function teamPoints(team: FantasyTeam, index: PlayerIndex): number {
  return team.picks.reduce((sum, id) => {
    const player = id ? index.get(id) : undefined;
    return player ? sum + withArmband(playerPoints(player), armbandOf(team, player.id)) : sum;
  }, 0);
}

export type FantasyEntrant = { name: string; team: FantasyTeam; isUser?: boolean };
export type RankedEntrant = FantasyEntrant & { rank: number; points: number; spent: number; prize: number };

/** Most points first; level teams go to the one that cost less, then by name. */
export function rankEntrants(entrants: readonly FantasyEntrant[], index: PlayerIndex): RankedEntrant[] {
  return entrants
    .map((entrant) => ({ ...entrant, points: teamPoints(entrant.team, index), spent: creditsSpent(entrant.team, index) }))
    .sort((a, b) => b.points - a.points || a.spent - b.spent || a.name.localeCompare(b.name))
    .map((entrant, at) => ({ ...entrant, rank: at + 1, prize: fantasyPrizeFor(at + 1) }));
}
