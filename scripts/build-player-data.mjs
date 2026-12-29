// Folds the responses cached by fetch-player-data.mjs into src/mocks/players/espn.json,
// and careers into career.json beside it.
// Safe to repeat: node scripts/build-player-data.mjs <cacheDir>
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const cache = process.argv[2];
if (!cache) throw Error("Usage: build-player-data.mjs <cacheDir>");
const file = "src/mocks/players/espn.json";
const read = key => existsSync(join(cache, key + ".json")) ? JSON.parse(readFileSync(join(cache, key + ".json"), "utf8")) : null;
const players = JSON.parse(readFileSync(file, "utf8"));
const report = {};
const count = key => { report[key] = (report[key] ?? 0) + 1; };

const clubLeagues = {
  "eng.1": "epl", "esp.1": "laliga", "usa.1": "mls", "ger.1": "bundesliga", "ita.1": "seriea", "fra.1": "ligue1",
  "tur.1": "superlig", "ksa.1": "saudi", "por.1": "primeira", "bra.1": "brasileirao",
};
const leagueNames = {
  epl: "Premier League", laliga: "La Liga", mls: "MLS", bundesliga: "Bundesliga", seriea: "Serie A", ligue1: "Ligue 1",
  superlig: "Süper Lig", saudi: "Saudi Pro League", primeira: "Primeira Liga", brasileirao: "Brasileirão",
};
const iplColors = {
  RCB: ["d11d26", "000000"], MI: ["004ba0", "d1ab3e"], CSK: ["f9cd05", "0081e9"], KKR: ["3a225d", "b3a123"], SRH: ["f26522", "000000"],
  RR: ["ea1a85", "254aa5"], DC: ["17479e", "ef1b23"], PBKS: ["dd1f2d", "dcddde"], LSG: ["0057e2", "f28b00"], GT: ["1b2133", "dbbe6e"],
};
const extras = {
  football: { 45843: "mls", 22774: "saudi", 173896: "superlig", 132948: "brasileirao" },
  cricket: [28081, 597806, 372317, 303669, 311158, 489889, 277906],
};
const flags = { IND: "India", AUS: "Australia", ENG: "England", SA: "South Africa", NZ: "New Zealand", WI: "West Indies", AFG: "Afghanistan", SL: "Sri Lanka", BAN: "Bangladesh", BDESH: "Bangladesh", PAK: "Pakistan", IRE: "Ireland", ZIM: "Zimbabwe", SCOT: "Scotland", NED: "Netherlands", USA: "USA", UAE: "UAE", NEP: "Nepal", NAM: "Namibia", OMA: "Oman", CAN: "Canada" };

const iso = value => {
  const [d, m, y] = (value ?? "").split("/");
  return y ? `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}` : undefined;
};
const plural = (n, word) => `${n} ${word}${Number(n) === 1 ? "" : "s"}`;
const pair = value => value.split("-").map(Number);
const percent = (part, whole) => whole ? String(Math.round(100 * part / whole)) : undefined;
/** Drops what is empty or zero, so a match row carries only what happened. */
const packed = line => Object.fromEntries(Object.entries(line).filter(([, v]) => v !== undefined && v !== "" && v !== 0 && v !== "0"));

const footballRow = v => packed(v.saves !== undefined
  ? { Saves: +v.saves, Conceded: +v.goalsConceded || 0, "Clean sheets": +v.cleanSheet || 0, Goals: +v.totalGoals, Assists: +v.goalAssists, Fouls: +v.foulsCommitted, "Yellow cards": +v.yellowCards, "Red cards": +v.redCards }
  : { Goals: +v.totalGoals, Assists: +v.goalAssists, Shots: +v.totalShots, "On target": +v.shotsOnTarget, "Fouls won": +v.foulsSuffered, Fouls: +v.foulsCommitted, Offsides: +v.offsides, "Yellow cards": +v.yellowCards, "Red cards": +v.redCards });
const basketballRow = v => packed({
  Minutes: +v.minutes, Points: +v.points, Rebounds: +v.totalRebounds, Assists: +v.assists, Steals: +v.steals, Blocks: +v.blocks, Turnovers: +v.turnovers,
  FG: v["fieldGoalsMade-fieldGoalsAttempted"], "3PT": v["threePointFieldGoalsMade-threePointFieldGoalsAttempted"], FT: v["freeThrowsMade-freeThrowsAttempted"],
});
/** Reads "75* (42 balls) · 1/26 bowling" back into figures. Zeros stay: a duck is a score. */
function cricketRow(summary) {
  const bat = summary.match(/(\d+)(\*)? \((\d+) balls?\)/), bowl = summary.match(/(\d+)\/(\d+) bowling/);
  if (!bat && !bowl) return undefined;
  return { ...(bat ? { Runs: +bat[1], Balls: +bat[3], ...(bat[2] ? { "Not out": 1 } : {}) } : {}), ...(bowl ? { Wickets: +bowl[1], Conceded: +bowl[2] } : {}) };
}

/** The season figures behind the position comparisons. ESPN's own save and pass percentages are unreliable, so they are worked out here. */
function footballSeason(p, s) {
  const n = key => s[key] ?? 0;
  // Some leagues report minutes but no touches: those numbers would read as zeros.
  const tracked = n("touches") > 0;
  const keeper = /goalkeeper/i.test(p.role ?? "");
  // The roster table and this feed can differ by a save. The profile keeps the first it was given.
  const saves = +(p.stats.Saves ?? n("saves")), conceded = +(p.stats.Conceded ?? n("goalsConceded"));
  const out = { Minutes: n("minutes"), Starts: n("starts"), "Clean sheets": n("cleanSheet"), Conceded: keeper ? conceded : undefined };
  if (keeper) Object.assign(out, { Saves: saves, "Save %": percent(saves, saves + conceded), "Big chance saves": n("bigChanceSaves"), "Crosses claimed": n("crossesCaught"), Punches: n("punches") });
  else Object.assign(out, { "Shots on target %": percent(n("shotsOnTarget"), n("totalShots")), "Headed goals": n("headedGoals"), "Penalty goals": n("penaltyKickGoals") });
  if (tracked) Object.assign(out, {
    "Chances created": n("shotAssists"), "Big chances created": n("bigChanceCreated"), "Big chances missed": keeper ? undefined : n("bigChanceMissed"), "Touches in box": keeper ? undefined : n("touchesInOppBox"),
    Touches: n("touches"), "Passes completed": n("accuratePasses"), "Pass %": percent(n("accuratePasses"), n("totalPasses")), "Long balls": n("accurateLongBalls"), "Long balls %": percent(n("accurateLongBalls"), n("totalLongBalls")), Crosses: keeper ? undefined : n("accurateCrosses"),
    "Progressive carries": n("progressiveCarries"), "Duels won": n("duelsWon"), "Duels won %": percent(n("duelsWon"), n("duelsWon") + n("duelsLost")), "Fouls won": n("foulsSuffered"),
    Tackles: n("totalTackles"), Interceptions: n("interceptions"), Clearances: n("totalClearance"), Recoveries: n("recoveries"),
  });
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined).map(([k, v]) => [k, String(v)]));
}
function basketballSeason(s) {
  const n = (key, digits = 1) => (s[key] ?? 0).toFixed(digits);
  return {
    Starts: n("gamesStarted", 0), "Threes / game": n("avgThreePointFieldGoalsMade"), "True shooting %": n("trueShootingPct"), "Offensive rebounds / game": n("avgOffensiveRebounds"),
    "Turnovers / game": n("avgTurnovers"), "Assists per turnover": n("assistTurnoverRatio"), "Plus / minus": (s.plusMinus > 0 ? "+" : "") + (s.plusMinus ?? 0),
  };
}

const careers = {};
const awards = ["MVP", "Finals MVP", "Defensive Player of the Year", "All-NBA 1st Team", "All-NBA 2nd Team", "All-NBA 3rd Team", "All-Defensive 1st Team", "All-Defensive 2nd Team", "Rookie of the Year"];
const prestige = name => awards.includes(name) ? awards.indexOf(name) : awards.length;
const wantedCareer = { football: { STRT: "Starts", CS: "Clean sheets", SV: "Saves", GA: "Conceded", G: "Goals", A: "Assists", SHOT: "Shots" }, basketball: { GP: "Games", PTS: "Points", REB: "Rebounds", AST: "Assists", MIN: "Minutes", "FG%": "FG %", "3P%": "3PT %" } };
function careerOf(p) {
  const raw = read("career-" + p.sport + "-" + p.id), bio = read("bio-" + p.sport + "-" + p.id);
  const bySeason = new Map();
  const totals = {};
  const keeper = /goalkeeper/i.test(p.role ?? "");
  for (const c of (raw ?? []).filter(c => p.sport !== "basketball" || c.name === "averages")) {
    const labels = Object.entries(wantedCareer[p.sport]).filter(([short]) => c.labels?.includes(short) && !(keeper && ["G", "SHOT", "A"].includes(short)));
    for (const s of c.seasons) {
      const key = s.year + "|" + s.team + "|" + (s.league ?? "");
      const row = bySeason.get(key) ?? { year: s.year, season: s.season.match(/^\d{4}(-\d{2})?/)?.[0].replace("-", "–") ?? String(s.year), team: s.team, stats: {} };
      for (const [short, name] of labels) row.stats[name] = s.stats[c.labels.indexOf(short)];
      bySeason.set(key, row);
    }
    if (c.totals && p.sport === "basketball") for (const [short, name] of labels) totals[name] = c.totals[c.labels.indexOf(short)];
  }
  // Football: league seasons at earlier clubs, one response per club.
  const spells = p.sport === "football" ? (bio?.teams ?? []).flatMap(t => {
    const own = t.id === p.teams[0].id ? raw : read("club-football-" + p.id + "-" + t.id);
    const rows = new Map();
    for (const c of own ?? []) {
      const labels = Object.entries(wantedCareer.football).filter(([short]) => c.labels?.includes(short) && !(keeper && ["G", "SHOT", "A"].includes(short)));
      // Some answers fall back to a cup. A league slug is a country and a tier, such as eng.1.
      for (const s of c.seasons.filter(s => /^[a-z]{3}\.\d$/.test(s.league ?? ""))) {
        const row = rows.get(s.year + s.team) ?? { year: s.year, season: s.season.match(/^\d{4}(-\d{2})?/)?.[0].replace("-", "–") ?? String(s.year), team: s.team ?? t.name, stats: {} };
        for (const [short, name] of labels) row.stats[name] = s.stats[c.labels.indexOf(short)];
        rows.set(s.year + s.team, row);
      }
    }
    return [...rows.values()];
  }) : [];
  if (spells.length) { bySeason.clear(); for (const row of spells) bySeason.set(row.year + "|" + row.team, row); }
  const split = p.sport === "football" ? read("competitions-football-" + p.id) : null;
  const at = name => split?.names.indexOf(name);
  const keys = keeper ? [["Starts", "starts"], ["Clean sheets", "cleanSheet"], ["Saves", "saves"], ["Conceded", "goalsConceded"]] : [["Starts", "starts"], ["Goals", "totalGoals"], ["Assists", "goalAssists"], ["Shots", "totalShots"]];
  const competitions = (split?.splits ?? []).map(s => ({
    name: s.name.replace(/^\d{4}(-\d{2})? /, "").replace(/^(English|Spanish|Italian|German|French) (?=Premier|LALIGA|Serie|Bundesliga|Ligue|FA|Carabao|Copa)/, "").replace("LALIGA", "La Liga"),
    ...(s.team !== p.teams[0].id ? { team: (bio?.teams ?? []).find(t => t.id === s.team)?.name } : {}),
    stats: Object.fromEntries(keys.filter(([, k]) => at(k) >= 0).map(([label, k]) => [label, s.stats[at(k)]])),
  })).filter(c => Object.values(c.stats).some(Number)).sort((a, b) => b.stats.Starts - a.stats.Starts);
  const seasons = [...bySeason.values()].filter(s => Object.values(s.stats).some(Number)).sort((a, b) => b.year - a.year);
  const teams = (bio?.teams ?? []).filter(t => t.seasons).map(t => ({ name: t.name, years: t.seasons.replace(/-CURRENT/i, "–now").replaceAll("-", "–"), ...(t.national ? { national: true } : {}) }));
  const honours = (bio?.awards ?? []).map(a => ({ name: a.name, count: parseInt(a.count, 10) || a.seasons?.length || 1, seasons: a.seasons ?? [] })).sort((a, b) => prestige(a.name) - prestige(b.name));
  if (!seasons.length && !teams.length && !honours.length) return undefined;
  return { ...(seasons.length ? { seasons: seasons.map(({ season, team, stats }) => ({ season, team, stats })) } : {}), ...(Object.keys(totals).length ? { totals } : {}), ...(competitions.length > 1 ? { competitions } : {}), ...(teams.length ? { teams } : {}), ...(honours.length ? { honours } : {}) };
}

function footballLine(v) {
  const g = +v.totalGoals || 0, a = +v.goalAssists || 0;
  if (v.saves !== undefined) return [plural(v.saves, "save"), v.goalsConceded !== undefined && `${v.goalsConceded} conceded`].filter(Boolean).join(" · ");
  const main = [g && plural(g, "goal"), a && plural(a, "assist")].filter(Boolean);
  if (!main.length) main.push(+v.totalShots ? plural(v.totalShots, "shot") : "No goals or assists");
  if (+v.redCards) main.push("Red card"); else if (+v.yellowCards) main.push("Yellow card");
  return main.join(" · ");
}
function rowsOf(log, only) {
  const index = Object.fromEntries((log?.names ?? []).map((n, i) => [n, i]));
  return (log?.seasons ?? []).filter(s => only(s.name)).flatMap(s => s.rows.map(r => ({
    id: r.eventId, season: s.name, event: log.events[r.eventId], v: Object.fromEntries(Object.entries(index).map(([n, i]) => [n, r.stats[i]])),
  }))).filter(r => r.event?.date);
}
function record(row, league, summary, line) {
  const { event: e, id } = row;
  const mine = e.team?.code, theirs = e.opponent?.code;
  return {
    id, league, date: e.date.slice(0, 10), title: e.home ? `${mine} vs ${theirs}` : `${theirs} vs ${mine}`, summary, ...(line && Object.keys(line).length ? { line } : {}), archive: true,
    result: e.result || undefined, opponent: e.opponent?.name, home: e.home,
    score: e.homeScore !== undefined ? `${e.home ? e.homeScore : e.awayScore}–${e.home ? e.awayScore : e.homeScore}` : undefined,
  };
}
/** A local match report wins the row; ESPN's log adds the result to it. */
function merge(p, rows) {
  const local = new Map(p.matches.map(m => [m.id, m]));
  for (const row of rows.filter(r => !openFixtures.has(r.id))) {
    const own = local.get(row.id);
    if (!own) local.set(row.id, row);
    else if (own.archive) local.set(row.id, row);
    else if (own.partial) continue;
    else local.set(row.id, { ...own, summary: row.summary || own.summary, result: row.result, opponent: row.opponent, home: row.home, score: row.score, line: row.line });
  }
  p.matches = [...local.values()].sort((a, b) => b.date.localeCompare(a.date));
}
function bio(p, a) {
  const born = iso(a.born);
  p.bio = { ...(born ? { Born: born } : {}), ...(a.height ? { Height: a.height } : {}), ...(a.weight ? { Weight: a.weight } : {}), ...p.bio };
}

for (const [id, league] of Object.entries(extras.football)) {
  const a = read("athlete-football-" + id);
  if (a && !players.some(p => p.sport === "football" && p.id === id)) {
    players.push({ sport: "football", id, name: a.name, teams: [], bio: {}, stats: {}, matches: [], role: a.position, number: a.number, country: a.citizenship, extra: league });
    count("football added");
  }
}
for (const id of extras.cricket.map(String)) {
  const a = read("athlete-cricket-" + id);
  if (a && !players.some(p => p.sport === "cricket" && p.id === id)) {
    players.push({ sport: "cricket", id, name: { 28081: "MS Dhoni", 597806: "Smriti Mandhana" }[id] ?? a.name, teams: [{ league: "intl", team: a.team.name, code: a.team.code, id: a.team.id }], bio: {}, stats: {}, matches: [], role: a.position });
    count("cricket added");
  }
}

// A fixture the app still shows as live or upcoming must not have its result given away by the log.
const openFixtures = new Set();
for (const name of readdirSync("src/mocks/snapshots/espn").filter(n => n.endsWith(".json"))) {
  const pack = JSON.parse(readFileSync(join("src/mocks/snapshots/espn", name), "utf8"));
  if (pack.status !== "finished") for (const id of [name.replace(/^[a-z]+-|\.json$/g, ""), pack.eventId, pack.espnEventId, pack.matchId]) if (id) openFixtures.add(String(id));
}
const teams = {};
for (const league of ["epl", "laliga", "mls", "nba", "wnba"]) for (const t of read("teams-" + league) ?? []) teams[league + t.id] = t;

// The standings in the app were taken after the Italian Grand Prix, so the results stop there too.
const lastRace = "2026-09-05";
/** Races the app still shows as upcoming keep their result to themselves. */
const hiddenRaces = new Set(["600057441"]);
const racePoints = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], sprintPoints = [8, 7, 6, 5, 4, 3, 2, 1];
const races = (read("formula1-2026") ?? []).filter(e => e.date < lastRace && e.sessions.some(s => s.type === "Race" && s.status === "STATUS_FINAL"));
const sponsors = /^(Qatar Airways|Heineken|Aramco|Gulf Air|STC|Crypto\.com|Lenovo|MSC Cruises|Pirelli|Moët & Chandon|AWS|Tag Heuer|Singapore Airlines|Etihad Airways) /;
function formula1(p) {
  const place = (event, type) => event.sessions.find(s => s.type === type)?.order.find(o => o[0] === p.id)?.[1];
  const run = races.map(e => ({ e, race: place(e, "Race"), grid: place(e, "Qual"), sprint: place(e, "SR") })).filter(r => r.race);
  if (!run.length) return;
  const points = run.reduce((n, r) => n + (racePoints[r.race - 1] ?? 0) + (sprintPoints[r.sprint - 1] ?? 0), 0);
  if (points !== +p.stats.Points) { count("f1 points do not add up"); return; }
  p.stats = { ...p.stats, Races: String(run.length), Wins: String(run.filter(r => r.race === 1).length), Podiums: String(run.filter(r => r.race <= 3).length), Poles: String(run.filter(r => r.grid === 1).length), "Points finishes": String(run.filter(r => r.race <= 10).length), "Average finish": (run.reduce((n, r) => n + r.race, 0) / run.length).toFixed(1), "Average qualifying": (run.reduce((n, r) => n + (r.grid ?? 0), 0) / run.filter(r => r.grid).length).toFixed(1) };
  p.matches = run.filter(r => !hiddenRaces.has(r.e.id)).reverse().map(({ e, race, grid }) => ({
    id: e.id, league: "f1", date: e.sessions.find(s => s.type === "Race").date ?? e.date, title: e.name.replace(sponsors, ""), summary: "P" + race, archive: true,
    line: { Finish: race, ...(grid ? { Qualifying: grid } : {}), ...(racePoints[race - 1] ? { Points: racePoints[race - 1] } : {}) },
  }));
  count("f1 seasons");
}

for (const p of players) {
  if (p.sport === "football") {
    const a = read("athlete-football-" + p.id);
    const log = read("log-football-" + p.id);
    const rows = rowsOf(log, () => true);
    if (a) {
      bio(p, a);
      p.country ??= a.citizenship;
      if (!p.role || ["Footballer", "Substitute"].includes(p.role)) { p.role = a.position; count("football role fixed"); }
      const league = p.extra ?? clubLeagues[a.league?.slug];
      const nationalOnly = p.teams.every(t => t.league === "fifa");
      if (nationalOnly && league && a.team && !a.team.national) {
        p.teams.unshift({ league, team: a.team.name, code: a.team.code, id: a.team.id });
        count("club added");
      }
      if (a.team?.color && p.teams[0]?.id === a.team.id) p.kit = [a.team.color, a.team.alt];
    }
    delete p.extra;
    const league = p.teams[0]?.league;
    // The log follows whichever competition the athlete last played in, sometimes a cup or an old season.
    // Keep only this season of the league shown on the profile.
    const [wanted, from] = {
      epl: [/^Premier League$/, "2026-07"], laliga: [/^LALIGA$/i, "2026-07"], bundesliga: [/^Bundesliga$/, "2026-07"], seriea: [/^Serie A$/, "2026-07"], ligue1: [/^Ligue 1$/, "2026-07"],
      superlig: [/S[uü]per Lig/i, "2026-07"], saudi: [/Saudi Pro/i, "2026-07"], mls: [/^MLS$/, "2026-01"], brasileirao: [/Serie A/, "2026-01"],
    }[league] ?? [/^$/, ""];
    const mine = rows.filter(r => wanted.test(r.event.league) && r.event.date > from).filter(r => {
      if (Object.values(r.v).some(Number)) return true;
      const lineup = read("lineup-" + r.id);
      if (lineup?.listed) return lineup.played.includes(p.id);
      count("blank rows without a lineup");
      return false;
    });
    if (rows.length && !mine.length) {
      const key = `${league} <- ${rows[0].event.league} ${rows[0].event.date.slice(0, 7)}`;
      (report.skippedSeasons ??= {})[key] = (report.skippedSeasons[key] ?? 0) + 1;
    }
    if (mine.length && mine.length > (+p.stats.Appearances || 0)) {
      const sum = key => String(mine.reduce((n, r) => n + (+r.v[key] || 0), 0));
      const keeper = log.names.includes("saves");
      p.stats = {
        ...p.stats,
        ...(keeper ? { Saves: sum("saves"), ...(log.names.includes("goalsConceded") ? { Conceded: sum("goalsConceded") } : {}) } : {}),
        ...(log.names.includes("totalGoals") ? { Goals: sum("totalGoals"), Assists: sum("goalAssists") } : {}),
        Appearances: String(mine.length),
        ...(log.names.includes("totalShots") ? { Shots: sum("totalShots"), "On target": sum("shotsOnTarget"), Offsides: sum("offsides") } : {}),
        Fouls: sum("foulsCommitted"), "Yellow cards": sum("yellowCards"), "Red cards": sum("redCards"),
      };
      p.season = `${leagueNames[league]} ${["mls", "brasileirao"].includes(league) ? "2026" : "2026–27"}`;
      count("football stats from log");
    }
    if (p.stats.Appearances && mine.length && +p.stats.Appearances !== mine.length) count("football log " + (mine.length - p.stats.Appearances) + " against appearances");
    merge(p, mine.map(r => record(r, league, footballLine(r.v), footballRow(r.v))));
  }
  if (p.sport === "basketball") {
    if (p.role === "G") p.role = "Guard";
    // A player yet to appear this season gets last season's log, so check the date too.
    const rows = rowsOf(read("log-basketball-" + p.id), name => /Regular Season/.test(name)).filter(r => r.event.date > "2026-10");
    // ESPN's season table lags the logs by a game or so, and leaves some players out.
    if (rows.length && rows.length >= (+p.stats.Games || 0)) {
      const n = rows.length, avg = key => (rows.reduce((t, r) => t + (+r.v[key] || 0), 0) / n).toFixed(1);
      const pct = key => { const [m, a] = rows.reduce(([x, y], r) => { const [b, c] = pair(r.v[key]); return [x + b, y + c]; }, [0, 0]); return a ? (100 * m / a).toFixed(1) : "0.0"; };
      const tens = r => ["points", "totalRebounds", "assists", "steals", "blocks"].filter(k => +r.v[k] >= 10).length;
      p.stats = {
        "Points / game": avg("points"), "Rebounds / game": avg("totalRebounds"), "Assists / game": avg("assists"), Games: String(n), "Minutes / game": avg("minutes"),
        "Steals / game": avg("steals"), "Blocks / game": avg("blocks"), "FG %": pct("fieldGoalsMade-fieldGoalsAttempted"), "3PT %": pct("threePointFieldGoalsMade-threePointFieldGoalsAttempted"),
        "FT %": pct("freeThrowsMade-freeThrowsAttempted"), "Double doubles": String(rows.filter(r => tens(r) >= 2).length), "Triple doubles": String(rows.filter(r => tens(r) >= 3).length),
      };
      p.season = "NBA 2026–27";
      count("nba stats from log");
    } else if (rows.length && +p.stats.Games !== rows.length) count("nba log shorter than games");
    merge(p, rows.map(r => record(r, "nba", `${r.v.points} pts · ${r.v.totalRebounds} reb · ${r.v.assists} ast`, basketballRow(r.v))));
  }
  if (p.sport === "cricket") {
    const a = read("athlete-cricket-" + p.id);
    if (a) {
      const born = iso(a.born);
      p.bio = { ...(born ? { Born: born } : {}), ...(a.bat ? { Batting: a.bat } : {}), ...(a.bowl ? { Bowling: a.bowl } : {}), ...p.bio };
      p.country ??= a.team?.national ? a.team.name : flags[a.flag];
      if (!p.country) (report.unknownFlags ??= []).push(p.name + ":" + a.flag);
    }
    p.matches = p.matches.map(m => {
      const next = { ...m, summary: m.summary.replace("(1 balls)", "(1 ball)") };
      const line = cricketRow(next.summary);
      if (line) next.line = line;
      const event = m.league === "ipl" ? read("event-ipl-" + m.id) : null;
      const own = event?.competitors.find(c => p.teams.some(t => t.league === "ipl" && (t.id === c.id || t.code === c.code)));
      if (!own) return next;
      const other = event.competitors.find(c => c !== own);
      const decided = event.competitors.some(c => c.winner === true || c.winner === "true");
      return { ...next, opponent: other.name, home: own.home === "home", result: decided ? (own.winner === true || own.winner === "true" ? "W" : "L") : undefined };
    });
  }
  if (p.sport === "football") {
    const s = read("season-football-" + p.id);
    // ESPN can answer with a season the profile does not show; the appearances give it away.
    if (s?.minutes && Math.abs((s.appearances ?? 0) - (+p.stats.Appearances || 0)) <= 1) { p.stats = { ...p.stats, ...footballSeason(p, s) }; count("football season depth"); }
    else if (s) count("football season skipped");
  }
  if (p.sport === "basketball" && p.stats.Games) {
    const s = read("season-basketball-" + p.id);
    if (s?.gamesPlayed && Math.abs(s.gamesPlayed - p.stats.Games) <= 1) { p.stats = { ...p.stats, ...basketballSeason(s) }; count("nba season depth"); }
    else if (s) count("nba season skipped");
  }
  if (p.sport === "cricket" && p.stats.Runs) {
    const log = p.matches.filter(m => m.league === "ipl" && m.line);
    const total = key => log.reduce((n, m) => n + (m.line[key] ?? 0), 0);
    const outs = log.filter(m => m.line.Runs !== undefined && !m.line["Not out"]).length;
    const batted = log.filter(m => m.line.Runs !== undefined), bowled = log.filter(m => m.line.Wickets !== undefined);
    if (batted.length && total("Runs") === +p.stats.Runs) {
      if (outs) p.stats["Batting average"] = (p.stats.Runs / outs).toFixed(1);
      const top = batted.sort((a, b) => b.line.Runs - a.line.Runs || (b.line["Not out"] ?? 0) - (a.line["Not out"] ?? 0))[0].line;
      p.stats["Highest score"] = top.Runs + (top["Not out"] ? "*" : "");
    } else if (batted.length) count("ipl runs do not add up");
    if (bowled.length && total("Wickets") === +p.stats.Wickets) {
      const top = bowled.sort((a, b) => b.line.Wickets - a.line.Wickets || a.line.Conceded - b.line.Conceded)[0].line;
      if (+p.stats.Wickets) Object.assign(p.stats, { "Best bowling": top.Wickets + "/" + top.Conceded, "Bowling average": (p.stats.Conceded / p.stats.Wickets).toFixed(1) });
    } else if (bowled.length) count("ipl wickets do not add up");
    if (+p.stats["Balls bowled"]) Object.assign(p.stats, { Overs: Math.floor(p.stats["Balls bowled"] / 6) + (p.stats["Balls bowled"] % 6 ? "." + p.stats["Balls bowled"] % 6 : ""), "Dot ball %": percent(+p.stats["Dot balls"], +p.stats["Balls bowled"]) });
  }
  if (p.sport === "motorsport" && p.teams[0]?.league === "f1") formula1(p);
  if (p.sport === "football" || p.sport === "basketball") {
    const career = careerOf(p);
    if (career) careers[p.sport + "/" + p.id] = career;
  }
  // Local reports spoke in capitals; the profile reads in sentence case.
  for (const m of p.matches) {
    const innings = m.summary?.match(/^(\d+) RUNS? · (\d+) BALLS?$/);
    if (innings) m.summary = `${innings[1]} (${plural(innings[2], "ball")})`;
    else if (m.summary && m.summary === m.summary.toUpperCase() && /[A-Z]{4}/.test(m.summary)) m.summary = m.summary.toLowerCase();
  }
  const t = p.teams[0], club = teams[t?.league + t?.id];
  if (club?.color) p.kit = [club.color, club.alt];
  else if (t?.league === "ipl" && iplColors[t.code]) p.kit = iplColors[t.code];
}
const usable = players.filter(p => { if (!p.teams.length) console.log("dropped, no team:", p.name); return p.teams.length; });
usable.sort((a, b) => a.name.localeCompare(b.name, "en"));
writeFileSync(file, "[\n" + usable.map(p => JSON.stringify(p)).join(",\n") + "\n]\n");
writeFileSync("src/mocks/players/career.json", "{\n" + Object.keys(careers).sort().map(k => JSON.stringify(k) + ":" + JSON.stringify(careers[k])).join(",\n") + "\n}\n");
console.log(report, usable.length, "players", Object.keys(careers).length, "careers");
