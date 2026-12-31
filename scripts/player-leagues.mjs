// MLS as a whole league, so its players have peers to be ranked against, and the colours and codes of every club in a career.
// Manual: node scripts/player-leagues.mjs fetch <cacheDir>, then node scripts/player-leagues.mjs build <cacheDir>.
// Run `build` after player-honours.mjs and player-seasons.mjs: it only keeps clubs those files name.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { footballSeason } from "./football-season.mjs";

const [job, cache] = process.argv.slice(2);
if (!["fetch", "build"].includes(job) || !cache) throw Error("Usage: player-leagues.mjs <fetch|build> <cacheDir>");
mkdirSync(cache, { recursive: true });
const players = JSON.parse(readFileSync("src/mocks/players/espn.json", "utf8")).filter(p => p.sport === "football");
const mls = players.filter(p => p.teams[0].league === "mls" && Number(p.stats.Appearances));
const site = "https://site.api.espn.com/apis/site/v2/sports/soccer/", core = "https://sports.core.api.espn.com/v2/sports/soccer/leagues/usa.1/seasons/2026/";
const leagues = "eng.1 eng.2 eng.3 eng.4 eng.5 esp.1 esp.2 ita.1 ita.2 ger.1 ger.2 fra.1 fra.2 por.1 ned.1 ned.2 bel.1 tur.1 sco.1 sco.2 aut.1 sui.1 den.1 nor.1 swe.1 gre.1 rus.1 isr.1 cyp.1 wal.1 nir.1 rou.1 bra.1 bra.2 arg.1 arg.2 uru.1 col.1 chi.1 ecu.1 per.1 par.1 ven.1 bol.1 mex.1 mex.2 usa.1 usa.usl.1 usa.usl.l1 jpn.1 chn.1 aus.1 ksa.1 rsa.1 crc.1 hon.1 gua.1 uefa.champions uefa.europa uefa.europa.conf uefa.nations conmebol.libertadores fifa.world fifa.friendly uefa.euro uefa.euroq caf.nations concacaf.gold afc.asian.cup conmebol.america fifa.worldq.uefa fifa.worldq.caf fifa.worldq.afc fifa.worldq.concacaf fifa.worldq.conmebol club.friendly".split(" ");

async function json(url) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const answer = await fetch(url, { signal: AbortSignal.timeout(30000) }).catch(() => ({ status: 0 }));
    if (answer.ok) return answer.json();
    if ([400, 404].includes(answer.status)) return null;
    await new Promise(done => setTimeout(done, 600 * 2 ** attempt));
  }
  throw Error("No answer from " + url);
}
async function each(list, atOnce, work) {
  const waiting = [...list];
  await Promise.all(Array.from({ length: atOnce }, async () => { while (waiting.length) await work(waiting.shift()); }));
}

if (job === "fetch") {
  const clubs = {}, people = new Map(mls.map(p => [p.id, p.role]));
  await each(leagues, 10, async league => {
    for (const { team } of (await json(site + league + "/teams?limit=1000"))?.sports?.[0]?.leagues?.[0]?.teams ?? []) clubs[team.id] ??= { names: [team.displayName, team.shortDisplayName, team.location], code: team.abbreviation, color: team.color, alt: team.alternateColor, league };
  });
  const teams = (await json(site + "usa.1/teams?limit=100")).sports[0].leagues[0].teams.map(t => t.team.id);
  await each(teams, 8, async id => { for (const a of (await json(`${site}usa.1/teams/${id}/roster?season=2026`))?.athletes ?? []) if (!people.has(a.id)) people.set(a.id, a.position?.displayName ?? a.position?.name); });
  const season = {};
  // Type 0 is the regular season and the play-offs together, as the profile counts it.
  await each([...people], 14, async ([id, role]) => {
    const answer = await json(`${core}types/0/athletes/${id}/statistics`);
    if (answer) season[id] = { role, figures: Object.fromEntries((answer.splits?.categories ?? []).flatMap(c => c.stats.filter(s => Number(s.value)).map(s => [s.name, Math.round(s.value * 1000) / 1000]))) };
  });
  writeFileSync(join(cache, "clubs.json"), JSON.stringify(clubs));
  writeFileSync(join(cache, "mls-2026.json"), JSON.stringify(season));
  console.log(Object.keys(clubs).length, "clubs,", Object.keys(season).length, "MLS players");
}

if (job === "build") {
  const season = JSON.parse(readFileSync(join(cache, "mls-2026.json"), "utf8")), own = new Map(mls.map(p => [p.id, p]));
  const detail = {}, peers = [];
  for (const [id, { role, figures: s }] of Object.entries(season)) {
    const p = own.get(id), games = s.appearances ?? 0;
    if (!s.minutes) continue;
    const goals = { Goals: s.totalGoals ?? 0, Assists: (s.goalAssists ?? 0) - (s.secondAssists ?? 0), Appearances: games, Shots: s.totalShots ?? 0, "On target": s.shotsOnTarget ?? 0 };
    if (p) { if (Math.abs(games - Number(p.stats.Appearances)) <= 1) detail[id] = footballSeason(p, s); }
    else peers.push({ id, role, stats: { ...(/goalkeeper/i.test(role ?? "") ? { Appearances: String(games) } : Object.fromEntries(Object.entries(goals).map(([k, v]) => [k, String(v)]))), ...footballSeason({ role, stats: {} }, s) } });
  }
  writeFileSync("src/mocks/players/mls.json", JSON.stringify({ detail, peers }));
  console.log(Object.keys(detail).length, "of", mls.length, "MLS profiles filled in,", peers.length, "peers");

  // ---- Clubs ----
  const plain = name => name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ø/gi, "o").replace(/ł/gi, "l").replace(/ı/g, "i").replace(/ß/g, "ss").toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9 ]/g, " ").replace(/\b(fc|cf|afc|sc|ac|cd|ud|sd|rc|rcd|ca|club|as|ss|ssc|us|sv|vfl|vfb|tsg|bsc|fk|sk|if|bk|calcio|1)\b/g, " ").replace(/\s+/g, " ").trim();
  /** Wikipedia's name on the left, ESPN's on the right. */
  const alias = {
    "red bull salzburg": "rb salzburg", "atletico de madrid": "atletico madrid", "bayern munchen": "bayern munich", celta: "celta vigo", "celta de vigo": "celta vigo", "bilbao athletic": "athletic", "athletic bilbao": "athletic",
    betis: "real betis", "deportivo a coruna": "deportivo la coruna", zaragoza: "real zaragoza", oviedo: "real oviedo", "racing de santander": "racing santander", "inter milan": "internazionale", "new york red bulls": "red bull new york",
    copenhagen: "f c kobenhavn", "los angeles": "lafc", "dr congo": "congo dr", turkey: "turkiye", "vitoria guimaraes": "vitoria de guimaraes", koln: "cologne", hertha: "hertha berlin", "mainz 05": "mainz", "royal antwerp": "antwerp", "union saint gilloise": "union st gilloise",
    "sint truiden": "sint truidense", "heart of midlothian": "hearts", "zenit saint petersburg": "zenit st petersburg", "atletico mineiro": "atletico mg", "athletico paranaense": "athletico pr", "willem": "willem ii", "ldu quito": "ldu de quito", "czech republic": "czechia", "cape verde": "cape verde islands", "oostende": "kv oostende", "lausanne sport": "lausanne sports", "spezia": "spezia",
  };
  const found = new Map();
  const clubs = Object.values(JSON.parse(readFileSync(join(cache, "clubs.json"), "utf8")));
  for (const at of [0, 1, 2]) for (const club of clubs) { const key = plain(club.names[at] ?? ""); if (key && !found.has(key)) found.set(key, club); }
  /** A second team wears the first team's colours: "Barcelona B", "Argentina U23". */
  const first = name => /^Willem II$/.test(name) ? name : name.replace(/\s+(B|C|II|III|2|3|U-?\d\d|Atlètic|Castilla|Promesas|Futuro|Olympic|Reserves|Academy)$/i, "").replace(/^(Jong) /, "");
  const honours = JSON.parse(readFileSync("src/mocks/players/honours.json", "utf8")), careers = JSON.parse(readFileSync("src/mocks/players/career.json", "utf8"));
  const names = new Map();
  const tally = name => name && names.set(name, (names.get(name) ?? 0) + 1);
  for (const o of Object.values(honours)) { for (const c of [...o.clubs, ...(o.national ?? [])]) tally(c.name); for (const t of o.trophies ?? []) tally(t.team); }
  for (const [key, career] of Object.entries(careers)) if (key.startsWith("football/")) for (const s of career.seasons ?? []) tally(s.team);
  const out = {}, unknown = [];
  for (const [name, times] of names) {
    const key = plain(first(name)), club = found.get(alias[key] ?? key) ?? found.get(key);
    if (club?.color && club.code) out[name] = [club.code, club.color, ...(club.alt && club.alt !== club.color ? [club.alt] : [])];
    else unknown.push([times, name]);
  }
  writeFileSync("src/mocks/players/clubs.json", JSON.stringify(out));
  console.log(Object.keys(out).length, "clubs with colours;", unknown.length, "without, most named:", unknown.sort((a, b) => b[0] - a[0]).slice(0, 70).map(([n, name]) => `${name} ${n}`).join(", "));
}
