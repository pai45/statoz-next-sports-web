// Downloads what Cricsheet does not hold. Manual and resumable; nothing calls it on build or page load.
//   node scripts/cricket-records/fetch.mjs bios <cacheDir>        name, role, country and style from ESPN
//   node scripts/cricket-records/fetch.mjs careers <cacheDir>     dated career totals from Wikipedia, matched by Cricinfo ID
//   node scripts/cricket-records/fetch.mjs rankings <cacheDir>    the ICC top tens; run it before who.mjs
//   node scripts/cricket-records/fetch.mjs scorecards <cacheDir> <league>/<event> …
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const [job, cache, ...rest] = process.argv.slice(2);
const agent = { "User-Agent": "StatOzPlayerData/1.0" };
const wait = ms => new Promise(r => setTimeout(r, ms));
async function get(url, options, tries = 6) {
  let last;
  for (let t = 0; t < tries; t++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(20000), ...options });
      if (r.ok) return await r.json();
      last = r.status;
      if (last === 404 && t) break;
    } catch (e) { last = e.message; }
    await wait(700 * (t + 1));
  }
  throw Error(String(last));
}
async function pool(list, size, work) {
  let next = 0, failed = [];
  await Promise.all(Array.from({ length: size }, async () => { while (next < list.length) { const item = list[next++]; try { await work(item); } catch (e) { failed.push(item + " " + e.message); } } }));
  console.log(job, list.length, "asked,", failed.length, "failed", failed.slice(0, 8).join("; "));
}
const who = () => JSON.parse(readFileSync(join(cache, "who.json"), "utf8"));
if (job === "bios") {
  mkdirSync(join(cache, "bios"), { recursive: true });
  await pool(who().filter(id => !existsSync(join(cache, "bios", id + ".json"))), 6, async id => {
    const { athlete: a } = await get("https://site.web.api.espn.com/apis/common/v3/sports/cricket/athletes/" + id);
    writeFileSync(join(cache, "bios", id + ".json"), JSON.stringify({ id, name: a.displayName, full: a.fullName, role: a.position?.name, born: a.displayDOB, bat: a.batStyle?.[0]?.description, bowl: a.bowlStyle?.[0]?.description, gender: a.gender,
      team: a.team && { id: a.team.id, name: a.team.displayName, code: a.team.abbreviation, color: a.team.color, alt: a.team.alternateColor, national: a.team.isNational } }));
  });
}
if (job === "careers") {
  const file = join(cache, "titles.json"), titles = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {}, ids = who().filter(id => !(id in titles));
  for (let i = 0; i < ids.length; i += 250) {
    const part = ids.slice(i, i + 250);
    const q = `SELECT ?id ?title WHERE { VALUES ?id { ${part.map(id => `"${id}"`).join(" ")} } ?p wdt:P2697 ?id . ?a schema:about ?p ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?title . }`;
    const found = await get("https://query.wikidata.org/sparql", { method: "POST", headers: { ...agent, Accept: "application/sparql-results+json", "Content-Type": "application/x-www-form-urlencoded" }, body: "query=" + encodeURIComponent(q) });
    for (const id of part) titles[id] = null;
    for (const b of found.results.bindings) titles[b.id.value] = b.title.value;
  }
  writeFileSync(file, JSON.stringify(titles));
  const saved = join(cache, "infobox.json"), pages = existsSync(saved) ? JSON.parse(readFileSync(saved, "utf8")) : {};
  const wanted = [...new Set(Object.values(titles).filter(Boolean))].filter(t => !pages[t]), batches = [];
  for (let i = 0; i < wanted.length; i += 40) batches.push(wanted.slice(i, i + 40));
  // One request at a time: Wikipedia answers 429 to anything faster.
  await pool(batches, 1, async batch => {
    await wait(1500);
    const j = await get("https://en.wikipedia.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&rvsection=0&redirects=1&format=json&formatversion=2&titles=" + encodeURIComponent(batch.join("|")), { headers: agent });
    const moved = new Map((j.query.redirects ?? []).map(r => [r.to, r.from]));
    for (const p of j.query.pages) if (p.revisions) pages[moved.get(p.title) ?? p.title] = p.revisions[0].slots.main.content;
  });
  writeFileSync(saved, JSON.stringify(pages));
  console.log("articles", wanted.length, "read", Object.keys(pages).length);
}
if (job === "rankings") {
  const j = await get("https://en.wikipedia.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&format=json&formatversion=2&titles=" + encodeURIComponent("ICC Men's Player Rankings"), { headers: agent });
  const page = j.query.pages[0].revisions[0].slots.main.content.split("==Records")[0];
  const articles = [...new Set([...page.matchAll(/\{\{cricon\|[^}]*\}\}\s*\[\[([^\]|]*)/g)].map(m => m[1]))];
  const q = `SELECT ?id ?title WHERE { VALUES ?title { ${articles.map(a => JSON.stringify(a) + "@en").join(" ")} } ?a schema:name ?title ; schema:isPartOf <https://en.wikipedia.org/> ; schema:about ?p . ?p wdt:P2697 ?id . }`;
  const found = await get("https://query.wikidata.org/sparql", { method: "POST", headers: { ...agent, Accept: "application/sparql-results+json", "Content-Type": "application/x-www-form-urlencoded" }, body: "query=" + encodeURIComponent(q) });
  writeFileSync(join(cache, "rankings.txt"), page);
  writeFileSync(join(cache, "ranked.json"), JSON.stringify(Object.fromEntries(found.results.bindings.map(b => [b.title.value, b.id.value]))));
  console.log("ranked players", articles.length, "matched", found.results.bindings.length, articles.filter(a => !found.results.bindings.some(b => b.title.value === a)).join());
}
if (job === "scorecards") {
  mkdirSync(join(cache, "espn"), { recursive: true });
  const kept = new Set(["ballsFaced", "batted", "fours", "sixes", "runs", "outs", "balls", "bowled", "conceded", "wickets", "maidens", "dots", "caught", "stumped", "inningsNumber"]);
  await pool(rest.filter(r => !existsSync(join(cache, "espn", r.split("/")[1] + ".json"))), 5, async ref => {
    const [league, event] = ref.split("/");
    const j = await get(`https://site.api.espn.com/apis/site/v2/sports/cricket/${league}/summary?event=${event}`), c = j.header.competitions[0];
    writeFileSync(join(cache, "espn", event + ".json"), JSON.stringify({ id: j.header.id, date: c.date, name: j.header.name, cls: c.class?.name, teams: c.competitors.map(x => ({ id: x.team.id, name: x.team.displayName, score: x.score, win: x.winner })), status: c.status?.type?.description,
      rosters: (j.rosters ?? []).map(r => ({ team: r.team?.displayName, players: r.roster.map(p => ({ id: p.athlete.id, name: p.athlete.displayName, starter: p.starter, inn: (p.linescores ?? []).flatMap(l => l.linescores.map(x => Object.fromEntries((x.statistics?.categories ?? []).flatMap(c => c.stats).filter(s => kept.has(s.name)).map(s => [s.name, s.displayValue])))) })) })) }));
  });
}
