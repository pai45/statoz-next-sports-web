// Downloads the ESPN responses behind the player directory into a cache folder.
// Manual and resumable: node scripts/fetch-player-data.mjs <football|basketball|cricket|lineups|teams|
// season-football|season-basketball|career-football|career-basketball|clubs-football|
// competitions-football|formula1> <cacheDir>
// Then run scripts/build-player-data.mjs <cacheDir>. Nothing calls this on build or page load.
import { mkdirSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [job, cache] = process.argv.slice(2);
if (!job || !cache) throw Error("Usage: fetch-player-data.mjs <football|basketball|cricket|lineups|teams> <cacheDir>");
const players = JSON.parse(readFileSync("src/mocks/players/espn.json", "utf8"));
const extraPlayers = {
  football: ["45843", "22774", "173896", "132948"], // Messi, Ronaldo, Salah, Neymar
  cricket: ["28081", "597806", "372317", "303669", "311158", "489889", "277906"], // Dhoni, Mandhana, Harmanpreet, Root, Stokes, Cummins, Williamson
};
const COMMON = "https://site.web.api.espn.com/apis/common/v3/sports/";
const SITE = "https://site.api.espn.com/apis/site/v2/sports/";
const leagueSlugs = { "Premier League": "eng.1", LALIGA: "esp.1", MLS: "usa.1", Bundesliga: "ger.1", "Serie A": "ita.1", "Ligue 1": "fra.1", "Turkish Super Lig": "tur.1", "Saudi Pro League": "ksa.1" };
const CORE = "https://sports.core.api.espn.com/v2/sports/";
/** ESPN league slug and season year behind each domestic league in the directory. */
const seasonOf = { epl: ["eng.1", 2026], laliga: ["esp.1", 2026], mls: ["usa.1", 2026], bundesliga: ["ger.1", 2026], seriea: ["ita.1", 2026], ligue1: ["fra.1", 2026], superlig: ["tur.1", 2026], saudi: ["ksa.1", 2026], brasileirao: ["bra.1", 2026] };
const tasks = [];
const add = (key, url, trim) => tasks.push({ key, url, trim });

function trimLog(json) {
  return {
    names: json.names,
    league: json.filters?.find(f => f.name === "league"),
    team: json.filters?.find(f => f.name === "team"),
    events: Object.fromEntries(Object.entries(json.events ?? {}).map(([id, e]) => [id, {
      date: e.gameDate, home: e.atVs !== "@", score: e.score, result: e.gameResult,
      homeScore: e.homeTeamScore, awayScore: e.awayTeamScore,
      opponent: { id: e.opponent?.id, name: e.opponent?.displayName, code: e.opponent?.abbreviation },
      team: { id: e.team?.id, code: e.team?.abbreviation }, league: e.leagueShortName,
    }])),
    seasons: (json.seasonTypes ?? []).map(s => ({ name: s.displayName, rows: s.categories.flatMap(c => c.events ?? []) })),
  };
}
function trimAthlete({ athlete: a, league }) {
  return {
    name: a.displayName, number: a.jersey, position: a.position?.displayName ?? a.position?.name, born: a.displayDOB, age: a.age, height: a.displayHeight, weight: a.displayWeight,
    citizenship: a.citizenship, flag: a.flag?.alt, bat: a.batStyle?.[0]?.description, bowl: a.bowlStyle?.[0]?.description, active: a.active,
    team: a.team && { id: a.team.id, name: a.team.displayName, code: a.team.abbreviation, national: a.team.isNational, color: a.team.color, alt: a.team.alternateColor },
    league: league && { slug: league.slug, name: league.name, short: league.shortName }, summary: a.statsSummary,
  };
}
/** Every non-zero season figure by ESPN name. Zeros are left out, since a missing key already reads as zero. */
function trimSeason(json) {
  return Object.fromEntries((json.splits?.categories ?? []).flatMap(c => c.stats.filter(s => Number(s.value)).map(s => [s.name, Math.round(s.value * 1000) / 1000])));
}
function trimCareer(json) {
  return (json.categories ?? []).filter(c => c.name !== "totals").map(c => ({
    name: c.name ?? c.displayName, labels: c.labels, totals: c.totals,
    seasons: (c.statistics ?? []).map(s => ({ year: s.season.year, season: s.season.displayName, league: s.leagueSlug, team: Object.values(json.teams ?? {}).find(t => t.id === s.teamId)?.displayName, stats: s.stats })),
  }));
}
function trimBio(json) {
  return {
    teams: (json.teamHistory ?? []).map(t => ({ id: t.id, name: t.displayName, seasons: t.seasons, national: /countries/.test(t.logoDark ?? t.logo ?? "") })),
    awards: (json.awards ?? []).map(a => ({ name: a.name, count: a.displayCount, seasons: a.seasons })),
  };
}
if (job === "season-football") {
  for (const p of players.filter(p => p.sport === "football" && +p.stats.Appearances && seasonOf[p.teams[0].league])) {
    const [slug, year] = seasonOf[p.teams[0].league];
    add("season-football-" + p.id, `${CORE}soccer/leagues/${slug}/seasons/${year}/types/1/athletes/${p.id}/statistics`, trimSeason);
  }
} else if (job === "season-basketball") {
  for (const p of players.filter(p => p.sport === "basketball" && +p.stats.Games && p.teams[0].league === "nba")) add("season-basketball-" + p.id, `${CORE}basketball/leagues/nba/seasons/2027/types/2/athletes/${p.id}/statistics`, trimSeason);
} else if (job === "career-football") {
  for (const p of players.filter(p => p.sport === "football" && +p.stats.Appearances)) {
    add("career-football-" + p.id, COMMON + "soccer/athletes/" + p.id + "/stats", trimCareer);
    add("bio-football-" + p.id, COMMON + "soccer/athletes/" + p.id + "/bio", trimBio);
  }
} else if (job === "clubs-football") {
  // League seasons at every earlier club. Run after career-football.
  for (const p of players.filter(p => p.sport === "football" && +p.stats.Appearances)) {
    const path = join(cache, "bio-football-" + p.id + ".json");
    const bio = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : null;
    for (const t of bio?.teams ?? []) if (!t.national && t.id !== p.teams[0].id && !/ U-?\d\d$/.test(t.name)) add("club-football-" + p.id + "-" + t.id, COMMON + "soccer/athletes/" + p.id + "/stats?team=" + t.id, trimCareer);
  }
} else if (job === "competitions-football") {
  for (const p of players.filter(p => p.sport === "football" && +p.stats.Appearances && seasonOf[p.teams[0].league])) add("competitions-football-" + p.id, COMMON + "soccer/athletes/" + p.id + "/overview", j => j.statistics && ({ names: j.statistics.names, splits: (j.statistics.splits ?? []).map(s => ({ name: s.displayName, league: s.leagueSlug, team: s.teamId, stats: s.stats })) }));
} else if (job === "career-basketball") {
  for (const p of players.filter(p => p.sport === "basketball" && p.teams[0].league === "nba")) {
    add("career-basketball-" + p.id, COMMON + "basketball/nba/athletes/" + p.id + "/stats", trimCareer);
    add("bio-basketball-" + p.id, COMMON + "basketball/nba/athletes/" + p.id + "/bio", trimBio);
  }
} else if (job === "formula1") {
  add("formula1-2026", SITE + "racing/f1/scoreboard?dates=2026", j => j.events.map(e => ({
    id: e.id, date: e.date.slice(0, 10), name: e.shortName,
    sessions: e.competitions.map(c => ({ type: c.type?.abbreviation, date: c.date?.slice(0, 10), status: c.status?.type?.name, order: (c.competitors ?? []).map(d => [d.id, d.order]) })),
  })));
} else if (job === "football") {
  const mine = players.filter(p => p.sport === "football");
  for (const id of [...mine.filter(p => !p.stats.Goals || !p.country || !p.bio.Born).map(p => p.id), ...extraPlayers.football]) add("athlete-football-" + id, COMMON + "soccer/athletes/" + id, trimAthlete);
  for (const id of [...mine.filter(p => p.stats.Appearances !== "0").map(p => p.id), ...extraPlayers.football]) add("log-football-" + id, COMMON + "soccer/athletes/" + id + "/gamelog", trimLog);
} else if (job === "basketball") {
  for (const p of players.filter(p => p.sport === "basketball" && p.teams.some(t => t.league === "nba"))) add("log-basketball-" + p.id, COMMON + "basketball/nba/athletes/" + p.id + "/gamelog", trimLog);
} else if (job === "cricket") {
  for (const id of [...players.filter(p => p.sport === "cricket").map(p => p.id), ...extraPlayers.cricket]) add("athlete-cricket-" + id, COMMON + "cricket/athletes/" + id, trimAthlete);
  const events = new Set(players.filter(p => p.sport === "cricket").flatMap(p => p.matches.filter(m => m.league === "ipl").map(m => m.id)));
  for (const id of events) add("event-ipl-" + id, SITE + "cricket/8048/summary?event=" + id, j => j.header?.competitions?.[0] && ({ status: j.header.competitions[0].status, competitors: j.header.competitions[0].competitors.map(c => ({ id: c.id, code: c.team?.abbreviation, name: c.team?.displayName, home: c.homeAway, winner: c.winner, score: c.score })) }));
} else if (job === "lineups") {
  // ESPN's football log also lists matches spent on the bench. Lineups settle who played.
  // Run after the football job.
  const events = new Set();
  for (const p of [...players.filter(p => p.sport === "football").map(p => p.id), ...extraPlayers.football]) {
    const path = join(cache, "log-football-" + p + ".json");
    const log = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : null;
    for (const row of log?.seasons.flatMap(s => s.rows) ?? []) {
      const e = log.events[row.eventId];
      if (e && row.stats.every(v => !Number(v)) && leagueSlugs[e.league] && e.date > (e.league === "MLS" ? "2026-01" : "2026-07")) events.add(leagueSlugs[e.league] + "/" + row.eventId);
    }
  }
  for (const key of events) {
    const [slug, id] = key.split("/");
    add("lineup-" + id, SITE + "soccer/" + slug + "/summary?event=" + id, j => ({
      played: (j.rosters ?? []).flatMap(r => r.roster ?? []).filter(r => r.starter || r.subbedIn === true || r.subbedIn?.didSub).map(r => r.athlete.id),
      listed: (j.rosters ?? []).flatMap(r => r.roster ?? []).length,
    }));
  }
} else if (job === "teams") {
  for (const [league, path] of Object.entries({ epl: "soccer/eng.1", laliga: "soccer/esp.1", mls: "soccer/usa.1", nba: "basketball/nba", wnba: "basketball/wnba", ipl: "cricket/8048" }))
    add("teams-" + league, SITE + path + "/teams?limit=100", j => j.sports?.[0]?.leagues?.[0]?.teams?.map(({ team: t }) => ({ id: t.id, name: t.displayName, code: t.abbreviation, color: t.color, alt: t.alternateColor })));
}
mkdirSync(cache, { recursive: true });
const left = tasks.filter(t => !existsSync(join(cache, t.key + ".json")));
const started = Date.now(); let ok = 0; const failed = [];
await Promise.all(Array.from({ length: 5 }, async () => {
  for (let t; (t = left.shift());) {
    for (let attempt = 1; ; attempt++) {
      try {
        const r = await fetch(t.url, { signal: AbortSignal.timeout(15000) });
        if (r.status === 404 || r.status === 400) { writeFileSync(join(cache, t.key + ".json"), "null"); break; }
        if (!r.ok) throw Error("HTTP " + r.status);
        writeFileSync(join(cache, t.key + ".json"), JSON.stringify(t.trim(await r.json()) ?? null)); ok++; break;
      } catch (error) {
        if (attempt === 3) { failed.push(t.key + " " + error.message); break; }
        await new Promise(resolve => setTimeout(resolve, attempt * 1500));
      }
    }
    if (ok && ok % 200 === 0) console.log(job, ok, "done", left.length, "left", Math.round((Date.now() - started) / 1000) + "s");
  }
}));
console.log(job, "finished", ok, "of", tasks.length, "failed", failed.length, failed.slice(0, 8).join("; "), Math.round((Date.now() - started) / 1000) + "s");
