#!/usr/bin/env node
/**
 * Builds the fantasy contests in `src/mocks/fantasy/contests/` from real ESPN
 * matches: both team sheets, each player's figures, and a price.
 *
 * Manual, like the match sync:
 *   node scripts/sync-fantasy-contests.mjs [--cache <folder>] [matchId ...]
 *
 * `--cache` keeps the raw responses in a folder and reuses them on a re-run.
 * Points are not worked out here; `src/domain/fantasy/scoring.ts` owns the rules.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const out = join(root, "src/mocks/fantasy/contests");

/**
 * App fixture -> the ESPN match behind it. `home`/`away` guard against a match
 * that ESPN lists the other way round.
 */
const contests = [
  { id: "401879209", league: "eng.1", event: "401879209", home: "TOT", away: "ARS" },
  { id: "epl_liv_mci", league: "eng.1", event: "401879264", home: "LIV", away: "MNC" },
  { id: "epl_tot_avl", league: "eng.1", event: "401879269", home: "TOT", away: "AVL" },
  { id: "401879213", league: "eng.1", event: "401879213", home: "CHE", away: "LIV" },
  { id: "401879318", league: "eng.1", event: "401879318", home: "FUL", away: "CHE" },
  { id: "fifa_fra_eng_result", league: "fifa.world", event: "760516", home: "FRA", away: "ENG" },
  { id: "mls_phi_rbny", league: "usa.1", event: "761665", home: "PHI", away: "RBNY" },
  { id: "mls_ne_tor", league: "usa.1", event: "761666", home: "NE", away: "TOR" },
  { id: "mls_mia_chi", league: "usa.1", event: "761667", home: "MIA", away: "CHI" },
  { id: "mls_clb_nyc", league: "usa.1", event: "761668", home: "CLB", away: "NYC" },
];

const args = process.argv.slice(2);
const cacheAt = args.indexOf("--cache");
const cache = cacheAt >= 0 ? args[cacheAt + 1] : undefined;
const only = args.filter((arg, index) => !arg.startsWith("--") && index !== cacheAt + 1);
if (cache) mkdirSync(cache, { recursive: true });

async function getJson(url, name) {
  const file = cache && join(cache, name);
  if (file && existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch(url, { headers: { "User-Agent": "sports data sync" } });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      const data = await response.json();
      if (file) writeFileSync(file, JSON.stringify(data));
      return data;
    } catch (error) {
      if (attempt >= 4) throw new Error(`${url}: ${error.message}`);
      await new Promise((resolve) => setTimeout(resolve, 900 * attempt));
    }
  }
}

/* ---- positions ----------------------------------------------------------- */

const directory = new Map(
  JSON.parse(readFileSync(join(root, "src/mocks/players/espn.json"), "utf8"))
    .filter((player) => player.sport === "football")
    .map((player) => [player.id, player]),
);

function positionFrom(name) {
  if (/goal/i.test(name)) return "GK";
  if (/defender|back/i.test(name)) return "DEF";
  if (/midfield/i.test(name)) return "MID";
  if (/forward|striker/i.test(name)) return "FWD";
  return undefined;
}

/* ---- prices -------------------------------------------------------------- */

const goalPoints = { GK: 10, DEF: 6, MID: 5, FWD: 4 };
const count = (stats, key) => Number(stats?.[key]) || 0;

/**
 * Points a player has been worth per 90 minutes this season, pulled towards
 * five for anyone who has played little. Mirrors the scoring rules closely
 * enough to rank players; the rounding steps cannot be read from season totals.
 */
function seasonWorth(stats, position) {
  const minutes = count(stats, "Minutes") || count(stats, "Appearances") * 70;
  const games = minutes / 90;
  const total = 2 * games
    + count(stats, "Goals") * goalPoints[position] + count(stats, "Assists") * 3
    + count(stats, "On target") + count(stats, "Chances created")
    + (count(stats, "Tackles") * 0.65 + count(stats, "Interceptions") + count(stats, "Clearances")) / 3 * 0.8
    + count(stats, "Passes completed") / 25 * 0.8
    + count(stats, "Clean sheets") * ({ GK: 4, DEF: 4, MID: 1 }[position] ?? 0)
    + (position === "GK" ? count(stats, "Saves") / 2 * 0.85 : 0)
    - count(stats, "Yellow cards");
  const settle = 4;
  return (total + 5 * settle) / (games + settle);
}

const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;

/**
 * Prices are relative to the match, so 100 credits is the same squeeze in every
 * one: the 22 starters average 9, and a substitute costs less for the risk of
 * not playing.
 */
function priceAll(players) {
  const starters = players.filter((player) => player.starter).map((player) => player.worth);
  const middle = mean(starters);
  const spread = Math.sqrt(mean(starters.map((worth) => (worth - middle) ** 2))) || 1;
  const clamp = (value) => Math.min(12.5, Math.max(5, Math.round(value * 2) / 2));
  for (const player of players) player.price = clamp(9 + ((player.worth - middle) / spread) * 1.4 - (player.starter ? 0 : 1.5));
}

/* ---- one contest --------------------------------------------------------- */

const lineKeys = {
  min: "minutes", g: "totalGoals", a: "goalAssists", sot: "shotsOnTarget", kp: "shotAssists", pass: "accuratePasses",
  tkl: "effectiveTackles", int: "interceptions", clr: "totalClearance", blk: "blockedShots",
  sav: "saves", psv: "penaltyKicksSaved", pms: "penaltyKicksMissed", gc: "goalsConceded",
  yc: "yellowCards", rc: "redCards", og: "ownGoals",
};

async function lineFor(contest, teamId, athlete) {
  const data = await getJson(
    `https://sports.core.api.espn.com/v2/sports/soccer/leagues/${contest.league}/events/${contest.event}/competitions/${contest.event}/competitors/${teamId}/roster/${athlete.id}/statistics/0`,
    `stat-${contest.event}-${athlete.id}.json`,
  );
  const stats = Object.fromEntries((data?.splits?.categories ?? []).flatMap((group) => group.stats ?? []).map((stat) => [stat.name, stat.value]));
  if (!(stats.minutes > 0)) throw new Error(`${contest.id}: no minutes for ${athlete.displayName}`);
  return Object.fromEntries(Object.entries(lineKeys).map(([key, name]) => [key, Math.round(Number(stats[name]) || 0)]).filter(([key, value]) => value || key === "min"));
}

async function build(contest) {
  const summary = await getJson(`https://site.api.espn.com/apis/site/v2/sports/soccer/${contest.league}/summary?event=${contest.event}`, `summary-${contest.event}.json`);
  const competition = summary.header.competitions[0];
  const side = (homeAway) => competition.competitors.find((entry) => entry.homeAway === homeAway);
  const [home, away] = [side("home"), side("away")];
  if (home.team.abbreviation !== contest.home || away.team.abbreviation !== contest.away) {
    throw new Error(`${contest.id}: expected ${contest.home} v ${contest.away}, ESPN has ${home.team.abbreviation} v ${away.team.abbreviation}`);
  }
  if (!competition.status.type.completed) throw new Error(`${contest.id}: not finished yet`);

  const jobs = [["home", home], ["away", away]].flatMap(([key, entry]) => {
    const roster = summary.rosters.find((candidate) => String(candidate.team.id) === String(entry.team.id));
    return roster.roster.map((player) => ({ key, teamId: entry.team.id, player }));
  });
  const players = new Array(jobs.length);
  let next = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (next < jobs.length) {
      const index = next++;
      const { key, teamId, player } = jobs[index];
      const known = directory.get(String(player.athlete.id));
      const position = positionFrom(known?.role ?? "") ?? positionFrom(player.position?.displayName ?? "");
      if (!position) throw new Error(`${contest.id}: no position for ${player.athlete.displayName}`);
      const played = player.starter || (player.stats ?? []).some((stat) => stat.name === "subIns" && Number(stat.value) > 0);
      const stats = known?.stats;
      players[index] = {
        id: String(player.athlete.id),
        name: player.athlete.displayName,
        shortName: player.athlete.shortName || player.athlete.displayName,
        side: key,
        number: String(player.jersey ?? ""),
        position,
        starter: Boolean(player.starter),
        worth: seasonWorth(stats, position),
        season: { games: count(stats, "Appearances"), goals: count(stats, "Goals"), assists: count(stats, "Assists"), cleanSheets: count(stats, "Clean sheets") },
        line: played ? await lineFor(contest, teamId, player.athlete) : null,
      };
    }
  }));
  priceAll(players);
  const starters = players.filter((player) => player.starter);
  if (starters.length !== 22) throw new Error(`${contest.id}: ${starters.length} starters`);
  const kit = (entry) => [entry.team.color ?? "334155", entry.team.alternateColor ?? "ffffff"].map((hex) => `#${hex.toLowerCase()}`);
  const pack = {
    matchId: contest.id,
    source: { provider: "ESPN", event: contest.event },
    playedAt: competition.date,
    score: { home: Number(home.score), away: Number(away.score) },
    kits: { home: kit(home), away: kit(away) },
    players: players.map(({ worth, price, ...player }) => { void worth; return { ...player, price }; }),
  };
  writeFileSync(join(out, `${contest.id}.json`), `${JSON.stringify(pack, null, 1)}\n`);
  const cost = starters.reduce((sum, player) => sum + player.price, 0) / 2;
  console.log(`${contest.id.padEnd(20)} ${contest.home} ${home.score}-${away.score} ${contest.away}  ${players.length} players, average XI ${cost.toFixed(1)} credits, kits ${pack.kits.home[0]} v ${pack.kits.away[0]}`);
}

mkdirSync(out, { recursive: true });
for (const contest of contests.filter((entry) => !only.length || only.includes(entry.id))) await build(contest);

writeFileSync(join(out, "index.ts"), `// Generated by scripts/sync-fantasy-contests.mjs. Do not edit.
${contests.map((contest, index) => `import c${index} from "./${contest.id}.json";`).join("\n")}

export const contestFiles: unknown[] = [${contests.map((_, index) => `c${index}`).join(", ")}];
`);
