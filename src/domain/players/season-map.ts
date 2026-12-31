import type { SportTeam } from "@/domain/matches";

/** Where a player was on the ball this season, stored short. Games are newest first. */
export type PlayerMap = {
  /** Football: match, minutes and the spot the line-up gave him. NBA: match only. */
  games: (string | [id: string, minutes: number | null, spot: string | null])[];
  /** Touches as a surface of 36 by 24 cells, "0" cold to "z" the busiest, attacking to the right. */
  heat?: string; touches?: number; over?: number;
  shots?: (number | string)[][];
  /** Expected goals of the season and those of the shots on target, when every shot was measured. */
  xg?: [number, number];
  /** Starts by spot, the usual one first. */
  spots?: [spot: string, starts: number][];
};
export const heatGrid = { wide: 36, deep: 24 };

export type ShotOutcome = "goal" | "saved" | "woodwork" | "missed" | "blocked";
const outcomes: ShotOutcome[] = ["goal", "saved", "woodwork", "missed", "blocked"];
const bodies = ["Left foot", "Right foot", "Header"];
const situations = ["Open play", "Fast break", "Corner", "Free kick", "Penalty", "Set piece", "Throw-in"];
export type PitchShot = {
  id: number; game: string; minute: string;
  /** Percent of the pitch: x towards the goal attacked, y from the attacker's right. */
  x: number; y: number;
  outcome: ShotOutcome; body?: string; situation?: string; inBox: boolean;
  xg?: number; xgot?: number;
  /** Where it was heading: percent across the pitch, and percent of the way up a little over the bar. */
  target?: { y: number; z: number };
};
const gameId = (game: PlayerMap["games"][number]) => typeof game === "string" ? game : game[0];

export function pitchShots(map: PlayerMap): PitchShot[] {
  return (map.shots ?? []).map(([game, minute, x, y, outcome, body, situation, xg, xgot, across, up], id) => ({
    id, game: gameId(map.games[Number(game)]), minute: String(minute), x: Number(x), y: Number(y), outcome: outcomes[Number(outcome)], body: bodies[Number(body)], situation: situations[Number(situation)],
    // The box is 16.5 m deep and 40.3 m wide on a pitch of 105 by 68.
    inBox: Number(x) >= 84.3 && Math.abs(Number(y) - 50) <= 29.65,
    ...(xg !== undefined ? { xg: Number(xg), xgot: Number(xgot) } : {}), ...(across !== undefined ? { target: { y: Number(across), z: Number(up) } } : {}),
  }));
}
export type ShotFilter<T> = { label: string; count: number; test: (shot: T) => boolean };
function filtersOf<T>(shots: T[], plan: [string, (shot: T) => boolean][]): ShotFilter<T>[] {
  // A filter that keeps nothing, or everything, is not a choice.
  return plan.map(([label, test]) => ({ label, test, count: shots.filter(test).length })).filter(f => f.count > 0 && f.count < shots.length);
}
export const pitchFilters = (shots: PitchShot[]) => filtersOf(shots, [
  ["Goals", s => s.outcome === "goal"], ["In the box", s => s.inBox], ["Outside", s => !s.inBox],
  ...bodies.map((body): [string, (s: PitchShot) => boolean] => [body, s => s.body === body]),
  ...situations.map((situation): [string, (s: PitchShot) => boolean] => [situation, s => s.situation === situation]),
]);
/** The foot a player shoots with, when it is clearly one of them. */
export function strongFoot(shots: PitchShot[]): string | undefined {
  const left = shots.filter(s => s.body === "Left foot").length, right = shots.filter(s => s.body === "Right foot").length;
  if (left + right < 8) return undefined;
  return left >= (left + right) * .7 ? "Left foot" : right >= (left + right) * .7 ? "Right foot" : "Both feet";
}

export type CourtShot = { id: number; game: string; /** Feet from the left sideline and from the hoop. */ x: number; y: number; made: boolean; three: boolean; zone: CourtZone };
export const courtZones = ["At the rim", "Paint", "Mid-range", "Corner 3", "Above the arc"] as const;
export type CourtZone = (typeof courtZones)[number];
export function courtShots(map: PlayerMap): CourtShot[] {
  return (map.shots ?? []).map(([game, x, y, made, points], id) => {
    const across = Number(x) - 25, up = Number(y), far = Math.hypot(across, up), three = points === 3;
    const zone = three ? (up <= 9 && Math.abs(across) >= 21 ? "Corner 3" : "Above the arc") : far <= 4.5 ? "At the rim" : Math.abs(across) <= 8 && up <= 14 ? "Paint" : "Mid-range";
    return { id, game: gameId(map.games[Number(game)]), x: Number(x), y: up, made: made === 1, three, zone };
  });
}
export const courtFilters = (shots: CourtShot[]) => filtersOf(shots, [["Made", s => s.made], ["Missed", s => !s.made], ["2 points", s => !s.three], ["3 points", s => s.three]]);

/** Minutes and spot by match, for the match list. */
export const gameNotes = (map?: PlayerMap): Record<string, { minutes: number | null; spot: string | null }> =>
  Object.fromEntries((map?.games ?? []).flatMap(game => typeof game === "string" ? [] : [[game[0], { minutes: game[1], spot: game[2] }]]));

/** Each spot of a team sheet on a pitch played upwards, in percent. */
export const spotPlaces: Record<string, { name: string; left: number; top: number }> = {
  GK: { name: "Goalkeeper", left: 50, top: 92 }, CB: { name: "Centre-back", left: 50, top: 77 }, LB: { name: "Left-back", left: 14, top: 71 }, RB: { name: "Right-back", left: 86, top: 71 },
  DM: { name: "Defensive midfielder", left: 50, top: 61 }, CM: { name: "Central midfielder", left: 50, top: 48 }, LM: { name: "Left midfielder", left: 14, top: 45 }, RM: { name: "Right midfielder", left: 86, top: 45 },
  AM: { name: "Attacking midfielder", left: 50, top: 31 }, LW: { name: "Left winger", left: 16, top: 23 }, RW: { name: "Right winger", left: 84, top: 23 }, ST: { name: "Striker", left: 50, top: 12 },
};
/** The usual spot and any other started in often enough to matter. */
export function mainSpots(map?: PlayerMap): { spot: string; starts: number; share: number }[] {
  const spots = map?.spots ?? [], all = spots.reduce((n, [, starts]) => n + starts, 0);
  return spots.filter(([spot, starts], i) => spotPlaces[spot] && (i === 0 || (starts >= 2 && starts / all >= .08))).slice(0, 4).map(([spot, starts]) => ({ spot, starts, share: starts / all }));
}

export type ClubSpell = { name: string; years: string; loan?: boolean; apps?: number; goals?: number; badge: SportTeam };
export type TrophyShelf = { team?: string; badge?: SportTeam; won: { name: string; seasons: string[] }[] };
/** A whole career at a glance. Club figures are league matches. */
export type PlayerRecord = { clubs: ClubSpell[]; national: ClubSpell[]; trophies: TrophyShelf[]; seasons: SeasonRow[] };
export type SeasonRow = { season: string; team: string; badge: SportTeam; stats: Record<string, string> };

/** Newest first, as given, but a season split between clubs starts at the one the player came from. */
export function inOrder<T extends { season: string; team: string }>(rows: T[]): T[] {
  const years = [...new Set(rows.map(r => r.season))].map(season => rows.filter(r => r.season === season)).reverse();
  let last = "";
  return years.flatMap((own, i) => {
    const next = years[i + 1]?.map(r => r.team) ?? [];
    const place = (r: T) => r.team === last ? 0 : next.includes(r.team) ? 2 : 1;
    const sorted = own.length > 1 ? [...own].sort((a, b) => place(a) - place(b)) : own;
    last = sorted.at(-1)!.team;
    return sorted;
  }).reverse();
}
/** The stats a career is told in, best known first. */
export function arcStats(sport: string, group?: string): string[] {
  return sport === "basketball" ? ["Points", "Rebounds", "Assists"] : group === "Goalkeeper" ? ["Clean sheets", "Starts"] : group === "Defender" ? ["Starts", "Goals", "Assists"] : ["Goals", "Assists", "Starts"];
}
/** Season by season, oldest first, one line a stat. */
export function careerArc(seasons: SeasonRow[], stats: string[]): { stat: string; points: { season: string; badge: SportTeam; value: number }[] }[] {
  const rows = [...seasons].reverse();
  if (new Set(rows.map(r => r.season)).size < 3) return [];
  return stats.map(stat => ({ stat, points: rows.map(r => ({ season: r.season, badge: r.badge, value: Number(r.stats[stat] ?? 0) || 0 })) })).filter(line => line.points.some(p => p.value));
}
/** "2004–2021" stays, "2023–" is still going, one year stands alone. */
export const spellYears = (years: string) => years.endsWith("–") ? years + "now" : years;
