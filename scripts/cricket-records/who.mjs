// Decides which cricketers get a profile: node scripts/cricket-records/who.mjs <cacheDir>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { enough, fullMembers, scopes } from "./scopes.mjs";
import { loadMatches, matchesOf, totals } from "./store.mjs";
const cache = process.argv[2];
const matches = loadMatches(cache);
const known = new Set(JSON.parse(readFileSync("src/mocks/players/espn.json", "utf8")).filter(p => p.sport === "cricket").map(p => p.id));
const why = new Map();
const take = (id, reason) => { if (!known.has(id) && !why.has(id)) why.set(id, reason); };
for (const [id] of totals(matches, (m, p) => m.tt === "international" && ["Test", "ODI", "T20"].includes(m.type) && m.d >= "2025-01-01" && fullMembers.has(m.teams[p.t]))) take(id, "international");
for (const id of Object.values(JSON.parse(readFileSync(join(cache, "ranked.json"), "utf8")))) take(id, "ranked");
const report = [];
for (const [key, scope] of Object.entries(scopes)) {
  const { season, list } = matchesOf(scope, matches);
  const all = [...totals(list, (m, p) => !scope.year || fullMembers.has(m.teams[p.t]))];
  const [faced, bowled] = enough[scope.form];
  const best = (n, value, ok = () => true) => all.filter(([, t]) => ok(t)).sort((a, b) => value(b[1]) - value(a[1])).slice(0, n).forEach(([id]) => take(id, key));
  best(10, t => t.r); best(10, t => t.w);
  best(5, t => t.r / t.bf, t => t.bf >= faced); best(5, t => -t.con / t.balls, t => t.balls >= bowled); best(5, t => t.f6); best(5, t => t.c);
  best(5, t => t.r / Math.max(1, t.i - t.no), t => t.bf >= faced); best(5, t => -t.con / Math.max(1, t.w), t => t.balls >= bowled);
  report.push([key, season, list.length + " matches", all.length + " players", list[0]?.d, list.at(-1)?.d].join(" "));
}
console.log(report.join("\n"));
const by = {}; for (const r of why.values()) by[r] = (by[r] ?? 0) + 1;
console.log(why.size, "new", by, "without a Cricinfo ID", [...why.keys()].filter(id => id.startsWith("r")).length);
writeFileSync(join(cache, "who.json"), JSON.stringify([...known, ...why.keys()].filter(id => !id.startsWith("r"))));
