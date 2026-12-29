// Folds the cached matches, careers, biographies and rankings into src/mocks/players/cricket.json.
// node scripts/cricket-records/build.mjs <cacheDir>
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadCareers } from "./careers.mjs";
import { enough, fullMembers, iccEvents, scopes, wholeLeagues } from "./scopes.mjs";
import { loadMatches, matchesOf, named, totals } from "./store.mjs";
const cache = process.argv[2], json = f => JSON.parse(readFileSync(f, "utf8"));
const matches = loadMatches(cache), who = new Set(json(join(cache, "who.json"))), careers = loadCareers(cache), titles = json(join(cache, "titles.json"));
const existing = new Map(json("src/mocks/players/espn.json").filter(p => p.sport === "cricket").map(p => [p.id, p]));
const bios = new Map(readdirSync(join(cache, "bios")).map(f => json(join(cache, "bios", f))).map(b => [b.id, b]));
const countryCode = { India: "IND", Australia: "AUS", England: "ENG", Pakistan: "PAK", "South Africa": "SA", "New Zealand": "NZ", "Sri Lanka": "SL", Bangladesh: "BAN", "West Indies": "WI", Afghanistan: "AFG", Ireland: "IRE", Zimbabwe: "ZIM", Netherlands: "NED", Scotland: "SCO", Namibia: "NAM", Nepal: "NEP", Oman: "OMA", Canada: "CAN", Italy: "ITA", "United States of America": "USA", "United Arab Emirates": "UAE", "Papua New Guinea": "PNG", "Hong Kong": "HK", Uganda: "UGA" };
const codeOf = team => countryCode[team] ?? (/ /.test(team.trim()) ? (team.match(/\b[A-Z]/g) ?? []).join("").slice(0, 4) : team.slice(0, 3).toUpperCase());
const plainName = title => title?.replace(/\s*\([^)]*\)$/, "");

/* Rankings: the ICC's own top tens, as listed on Wikipedia with their date. */
const page = readFileSync(join(cache, "rankings.txt"), "utf8"), nameToId = new Map();
const key = s => s.toLowerCase().normalize("NFKD").replace(/[^a-z]/g, "");
for (const id of [...who].reverse()) for (const n of [bios.get(id)?.name, existing.get(id)?.name, plainName(titles[id])]) if (n) nameToId.set(key(n), id);
const articleToId = new Map(Object.entries(titles).filter(([, t]) => t).map(([id, t]) => [t, id]));
const rankings = {}, unknown = [], ranked = json(join(cache, "ranked.json"));
for (const [format, heading] of [["test", "Test"], ["odi", "ODI"], ["t20i", "T20I"]]) for (const [kind, word] of [["batting", "batsmen"], ["bowling", "bowlers"], ["allround", "all-rounders"]]) {
  let level;
  const from = page.search(new RegExp(`Top 10 ${heading} ${word}\\s*=`)), part = page.slice(from, page.indexOf("|}", from));
  const rows = [...part.matchAll(/\{\{cricon\|[^}]*\}\}\s*\[\[([^\]|]*)(?:\|([^\]]*))?\]\][ \t]*(?:\|\|\s*(?:rowspan=\d+\s*\|)?\s*(\d+))?/g)].map(([, article, label, rating]) => {
    // Players level on points share one cell, so a missing rating is the one above.
    level = rating ?? level;
    const id = ranked[article] ?? articleToId.get(article) ?? nameToId.get(key(label ?? article)) ?? nameToId.get(key(plainName(article)));
    if (!id) unknown.push(article);
    return [id ?? (label ?? plainName(article)), Number(level)];
  });
  if (rows.length < 10) console.log("ranking", format, kind, rows.length, "rows");
  (rankings[format] ??= {})[kind] = rows;
  rankings.date ??= part.match(/(\d+ \w+ 20\d\d)''/)?.[1];
}

/* Each competition: everyone who played in it. */
const seasons = {}, inScope = {};
const label = (id, t) => existing.get(id)?.name ?? (plainName(titles[id]) || bios.get(id)?.name) ?? t.name;
for (const [k, scope] of Object.entries(scopes)) {
  const { season, list } = matchesOf(scope, matches);
  inScope[k] = list;
  const [faced, bowled] = enough[scope.form];
  const rows = [...totals(list, (m, p) => !scope.year || fullMembers.has(m.teams[p.t]))].filter(([, t]) => t.i || t.balls || who.has(t.id)).map(([id, t]) => ({ id, ...(who.has(id) ? {} : { name: label(id, t) }), team: t.team, code: codeOf(t.team), thin: (t.bf < faced ? 1 : 0) + (t.balls < bowled ? 2 : 0), stats: named(t) }));
  seasons[k] = { season: season.replace("/", "–"), to: list.at(-1).d, enough: [faced, bowled], rows };
}

/* Career by format: the official total when it covers more matches than ours, brought up to date with matches since. */
const type = { test: "Test", odi: "ODI", t20i: "T20" }, played = {}, people = {}, careerOut = {};
for (const [f, t] of Object.entries(type)) played[f] = matches.filter(m => m.tt === "international" && m.type === t);
const ownTotals = Object.fromEntries(Object.entries(played).map(([f, l]) => [f, totals(l)]));
const text = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && !Number.isNaN(v)).map(([k, v]) => [k, String(v)]));
const better = (a, b) => { const v = x => x === undefined ? -1 : parseInt(x) + (/\*/.test(x) ? .5 : 0); return v(a) >= v(b) ? a : b; };
const figures = s => { const [w, r] = s.split("/").map(Number); return w * 1000 - r; };
function careerOf(id, f) {
  const own = ownTotals[f]?.get(id), box = careers.get(id), o = box?.formats[f];
  if (!o) return own && named(own);
  const later = type[f] && box.asOf ? totals(played[f].filter(m => m.d > box.asOf && m.P[id])).get(id) : undefined;
  const count = o.matches + (later?.m ?? 0);
  if (own && own.m >= count) return named(own);
  const outs = o.runs && Number(o.batAvg) ? Math.round(o.runs / Number(o.batAvg)) : 0, conceded = o.wickets && Number(o.bowlAvg) ? Math.round(o.wickets * Number(o.bowlAvg)) : 0;
  const runs = (o.runs ?? 0) + (later?.r ?? 0), allOuts = outs + (later ? later.i - later.no : 0), wickets = (o.wickets ?? 0) + (later?.w ?? 0), given = conceded + (later?.con ?? 0), balls = (o.balls ?? 0) + (later?.balls ?? 0);
  const most = own && own.m / count >= .9, hundreds = (o.hundreds ?? 0) + (later?.h ?? 0);
  const best = [o.best, later?.balls && later.w ? `${later.bw}/${later.bc}` : undefined].filter(v => v && /^\d+\/\d+$/.test(v)).sort((a, b) => figures(b) - figures(a))[0];
  return text({ Matches: count, Runs: runs, "Batting average": allOuts ? (runs / allOuts).toFixed(1) : undefined, "Strike rate": most && own.bf ? (100 * own.r / own.bf).toFixed(1) : undefined, "Highest score": better(o.high, later?.i ? later.hs + (later.hsNo ? "*" : "") : undefined),
    "50+ scores": o.fifties === undefined ? undefined : hundreds + o.fifties + (later ? later.f - later.h : 0), Hundreds: o.hundreds === undefined ? undefined : hundreds,
    ...(balls ? { Wickets: wickets, "Bowling average": wickets && given ? (given / wickets).toFixed(1) : undefined, Economy: wickets && given ? (6 * given / balls).toFixed(2) : undefined, "Best bowling": best, "Balls bowled": balls, "Five-wicket hauls": o.five === undefined ? undefined : o.five + (later?.five ?? 0) } : {}),
    Catches: o.catches === undefined ? undefined : o.catches + (later?.c ?? 0), Stumpings: o.stumpings ? o.stumpings + (later?.st ?? 0) : undefined });
}
function logRow(m, id) {
  const p = m.P[id], other = m.teams[1 - p.t], mine = m.teams[p.t], n = Math.max(p.b?.length ?? 0, p.w?.length ?? 0);
  const line = i => ({ ...(p.b?.[i] ? { Runs: p.b[i][0], Balls: p.b[i][1], ...(p.b[i][4] ? {} : { "Not out": 1 }) } : {}), ...(p.w?.[i]?.[0] ? { Wickets: p.w[i][2], Conceded: p.w[i][1] } : {}) });
  const result = m.out?.winner ? (m.out.winner === mine ? "W" : "L") : m.out?.result === "draw" ? "D" : undefined;
  return { id: m.id, date: m.d, title: `${codeOf(mine)} vs ${codeOf(other)}`, opponent: other, ...(result ? { result } : {}), innings: Array.from({ length: n }, (_, i) => line(i)).filter(l => Object.keys(l).length) };
}
const byPlayer = new Map();
for (const m of matches) for (const id of Object.keys(m.P)) if (who.has(id) && m.P[id].t !== undefined) (byPlayer.get(id) ?? byPlayer.set(id, []).get(id)).push(m);
const isIn = Object.fromEntries(Object.entries(inScope).map(([k, l]) => [k, new Set(l)]));
for (const id of who) {
  const mine = byPlayer.get(id) ?? [], out = { formats: {}, icc: [], leagues: [], logs: {} };
  for (const f of ["test", "odi", "t20i", "fc", "la", "t20"]) { const s = careerOf(id, f); if (s) out.formats[f] = s; }
  for (const [k, name, events] of iccEvents) for (const [season, list] of [...Map.groupBy(mine.filter(m => m.tt === "international" && events.includes(m.ev)), m => m.season)].reverse()) {
    const t = totals(list).get(id);
    out.icc.push({ key: k, name, season: { "2023/24": "2023", "2014/15": "2015", "2010/11": "2011", "2006/07": "2007", "2002/03": "2003", "2024/25": "2025", "2025/26": "2026", "2022/23": "2022", "2021/22": "2021", "2015/16": "2016", "2013/14": "2014", "2012/13": "2012", "2007/08": "2007", "2009/10": "2009" }[season] ?? season, stats: named(t) });
  }
  for (const [k, name, events] of wholeLeagues) {
    const list = mine.filter(m => events.includes(m.ev));
    if (list.length) out.leagues.push({ key: k, name, years: [list[0].d.slice(0, 4), list.at(-1).d.slice(0, 4)].filter((y, i, a) => a.indexOf(y) === i).join("–"), stats: named(totals(list).get(id)) });
  }
  out.leagues.sort((a, b) => b.stats.Matches - a.stats.Matches);
  for (const k of [...Object.keys(type), ...Object.keys(scopes).filter(k => scopes[k].event)]) {
    const list = type[k] ? mine.filter(m => m.tt === "international" && m.type === type[k]) : mine.filter(m => isIn[k].has(m));
    const rows = list.slice(-12).reverse().map(m => logRow(m, id)).filter(r => r.innings.length);
    if (rows.length) out.logs[k] = rows;
  }
  careerOut[id] = out;
  const last = mine.filter(m => m.tt === "international").at(-1), country = last && last.teams[last.P[id].t], b = bios.get(id), was = existing.get(id);
  const national = country && fullMembers.has(country) || !was ? country : undefined;
  const nation = national && { league: "intl", team: national, code: codeOf(national), ...(b?.team?.name === national ? { id: b.team.id } : {}) };
  if (was) {
    const name = was.teams[0].league === "intl" ? plainName(titles[id]) : undefined;
    people[id] = { ...(name && name !== was.name ? { name } : {}), ...(nation && !was.teams.some(t => t.team === national) ? { teams: [...was.teams, nation] } : {}) };
    if (!Object.keys(people[id]).length) delete people[id];
    continue;
  }
  const club = mine.filter(m => m.tt === "club" && Object.keys(scopes).some(k => isIn[k].has(m))).at(-1);
  const clubTeam = club && { league: Object.keys(scopes).find(k => isIn[k].has(club)), team: club.teams[club.P[id].t], code: codeOf(club.teams[club.P[id].t]) };
  const [d, m, y] = (b?.born ?? "").split("/"), t = totals(mine).get(id);
  const role = b?.role && !/unknown/i.test(b.role) ? b.role : t.st ? "Wicketkeeper batter" : t.balls > 6 * t.bf ? "Bowler" : t.bf > 3 * t.balls ? "Batter" : t.balls > 2.2 * t.bf ? "Bowler" : "Allrounder";
  const homeland = national ?? (b?.team?.national !== false && countryCode[b?.team?.name] ? b.team.name : undefined);
  people[id] = { name: plainName(titles[id]) ?? b?.name ?? t.name, role, ...(homeland ? { country: homeland } : {}), teams: (last && last.d < "2025" && clubTeam ? [clubTeam, nation] : [nation, clubTeam]).filter(Boolean),
    kit: [b?.team?.color, b?.team?.alt].map(c => c?.replace("#", "") || undefined), bio: { ...(y ? { Born: `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}` } : {}), ...(b?.bat ? { Batting: b.bat } : {}), ...(b?.bowl ? { Bowling: b.bowl } : {}) }, active: last ? last.d : undefined };
}
const colours = {};
for (const b of bios.values()) if (countryCode[b.team?.name] && b.team.color) colours[b.team.name] ??= [b.team.color, b.team.alt].map(c => c?.replace("#", "") || undefined);
for (const p of Object.values(people)) if (p.role) p.kit = colours[p.country] ?? p.kit;
const row = o => Object.entries(o).map(([k, v]) => JSON.stringify(k) + ":" + JSON.stringify(v)).join(",\n");
writeFileSync("src/mocks/players/cricket.json", `{"captured":"2026-12-28","rankings":${JSON.stringify(rankings)},\n"scopes":{\n${row(seasons)}\n},\n"people":{\n${row(people)}\n},\n"careers":{\n${row(careerOut)}\n}}\n`);
console.log("profiles", who.size, "new", Object.values(people).filter(p => p.role).length, "without a biography", [...who].filter(id => !existing.has(id) && !bios.has(id)).length, "without a team", Object.values(people).filter(p => p.role && !p.teams.length).map(p => p.name).join(), "unknown in rankings", unknown.join());
console.log(Object.entries(seasons).map(([k, s]) => k + " " + s.season + " " + s.rows.length).join(", "));
const show = (id, f) => console.log(careers.get(id) ? "" : "(no infobox)", id, f, JSON.stringify(careerOut[id].formats[f]));
show("253802", "odi"); show("793463", "t20i"); show("625383", "test"); show("303669", "test");
console.log(careerOut["253802"].icc.map(e => `${e.name} ${e.season} ${e.stats.Matches}m ${e.stats.Runs ?? "-"}r`).join("; "));
console.log(careerOut["253802"].leagues.map(e => `${e.name} ${e.years} ${e.stats.Matches}m ${e.stats.Runs}r`).join("; "));
