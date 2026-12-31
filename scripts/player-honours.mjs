// Clubs, caps and trophies of footballers, from Wikipedia (CC BY-SA; the credit at the foot of the player pages must stay).
// Manual: node scripts/player-honours.mjs fetch <cacheDir>, then node scripts/player-honours.mjs build <cacheDir>.
// A player is matched by the ESPN number on Wikidata, or by birth date and name, and kept only if the article names their club.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [job, cache] = process.argv.slice(2);
if (!["fetch", "build"].includes(job) || !cache) throw Error("Usage: player-honours.mjs <fetch|build> <cacheDir>");
mkdirSync(cache, { recursive: true });
const players = JSON.parse(readFileSync("src/mocks/players/espn.json", "utf8")).filter(p => p.sport === "football" && Number(p.stats.Appearances));
const agent = { "user-agent": "player-directory-build/1.0" };
const pause = ms => new Promise(done => setTimeout(done, ms));
const plain = text => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ø/gi, "o").replace(/ł/gi, "l").replace(/đ/gi, "d").replace(/ı/g, "i").replace(/ß/g, "ss").replace(/æ/gi, "ae").toLowerCase();
const words = text => plain(text).replace(/\(.*?\)/g, "").replace(/[^a-z ]/g, " ").split(/\s+/).filter(Boolean);
async function call(url, options) {
  for (let attempt = 0; ; attempt += 1) {
    const answer = await fetch(url, options).catch(error => ({ ok: false, status: error.message }));
    if (answer.ok) return answer.json();
    if (attempt >= 6) throw Error(`${answer.status} ${url.slice(0, 80)}`);
    await pause(1000 * Math.max(Number(answer.headers?.get("retry-after")) || 0, 3 * (attempt + 1)));
  }
}
const ask = async query => (await call("https://query.wikidata.org/sparql?format=json", { method: "POST", headers: { ...agent, "content-type": "application/x-www-form-urlencoded" }, body: "query=" + encodeURIComponent(query) })).results.bindings;
/** Runs a list of jobs a few at a time. */
async function each(list, atOnce, work) {
  const waiting = [...list];
  await Promise.all(Array.from({ length: atOnce }, async () => { while (waiting.length) await work(waiting.shift()); }));
}
const groupsOf = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size));

/** The clubs a page has to name before it counts as this player's. */
const clubWords = name => words(name).filter(w => !["fc", "cf", "afc", "de", "the", "united", "city", "real", "club", "sc", "athletic", "town", "and", "county"].includes(w));
const infoboxOf = text => { const from = text.search(/\{\{Infobox football(er)? biography/i); return from < 0 ? "" : text.slice(from, from + 9000); };
function namesClub(p, text) {
  const box = plain(infoboxOf(text)), own = clubWords(p.teams[0].team);
  return box && (own.length ? own : words(p.teams[0].team)).some(w => box.includes(w));
}

if (job === "fetch") {
  const titles = new Map(), articles = existsSync(join(cache, "articles.json")) ? JSON.parse(readFileSync(join(cache, "articles.json"), "utf8")) : {};
  const wiki = "?a schema:about ?p ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?title .";
  for (const row of await ask(`SELECT ?id ?title WHERE { VALUES ?id { ${players.map(p => `"${p.id}"`).join(" ")} } ?p wdt:P3681 ?id . ${wiki} }`)) titles.set(row.id.value, row.title.value);
  const rows = [];
  await each(groupsOf([...new Set(players.filter(p => !titles.has(p.id) && p.bio.Born).map(p => p.bio.Born))], 60), 4, async dates => {
    rows.push(...(await ask(`SELECT ?title ?label ?born ?espn WHERE { VALUES ?born { ${dates.map(d => `"${d}T00:00:00Z"^^xsd:dateTime`).join(" ")} } ?p wdt:P569 ?born ; wdt:P106 wd:Q937857 . ${wiki} OPTIONAL { ?p rdfs:label ?label FILTER(LANG(?label) = "en") } OPTIONAL { ?p wdt:P3681 ?espn } }`))
      .map(r => ({ title: r.title.value, label: r.label?.value ?? "", born: r.born.value.slice(0, 10), espn: r.espn?.value })));
  });
  for (const p of players.filter(p => !titles.has(p.id))) {
    const own = words(p.name);
    const near = rows.filter(r => r.born === p.bio.Born && (!r.espn || r.espn === p.id)).map(r => { const known = new Set([...words(r.title), ...words(r.label)]); return { title: r.title, share: own.filter(w => known.has(w)).length / own.length }; }).sort((a, b) => b.share - a.share);
    // The rest are looked up by name; the club check below decides.
    titles.set(p.id, near[0]?.share >= .5 && (near[1]?.share ?? 0) < near[0].share ? near[0].title : p.name);
  }
  const missing = [...new Set(titles.values())].filter(title => !(title in articles));
  // One request at a time, as Wikipedia asks of scripts.
  await each(groupsOf(missing, 40), 1, async batch => {
    const answer = await call("https://en.wikipedia.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&redirects=1&format=json&formatversion=2&maxlag=5&titles=" + encodeURIComponent(batch.join("|")), { headers: agent });
    const moved = new Map([...(answer.query.normalized ?? []), ...(answer.query.redirects ?? [])].map(r => [r.from, r.to]));
    const pages = new Map(answer.query.pages.map(page => [page.title, page.revisions?.[0].slots.main.content ?? ""]));
    for (const title of batch) {
      let at = title;
      for (let i = 0; i < 3 && moved.has(at); i += 1) at = moved.get(at);
      const text = pages.get(at);
      if (text === undefined) continue; // A long answer is cut short; the next run asks again.
      const honours = text.match(/^==\s*(?:Career )?Hono(?:u)?rs[^=]*==\s*$/im);
      articles[title] = { box: infoboxOf(text), honours: honours ? text.slice(honours.index + honours[0].length).split(/^==[^=].*==\s*$/m)[0] : "" };
    }
    writeFileSync(join(cache, "articles.json"), JSON.stringify(articles));
    console.log(Object.keys(articles).length, "articles");
  });
  writeFileSync(join(cache, "titles.json"), JSON.stringify(Object.fromEntries(titles)));
  console.log(titles.size, "players,", [...new Set(titles.values())].filter(t => !(t in articles)).length, "articles still to fetch");
}

/** Wiki markup as the words a reader sees. */
function read(text) {
  let out = text.replace(/<!--[\s\S]*?-->/g, "").replace(/<ref[^>]*\/>/gi, "").replace(/<ref[\s\S]*?<\/ref>/gi, "").replace(/\{\{(?:nowrap|small|nobr|abbr)\|([^{}|]*)(?:\|[^{}]*)?\}\}/gi, "$1");
  for (let i = 0; i < 4; i += 1) out = out.replace(/\{\{[^{}]*\}\}/g, "");
  return out.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1").replace(/<[^>]+>/g, "").replace(/'{2,}/g, "").replace(/&nbsp;/g, " ").replace(/&ndash;/g, "–").replace(/\s+/g, " ").trim();
}
function clubsOf(box) {
  // References may hold a "|" at the start of a line, so they go before the fields are read.
  const clean = box.replace(/<!--[\s\S]*?-->/g, "").replace(/<ref[^>]*\/>/gi, "").replace(/<ref[\s\S]*?<\/ref>/gi, "");
  const field = name => { const found = clean.match(new RegExp(`\\|\\s*${name}\\s*=([^\\n]*)`, "i")); return found ? read(found[1].replace(/\|\s*(?:caps|goals|clubs|years|national_?\w+)\d*\s*=.*$/i, "")) : ""; };
  const count = value => { const n = value.replace(/,/g, "").match(/\d+/); return n ? Number(n[0]) : undefined; };
  const list = (kind, team) => Array.from({ length: 30 }, (_, i) => i + 1).flatMap(i => {
    const name = field(team + i), years = field((kind ? "national_?" : "") + "years" + i).replace(/-/g, "–").replace(/\s/g, "");
    if (!name) return [];
    const loan = /→|\(loan\)|\bloan\b/i.test(name);
    return [{ name: name.replace(/→/g, "").replace(/\(?\s*(?:on )?loan\s*\)?/i, "").trim(), years, ...(loan ? { loan: true } : {}), apps: count(field((kind ? "national_?" : "") + "caps" + i)), goals: count(field((kind ? "national_?" : "") + "goals" + i)) }];
  });
  return { clubs: list(false, "clubs"), national: list(true, "national_?team") };
}
const generic = /^(clubs?|international|national team|country|team|senior|youth|honou?rs|as a player|player|professional|men'?s)$/i;
const personal = /^(individual|personal|awards|orders|records|performances|other|managerial|manager|coach|notes|see also|decorations|special)/i;
function trophiesOf(text) {
  const teams = [];
  let team, skip = false;
  const start = name => { skip = personal.test(name); if (!skip && !generic.test(name)) teams.push(team = { team: name.replace(/\s*\(.*\)$/, "").trim(), won: [] }); else if (skip) team = undefined; };
  for (const raw of text.replace(/<!--[\s\S]*?-->/g, "").replace(/<ref[^>]*\/>/gi, "").replace(/<ref[\s\S]*?<\/ref>/gi, "").split("\n")) {
    const line = raw.trim();
    const heading = line.match(/^={3,}\s*(.*?)\s*={3,}/)?.[1] ?? line.match(/^;\s*(.+)/)?.[1] ?? (/^'''/.test(line) ? line.match(/^'''(.+?)'''/)?.[1] : undefined) ?? line.match(/^\{\{.*?\}\}'''(.+?)'''/)?.[1];
    if (heading) { const name = read(heading).replace(/:$/, ""); if (name) start(name); continue; }
    if (skip || !team || !/^\*/.test(line)) continue;
    const words = read(line.replace(/^\*+\s*/, ""));
    const [name, ...rest] = words.split(/:\s*/);
    if (/runners?-?\s?up|third|fourth|silver|bronze|second place|finalist/i.test(name)) continue;
    // "2018–19; runner-up: 2019–20": only what was won counts.
    const won = rest.join(": ").split(/;/).filter(part => !/runners?-?\s?up|third|fourth|silver|bronze|second|finalist/i.test(part)).join(",").replace(/\(.*?\)/g, "");
    const seasons = won.match(/\b(?:19|20)\d\d(?:\s*[–\-/]\s*\d{2,4})?/g)?.map(s => s.replace(/\s/g, "").replace(/[-/]/, "–")) ?? [];
    if (!seasons.length || !name.replace(/\s*\(.*\)$/, "").trim() || name.length > 60 || /promotion|order of|knight|medal of/i.test(name)) continue;
    team.won.push({ name: name.replace(/\s*\(.*\)$/, "").trim(), seasons: [...new Set(seasons)].sort((a, b) => b.localeCompare(a)) });
  }
  return teams.filter(t => t.won.length);
}

if (job === "build") {
  const articles = JSON.parse(readFileSync(join(cache, "articles.json"), "utf8")), titles = JSON.parse(readFileSync(join(cache, "titles.json"), "utf8"));
  const out = {}, dropped = [];
  for (const p of players) {
    const article = articles[titles[p.id]];
    if (!article?.box || !namesClub(p, article.box)) { dropped.push(p.name); continue; }
    const { clubs, national } = clubsOf(article.box), trophies = trophiesOf(article.honours);
    if (clubs.length || national.length || trophies.length) out[p.id] = { clubs, ...(national.length ? { national } : {}), ...(trophies.length ? { trophies: trophies.reverse() } : {}) };
  }
  writeFileSync("src/mocks/players/honours.json", JSON.stringify(out));
  console.log(Object.keys(out).length, "players;", Object.values(out).filter(o => o.trophies).length, "with trophies; without an article that names their club:", dropped.length, dropped.slice(0, 40).join(", "));
}
