/**
 * The seasons behind the league and team pages: every result, what is still to
 * come, and each table's order, from ESPN's public feeds.
 *
 *   node scripts/sync-league-seasons.mjs [league ...]
 *
 * Writes src/mocks/leagues/seasons.json. Without a name it fetches them all;
 * with one, the others keep what they had. Nothing runs it by itself.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const file = new URL("../src/mocks/leagues/seasons.json", import.meta.url);
const base = "https://site.api.espn.com/apis";
const from = (year, month, count) => Array.from({ length: count }, (_, i) => `${year + Math.floor((month - 1 + i) / 12)}${String(((month - 1 + i) % 12) + 1).padStart(2, "0")}`);

/** Where a league is, which months it runs, and how its table is asked for. */
const leagues = {
  epl: { path: "soccer/eng.1", label: "2026–27", months: from(2026, 8, 10) },
  laliga: { path: "soccer/esp.1", label: "2026–27", months: from(2026, 8, 10) },
  mls: { path: "soccer/usa.1", label: "2026", months: from(2026, 2, 11), season: 2026 },
  fifa: { path: "soccer/fifa.world", label: "2026", months: from(2026, 6, 2), season: 2026 },
  nba: { path: "basketball/nba", label: "2026–27", months: from(2026, 10, 7) },
  wnba: { path: "basketball/wnba", label: "2026", months: from(2026, 5, 6), season: 2026 },
  indy: { path: "racing/irl", label: "2026", months: [] },
};

async function get(url, tries = 3) {
  for (let turn = 1; ; turn++) {
    try {
      const answer = await fetch(url, { signal: AbortSignal.timeout(20_000) });
      if (!answer.ok) throw new Error(`${answer.status} ${url}`);
      return await answer.json();
    } catch (error) {
      if (turn === tries) throw error;
      await new Promise((done) => setTimeout(done, 700 * turn));
    }
  }
}

const figure = (entry, ...names) => entry.stats.find((stat) => names.includes(stat.name) || names.includes(stat.type))?.displayValue;

/** The tables in their official order. What a place is worth is told by ESPN's own note on it. */
async function tables({ path, season }) {
  const body = await get(`${base}/v2/sports/${path}/standings${season ? `?season=${season}` : ""}`);
  const groups = body.children?.length ? body.children : [body];
  return groups.map((group) => {
    const rows = [...group.standings.entries];
    const place = (entry) => Number(figure(entry, "rank", "playoffSeed") ?? 0);
    if (rows.every(place)) rows.sort((a, b) => place(a) - place(b));
    return {
      label: group.name,
      rows: rows.map((entry) => {
        const who = entry.team ?? entry.athlete;
        return { id: String(who.id), name: who.displayName, code: who.abbreviation ?? who.shortName, points: figure(entry, "points", "championshipPts"), note: entry.note?.description };
      }),
    };
  });
}

/** One match as a short list: id, start, home, away, their scores, the stage when it is not the league itself, and who won a level one. */
function game(event, path) {
  const match = event.competitions?.[0];
  const side = (where) => match?.competitors.find((team) => team.homeAway === where);
  const [home, away] = [side("home"), side("away")];
  if (!home || !away || /preseason|all-star/i.test(event.season?.slug ?? "") || /ALLSTAR/i.test(match.type?.abbreviation ?? "")) return null;
  const state = event.status.type;
  if (/CANCELED|POSTPONED|ABANDONED/.test(state.name)) return null;
  const over = state.completed === true, level = over && home.score === away.score;
  // Football's note is about the tie ("win on penalties"), basketball's names the game ("Finals - Game 7").
  const slug = event.season?.slug ?? "", note = match.notes?.[0]?.headline ?? "";
  const stage = /soccer/.test(path) ? (/regular-season|group-stage|^\d{4}/.test(slug) ? 0 : slug.replaceAll("-", " ")) : slug === "regular-season" && !/championship|cup final/i.test(note) ? 0 : note || slug;
  return [event.id, event.date, home.team.id, away.team.id, over ? Number(home.score) : null, over ? Number(away.score) : null, stage, level && home.winner ? "home" : level && away.winner ? "away" : 0];
}

const store = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { leagues: {} };
const asked = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(leagues);
for (const id of asked) {
  const league = leagues[id];
  if (!league) throw new Error(`No league called ${id}. There are: ${Object.keys(leagues).join(", ")}`);
  const [groups, ...months] = await Promise.all([tables(league), ...league.months.map((month) => get(`${base}/site/v2/sports/${league.path}/scoreboard?dates=${month}&limit=900`))]);
  const events = months.flatMap((month) => month.events ?? []);
  const colours = Object.fromEntries(events.flatMap((event) => event.competitions?.[0]?.competitors ?? []).map(({ team }) => [team.id, [team.abbreviation, team.color ?? "", team.alternateColor ?? "", team.displayName]]));
  const games = [...new Map(events.flatMap((event) => { const row = game(event, league.path); return row ? [[row[0], row]] : []; })).values()].sort((a, b) => a[1].localeCompare(b[1]));
  const known = new Set(groups.flatMap(({ rows }) => rows.map((row) => row.id)));
  store.leagues[id] = {
    season: league.label,
    groups,
    colours: Object.fromEntries(Object.entries(colours).filter(([team]) => known.has(team))),
    games: games.filter(([, , home, away]) => known.has(home) && known.has(away)),
  };
  console.log(id, groups.map(({ label, rows }) => `${label} ${rows.length}`).join(", "), "|", store.leagues[id].games.filter((row) => row[4] !== null).length, "played,", store.leagues[id].games.filter((row) => row[4] === null).length, "to come");
}
store.captured = new Date().toISOString().slice(0, 10);
// One game to a line keeps the file easy to compare after the next run.
writeFileSync(file, JSON.stringify(store, null, 1).replace(/\[\n\s+("\d+",[\s\S]*?)\n\s+\]/g, (_, body) => `[${body.replace(/\n\s+/g, " ")}]`) + "\n");
