import type { Sport } from "@/domain/sports";
import { ratePer90 } from "./standing";
import { headlineStats, leadingSide, roleGroup, statGroups, takesPart, thousands } from "./stats";

type Side = { role?: string; stats: Record<string, string> };
export type DuelRow = {
  stat: string; left: string; right: string;
  /** -1 the left player leads, 1 the right one, 0 level or not comparable. */
  lead: -1 | 0 | 1;
  /** Bar lengths from 0 to 100. A percentage is out of 100, anything else is out of the larger figure. Missing for figures like 3/21. */
  reach?: [number, number];
};

function duelRow(sport: Sport, stat: string, a: Side, b: Side, per90: boolean): DuelRow | undefined {
  const figure = (side: Side) => {
    const rate = per90 && side.stats[stat] !== undefined ? ratePer90(stat, side.stats) : undefined;
    return rate === undefined ? side.stats[stat] : rate.toFixed(2);
  };
  // A percentage is the same either way; a plain count such as starts has no per-90 form.
  if (per90 && !stat.includes("%") && [a, b].every(side => ratePer90(stat, side.stats) === undefined)) return undefined;
  const [left, right] = [figure(a), figure(b)];
  // "105*" is a not out score.
  const [one, two] = [left, right].map(v => v?.replace(/\*$/, ""));
  const drawn = [one, two].every(v => v === undefined || !Number.isNaN(Number(v)));
  const [x, y] = [one, two].map(v => Math.max(0, Number(v) || 0));
  const full = stat.includes("%") ? 100 : Math.max(x, y);
  const reach = (v: number) => v && full ? Math.max(2, Math.min(100, 100 * v / full)) : 0;
  return { stat, left: thousands(left ?? "–"), right: thousands(right ?? "–"), lead: sport === "cricket" && stat === "Conceded" ? 0 : leadingSide(stat, one, two), ...(drawn ? { reach: [reach(x), reach(y)] as [number, number] } : {}) };
}
const rowsFor = (sport: Sport, keys: string[], a: Side, b: Side, per90: boolean) => keys.flatMap(key => duelRow(sport, key, a, b, per90) ?? []);

/** Every season figure of two players side by side. A group stays when either of them took part in it. `shown` leaves out figures the page has already given. */
export function duelGroups(sport: Sport, a: Side, b: Side, per90 = false, shown: string[] = []): { title: string; rows: DuelRow[] }[] {
  const either = Object.fromEntries([...new Set([...Object.keys(a.stats), ...Object.keys(b.stats)])].map(key => [key, Number(a.stats[key]) ? a.stats[key] : b.stats[key] ?? a.stats[key]]));
  // Two batters are only compared on bowling when both have really bowled: an economy rate from a few overs is not a win.
  const partTime = () => [a, b].some(side => !(Number(side.stats.Wickets) >= 10)) && ![a, b].some(side => /Bowler|All-rounder/.test(roleGroup(sport, side.role) ?? ""));
  return statGroups(sport, either).map(({ title, stats }) => {
    const [left, right] = [a, b].map(side => takesPart(sport, title, side.stats) ? side : { ...side, stats: { Minutes: side.stats.Minutes } });
    // Older cricket careers come without some figures. That is a gap in the records, not a win for the other side.
    const gap = (key: string) => sport === "cricket" && [a, b].every(side => takesPart(sport, title, side.stats)) && (a.stats[key] === undefined) !== (b.stats[key] === undefined);
    return { title, rows: rowsFor(sport, stats.map(([key]) => key).filter(key => !shown.includes(key) && !gap(key)), left, right, per90) };
  }).filter(group => group.rows.length && !(sport === "cricket" && group.title === "Bowling" && partTime()));
}

/** The few figures that sum the pair up. Players in different roles each bring their own three first. */
export function duelHeadline(sport: Sport, a: Side, b: Side, per90 = false): DuelRow[] {
  const [one, two] = [a, b].map(side => headlineStats(sport, side.role, side.stats).map(([key]) => key));
  const same = roleGroup(sport, a.role) === roleGroup(sport, b.role);
  const keys = same ? [...one, ...two] : [...one.slice(0, 3), ...two.slice(0, 3), ...one, ...two];
  const known = [...new Set(keys)].filter(key => sport !== "cricket" || !same || (a.stats[key] === undefined) === (b.stats[key] === undefined));
  return rowsFor(sport, known.slice(0, 6), a, b, per90);
}
/** How many figures each side leads. */
export function duelScore(rows: DuelRow[]): [number, number] {
  return [rows.filter(row => row.lead === -1).length, rows.filter(row => row.lead === 1).length];
}
