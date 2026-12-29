import { readFileSync } from "node:fs";
import { join } from "node:path";
import { careerScopes, competitionNames, createStandings, cricketScopes, nationalKits, roleGroup, type Enough, type IccRank, type Player, type PlayerCareer, type PlayerMatch, type PlayerStandings, type PlayerView, type RankingsFile } from "@/domain/players";

type Stats = Record<string, string>;
type Row = { id: string; name?: string; team: string; code: string; thin: number; stats: Stats };
type Scope = { season: string; to: string; enough: Enough; rows: Row[] };
type LogRow = { id: string; date: string; title: string; opponent: string; result?: string; innings: Record<string, number>[] };
type Career = { formats: Record<string, Stats>; icc: { key: string; name: string; season: string; stats: Stats }[]; leagues: { key: string; name: string; years: string; stats: Stats }[]; logs: Record<string, LogRow[]> };
type Rankings = { date: string } & Record<string, Record<string, [string, number][]>>;
type Person = Partial<Pick<Player, "name" | "role" | "country" | "teams" | "kit" | "bio">> & { active?: string };

// Build-only, like espn.json beside it: made by scripts/cricket-records from match data, never sent whole to a page.
const file: { captured: string; rankings: Rankings; scopes: Record<string, Scope>; people: Record<string, Person>; careers: Record<string, Career> } = JSON.parse(readFileSync(join(process.cwd(), "src/mocks/players/cricket.json"), "utf8"));

/** Adds the internationals and domestic leaders the ESPN snapshot lacks, and each IPL player's country. */
export function withCricketers(records: Player[]): Player[] {
  const known = new Set(records.filter(p => p.sport === "cricket").map(p => p.id));
  const added = Object.entries(file.people).filter(([id]) => !known.has(id)).map(([id, p]): Player => ({ sport: "cricket", id, name: p.name!, role: p.role, country: p.country, kit: nationalKits[p.country ?? ""] ?? p.kit?.map(c => c ?? undefined), teams: p.teams!, bio: p.bio ?? {}, stats: {}, matches: [] }));
  return [...records.map(p => {
    if (p.sport !== "cricket") return p;
    const { name, teams } = file.people[p.id] ?? {};
    return { ...p, kit: p.kit?.[0] ? p.kit : nationalKits[p.country ?? ""], ...(name ? { name } : {}), ...(teams ? { teams } : {}) };
  }), ...added];
}

const kinds: Record<string, string> = { batting: "batter", bowling: "bowler", allround: "all-rounder" };
/** Places as the ICC prints them: players level on points share one. */
const placed = (rows: [string, number][]) => rows.map(([id, rating]) => ({ id, rating, place: rows.findIndex(r => r[1] === rating) + 1 }));
const iccRanks = new Map<string, IccRank[]>();
for (const format of careerScopes) for (const [kind, rows] of Object.entries(file.rankings[format])) for (const { id, rating, place } of placed(rows)) iccRanks.set(id, [...(iccRanks.get(id) ?? []), { format: competitionNames[format], kind: kinds[kind], place, rating }]);
export const iccRanksOf = (id: string) => (iccRanks.get(id) ?? []).sort((a, b) => a.place - b.place);
const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const [day, month, year] = file.rankings.date.split(" ");
export const rankings: RankingsFile = { date: `${year}-${String(months.indexOf(month) + 1).padStart(2, "0")}-${day.padStart(2, "0")}`, boards: careerScopes.flatMap(format => Object.entries(file.rankings[format]).map(([kind, rows]) => ({ format, kind: ({ batting: "Batting", bowling: "Bowling", allround: "All-rounders" })[kind]!, rows }))) };

/** Matches the app still shows as live or upcoming, so a log never gives the result away. */
const untold = new Set(["1557460", "1557462"]);
export type ScopePool = { scope: Scope; entries: Map<string, Player>; of: (p: Player) => PlayerStandings | undefined; similar: (p: Player) => Player[] };
// Cricsheet tells the state side apart from a franchise of the same name.
for (const { rows } of Object.values(file.scopes)) for (const row of rows) row.team = row.team.replace(" (India)", "");
const pools = new Map<string, ScopePool>();
/** Everyone who played in a competition, as players of that competition alone, so places compare like with like. */
export function poolOf(key: string, players: Map<string, Player>): ScopePool | undefined {
  const scope = file.scopes[key];
  if (!scope) return undefined;
  let pool = pools.get(key);
  if (!pool) {
    const entries = new Map(scope.rows.map(row => {
      const known = players.get(row.id);
      return [row.id, { sport: "cricket", id: row.id, name: row.name ?? known?.name ?? "", role: known?.role, teams: [{ league: key, team: row.team, code: row.code }], season: `${competitionNames[key]} ${scope.season}`, stats: row.stats, bio: {}, matches: [] } satisfies Player as Player];
    }));
    pools.set(key, pool = { scope, entries, ...createStandings([...entries.values()], scope.enough) });
  }
  return pool;
}
function logFor(p: Player, key: string): PlayerMatch[] {
  const shown = new Set<PlayerMatch>();
  const log = (file.careers[p.id]?.logs[key] ?? []).filter(m => !untold.has(m.id)).map((m): PlayerMatch => {
    // The same match may have a report in the app, under its own address.
    const told = p.matches.find(o => !o.archive && o.league === key && (o.id === m.id || o.date === m.date));
    if (told) shown.add(told);
    return { id: told?.id ?? m.id, league: key, date: m.date, title: m.title, summary: "", opponent: m.opponent, home: true, result: m.result, ...(told ? { box: told.box, partial: told.partial } : { archive: true }), line: m.innings[0], ...(m.innings.length > 1 ? { innings: m.innings } : {}) };
  });
  return [...log, ...p.matches.filter(m => m.league === key && !m.archive && !shown.has(m))].sort((a, b) => b.date.localeCompare(a.date));
}
/** A cricketer's formats and competitions, most recent first to open on, listed in the order fans expect. */
export function cricketViews(p: Player, players: Map<string, Player>, ipl: () => PlayerStandings | undefined): { views: PlayerView[]; opening?: string } {
  const career = file.careers[p.id];
  const views = cricketScopes.filter(key => !["t20wc", "cwc", "ct", "wtc"].includes(key)).flatMap((key): PlayerView[] => {
    const label = competitionNames[key], whole = career?.formats[key] ?? career?.leagues.find(l => l.key === key)?.stats;
    if (key === "ipl") return p.season || whole ? [{ key, label, season: p.season, stats: p.stats, career: whole, ranks: p.ranks ?? [], standings: ipl(), matches: p.matches.filter(m => m.league === "ipl") }] : [];
    const pool = poolOf(key, players), entry = pool?.entries.get(p.id), standings = entry && pool!.of(entry);
    if (!entry && !(careerScopes.includes(key) && whole)) return [];
    const ranks = Object.entries(standings?.total ?? {}).filter(([, s]) => s.place).map(([metric, s]) => ({ metric, place: s.place, league: key }));
    return [{ key, label, season: entry?.season, stats: entry?.stats ?? {}, career: whole, ranks, standings, matches: logFor(p, key) }];
  });
  const latest = (v: PlayerView) => v.matches[0]?.date ?? "";
  return { views, opening: [...views].sort((a, b) => latest(b).localeCompare(latest(a)))[0]?.key };
}
export function cricketCareer(p: Player): PlayerCareer | undefined {
  const own = file.careers[p.id];
  if (!own) return undefined;
  const names: Record<string, string> = { test: "Test", odi: "ODI", t20i: "T20I", fc: "First-class", la: "List A", t20: "T20" };
  return { formats: Object.entries(names).flatMap(([key, name]) => own.formats[key] ? [{ name, stats: own.formats[key] }] : []), icc: own.icc.map(({ name, season, stats }) => ({ name, season, stats })), leagues: own.leagues.map(({ name, years, stats }) => ({ name, years, stats })) };
}
/** The competitions a cricketer has figures in, for a comparison to offer. */
export function formatsOf(p: Player): string[] {
  const own = file.careers[p.id];
  return cricketScopes.filter(key => key === "ipl" ? Boolean(p.season) : scopeIds(key).has(p.id) || (careerScopes.includes(key) && own?.formats[key]));
}
const ids = new Map<string, Set<string>>();
const scopeIds = (key: string) => ids.get(key) ?? ids.set(key, new Set(file.scopes[key]?.rows.map(r => r.id))).get(key)!;
export const careerStats = (id: string, key: string) => file.careers[id]?.formats[key];
/** Runs scored and balls bowled before a career average is worth ranking. */
const settled: Record<string, [number, number]> = { test: [1000, 2000], odi: [1000, 1000], t20i: [500, 500] };
export const careerThin = (key: string, stats: Stats) => (Number(stats.Runs ?? 0) < settled[key][0] ? 1 : 0) + (Number(stats["Balls bowled"] ?? 0) < settled[key][1] ? 2 : 0);
export const cricketRole = (p: Player) => roleGroup("cricket", p.role);
