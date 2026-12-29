// Reads the cached matches: Cricsheet's lines plus the ESPN scorecards that fill its gaps.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export function peopleById(cache) {
  const [head, ...rows] = readFileSync(join(cache, "people.csv"), "utf8").trim().split(/\r?\n/).map(l => l.split(","));
  const keys = ["key_cricinfo", "key_cricinfo_2", "key_cricinfo_3"].map(k => head.indexOf(k));
  return new Map(rows.map(r => [r[0], keys.map(k => r[k]).filter(Boolean)]));
}
const number = v => Number(v) || 0;
/** One ESPN scorecard in the same shape as a Cricsheet line. */
function fromScorecard(s) {
  const type = { "One-Day Internationals": "ODI", "Twenty20 Internationals": "T20", "Test Matches": "Test", Tests: "Test" }[s.cls] ?? s.cls;
  if (/abandoned/i.test(s.status) || !s.rosters.some(r => r.players.some(p => p.inn.some(i => number(i.batted) || number(i.bowled))))) return undefined;
  const teams = s.teams.map(t => t.name.replace("U.A.E.", "United Arab Emirates")), P = {};
  s.rosters.forEach((r, t) => r.players.forEach(p => {
    const row = P[p.id] = { t: Math.max(0, teams.indexOf(r.team)), n: p.name, full: true };
    if (teams.indexOf(r.team) < 0) row.t = t;
    for (const i of p.inn) {
      if (number(i.batted)) (row.b ??= []).push([number(i.runs), number(i.ballsFaced), number(i.fours), number(i.sixes), number(i.outs)]);
      if (number(i.bowled)) (row.w ??= []).push([number(i.balls), number(i.conceded), number(i.wickets), number(i.maidens), number(i.dots)]);
      if (number(i.caught)) row.c = (row.c ?? 0) + number(i.caught);
      if (number(i.stumped)) row.s = (row.s ?? 0) + number(i.stumped);
    }
  }));
  const won = s.teams.findIndex(t => t.win === true || t.win === "true");
  return { id: String(s.id), type, tt: "international", d: s.date.slice(0, 10), teams, out: won >= 0 ? { winner: teams[won] } : { result: /tie/i.test(s.status) ? "tie" : type === "Test" ? "draw" : "no result" }, P, espn: true };
}
/** Which tournament an ESPN match belongs to, read from its place in the ID sequence. */
const editions = [
  [1384392, 1384439, "ICC Cricket World Cup", "2023/24"], [1144483, 1144530, "World Cup", "2019"], [656399, 656495, "ICC Cricket World Cup", "2014/15"],
  [1512719, 1512773, "ICC Men's T20 World Cup", "2025/26"], [1415701, 1415755, "ICC Men's T20 World Cup", "2024"], [1298135, 1298179, "ICC Men's T20 World Cup", "2022/23"], [1273712, 1273756, "ICC Men's T20 World Cup", "2021/22"],
  [951305, 951373, "World T20", "2015/16"], [682897, 682965, "World T20", "2013/14"], [533272, 533298, "ICC World Twenty20", "2012/13"], [412677, 412703, "ICC World Twenty20", "2010"], [1466414, 1466428, "ICC Champions Trophy", "2024/25"],
  [1546659, 1546799, "Syed Mushtaq Ali Trophy", "2026/27"], [1534179, 1534217, "Caribbean Premier League", "2026"], [1527552, 1527595, "Pakistan Super League", "2026"],
];
export function loadMatches(cache) {
  const ids = peopleById(cache), matches = [], seen = new Set();
  for (const f of readdirSync(cache).filter(f => /^lines-\d\.ndjson$/.test(f))) for (const line of readFileSync(join(cache, f), "utf8").trim().split("\n")) {
    const m = JSON.parse(line);
    // Players are filed by their Cricinfo ID, the one ESPN and the app use.
    m.P = Object.fromEntries(Object.entries(m.P).map(([reg, p]) => [ids.get(reg)?.[0] ?? "r" + reg, p]));
    seen.add(m.id);
    matches.push(m);
  }
  const folder = join(cache, "espn");
  if (existsSync(folder)) for (const f of readdirSync(folder)) {
    const m = fromScorecard(JSON.parse(readFileSync(join(folder, f), "utf8")));
    if (!m || seen.has(m.id)) continue;
    const edition = editions.find(([a, b]) => +m.id >= a && +m.id <= b);
    if (edition) [, , m.ev, m.season] = edition;
    if (m.type === "Twenty20 matches") Object.assign(m, { type: "T20", tt: "club" });
    matches.push(m);
  }
  return matches.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : Number(a.id) - Number(b.id));
}

const blank = () => ({ m: 0, i: 0, no: 0, r: 0, bf: 0, f4: 0, f6: 0, h: 0, f: 0, hs: -1, hsNo: false, inn: 0, balls: 0, con: 0, w: 0, md: 0, dot: 0, bw: -1, bc: 0, five: 0, c: 0, st: 0 });
export function addUp(total, p) {
  total.m++;
  total.c += p.c ?? 0; total.st += p.s ?? 0;
  for (const [r, bf, f4, f6, out] of p.b ?? []) {
    total.i++; total.r += r; total.bf += bf; total.f4 += f4; total.f6 += f6; if (!out) total.no++;
    if (r >= 100) total.h++; if (r >= 50) total.f++;
    if (r > total.hs || (r === total.hs && !out)) { total.hs = r; total.hsNo = !out; }
  }
  for (const [balls, con, w, md, dot] of p.w ?? []) {
    if (!balls && !con) continue;
    total.inn++; total.balls += balls; total.con += con; total.w += w; total.md += md; total.dot += dot;
    if (w >= 5) total.five++;
    if (w > total.bw || (w === total.bw && con < total.bc)) { total.bw = w; total.bc = con; }
  }
  return total;
}
export function totals(matches, keep = () => true) {
  const all = new Map();
  for (const m of matches) for (const [id, p] of Object.entries(m.P)) {
    if (p.t === undefined || !keep(m, p)) continue;
    const t = all.get(id) ?? all.set(id, { ...blank(), name: p.n, full: p.full, team: m.teams[p.t] }).get(id);
    if (p.full && !t.full) { t.name = p.n; t.full = true; }
    t.team = m.teams[p.t];
    addUp(t, p);
  }
  return all;
}
/** The totals under the names the app uses. A discipline the player never took part in is left out. */
export function named(t) {
  const out = { Matches: t.m };
  if (t.i) Object.assign(out, { Runs: t.r, "Batting average": t.i > t.no ? (t.r / (t.i - t.no)).toFixed(1) : undefined, "Strike rate": t.bf ? (100 * t.r / t.bf).toFixed(1) : undefined, "Highest score": t.hs + (t.hsNo ? "*" : ""), "Balls faced": t.bf, Fours: t.f4, Sixes: t.f6, "50+ scores": t.f, Hundreds: t.h, "Not outs": t.no, Innings: t.i });
  if (t.balls) Object.assign(out, { Wickets: t.w, "Bowling average": t.w ? (t.con / t.w).toFixed(1) : undefined, Economy: (6 * t.con / t.balls).toFixed(2), "Best bowling": t.w ? `${t.bw}/${t.bc}` : undefined, "Five-wicket hauls": t.five, Overs: Math.floor(t.balls / 6) + (t.balls % 6 ? "." + t.balls % 6 : ""), "Balls bowled": t.balls, "Dot balls": t.dot, "Dot ball %": Math.round(100 * t.dot / t.balls), Maidens: t.md, Conceded: t.con });
  Object.assign(out, { Catches: t.c, ...(t.st ? { Stumpings: t.st } : {}) });
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined).map(([k, v]) => [k, String(v)]));
}

/** The matches of a scope: one calendar year, a named edition, or the latest season that is properly under way. */
export function matchesOf(scope, matches) {
  if (scope.is) return { season: scope.year ?? scope.season, list: matches.filter(m => scope.is(m) && (!scope.year || m.d.startsWith(scope.year))) };
  const seasons = Map.groupBy(matches.filter(m => scope.event.includes(m.ev)), m => m.season);
  const [season, list] = [...seasons].filter(([, l]) => l.length >= 15).at(-1);
  return { season, list };
}
