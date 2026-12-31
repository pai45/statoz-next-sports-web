// Corrects league seasons played in stages (MLS and its play-offs, the Argentine and Mexican halves, promotion play-offs).
// ESPN's career table keeps only the last stage of those. Run after build-player-data.mjs, with the same cache folder:
// node scripts/player-seasons.mjs <cacheDir>. It rewrites src/mocks/players/career.json.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const cache = process.argv[2];
if (!cache) throw Error("Usage: player-seasons.mjs <cacheDir>");
const file = "src/mocks/players/career.json", kept = join(cache, "stages.json");
const careers = JSON.parse(readFileSync(file, "utf8")), answers = existsSync(kept) ? JSON.parse(readFileSync(kept, "utf8")) : {};
const base = "https://sports.core.api.espn.com/v2/sports/soccer/leagues/";
async function json(url) {
  for (let attempt = 0; ; attempt += 1) {
    const answer = await fetch(url, { signal: AbortSignal.timeout(30000) }).catch(error => ({ status: error.message }));
    if (answer.ok) return answer.json();
    if (answer.status === 404) return null;
    if (attempt >= 4) throw Error(`${answer.status} ${url}`);
    await new Promise(done => setTimeout(done, 700 * 2 ** attempt));
  }
}
async function each(list, atOnce, work) {
  const waiting = [...list];
  await Promise.all(Array.from({ length: atOnce }, async () => { while (waiting.length) await work(waiting.shift()); }));
}
const names = { starts: "Starts", totalGoals: "Goals", goalAssists: "Assists", totalShots: "Shots", cleanSheet: "Clean sheets", saves: "Saves", goalsConceded: "Conceded", secondAssists: "Second assists" };

// Every league season in the career tables, with the player's clubs in it.
const seasons = new Map();
for (const name of readdirSync(cache).filter(name => /^(career|club)-football-/.test(name))) {
  const answer = JSON.parse(readFileSync(join(cache, name), "utf8")), id = name.match(/football-(\d+)/)[1];
  for (const s of (Array.isArray(answer) ? answer[0]?.seasons : undefined) ?? []) if (/^[a-z]{3}\.\d$/.test(s.league ?? "")) {
    const key = [id, s.league, s.year].join("/"), label = s.season.match(/^\d{4}(-\d{2})?/)?.[0].replace("-", "–") ?? String(s.year);
    (seasons.get(key) ?? seasons.set(key, { id, league: s.league, year: s.year, label, clubs: new Set() }).get(key)).clubs.add(s.team);
  }
}
const stages = answers.stages ??= {}, stats = answers.stats ??= {};
await each([...new Set([...seasons.values()].map(s => `${s.league}/seasons/${s.year}`))].filter(key => !stages[key]), 12, async key => {
  stages[key] = ((await json(`${base}${key}/types`))?.items ?? []).map(item => item.$ref.match(/types\/(\d+)/)[1]);
});
// The figures are a player's, not a club's, so a season at two clubs of one league is left alone.
const staged = [...seasons.values()].filter(s => s.clubs.size === 1 && stages[`${s.league}/seasons/${s.year}`].length > 1);
console.log(staged.length, "seasons in stages");
let asked = 0;
await each(staged.filter(s => !stats[[s.id, s.league, s.year].join("/")]), 14, async s => {
  const key = `${s.league}/seasons/${s.year}`, types = stages[key], total = {};
  const read = async type => Object.fromEntries(((await json(`${base}${key}/types/${type}/athletes/${s.id}/statistics`))?.splits?.categories ?? []).flatMap(c => c.stats).filter(x => names[x.name]).map(x => [names[x.name], x.value]));
  const whole = types.includes("0") ? await read("0") : {};
  for (const part of Object.keys(whole).length ? [whole] : await Promise.all(types.filter(type => type !== "0").map(read))) for (const [name, value] of Object.entries(part)) total[name] = (total[name] ?? 0) + value;
  stats[[s.id, s.league, s.year].join("/")] = total;
  if (++asked % 300 === 0) { writeFileSync(kept, JSON.stringify(answers)); console.log(asked); }
});
writeFileSync(kept, JSON.stringify(answers));

let changed = 0;
for (const s of staged) {
  const total = stats[[s.id, s.league, s.year].join("/")], [club] = s.clubs;
  const row = careers["football/" + s.id]?.seasons?.find(row => row.season === s.label && row.team === club);
  // Fewer starts than the table already has means ESPN has no stage totals for that year.
  if (!row || !total?.Starts || total.Starts < Number(row.stats.Starts)) continue;
  // MLS also credits the pass before the assist, which nobody else counts.
  const figures = { ...total, ...(total.Assists ? { Assists: total.Assists - (total["Second assists"] ?? 0) } : {}) };
  for (const name of Object.keys(row.stats)) if (figures[name] !== undefined && String(figures[name]) !== row.stats[name]) { row.stats[name] = String(figures[name]); changed += 1; }
}
writeFileSync(file, "{\n" + Object.keys(careers).map(k => JSON.stringify(k) + ":" + JSON.stringify(careers[k])).join(",\n") + "\n}\n");
console.log(changed, "figures corrected");
