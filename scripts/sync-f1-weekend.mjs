/**
 * Writes one Formula 1 weekend from ESPN in the shape the race reports read.
 *
 *   node scripts/sync-f1-weekend.mjs
 *
 * The Dutch weekend is under way in the demo: first practice has been run and
 * the rest is to come, so only that session keeps its classification. The
 * drivers, teams and standings come from the season file the other weekends
 * already share.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const folder = new URL("../src/mocks/snapshots/espn/", import.meta.url);
const api = "https://sports.core.api.espn.com/v2/sports/racing/leagues/f1";
const weekend = { event: "600057441", circuit: "1102", through: "FP1", file: "f1-dutch-gp.json", season: "f1-belgian-gp.json" };

async function getJson(url) {
  const response = await fetch(url.replace(/^http:/, "https:"), { headers: { "User-Agent": "data-sync/1.0" } });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response.json();
}

const idIn = (ref) => ref.match(/\/(\d+)(?:\?|$)/)[1];
const number = (text) => Number.parseFloat(text);

const season = JSON.parse(readFileSync(new URL(weekend.season, folder), "utf8"));
const [event, circuit] = await Promise.all([getJson(`${api}/events/${weekend.event}`), getJson(`${api}/circuits/${weekend.circuit}`)]);
const last = event.competitions.findIndex((session) => session.type.abbreviation === weekend.through);
if (last < 0) throw new Error(`No ${weekend.through} in ${event.name}`);

const drivers = { ...season.drivers };
/** A stand-in who drives one session is not in the season file. */
async function standIn(entry) {
  const athlete = await getJson(entry.athlete.$ref);
  const team = Object.values(season.constructors).find((item) => item.displayName === entry.vehicle.manufacturer);
  drivers[entry.id] = { id: entry.id, fullName: athlete.fullName, displayName: athlete.displayName, shortName: athlete.shortName, abbreviation: athlete.abbreviation, number: entry.vehicle.number, constructorId: team?.id, team: entry.vehicle.manufacturer };
}

async function classification(session) {
  return Promise.all(session.competitors.map(async (entry) => {
    if (!drivers[entry.id]) await standIn(entry);
    const [status, statistics] = await Promise.all([getJson(entry.status.$ref), getJson(entry.statistics.$ref)]);
    const stats = Object.fromEntries(statistics.splits.categories.flatMap((group) => group.stats).map((stat) => [stat.name, [stat.value, stat.displayValue]]));
    return {
      position: entry.order, driverId: entry.id, number: entry.vehicle.number, constructor: entry.vehicle.manufacturer, teamColor: entry.vehicle.teamColor,
      status: { name: status.type.name, description: status.type.description, completed: status.type.completed, laps: status.period }, stats,
    };
  }));
}

const sessions = [];
for (const [index, session] of event.competitions.entries()) {
  sessions.push({
    id: session.id, order: index + 1, type: session.type, date: session.date, stats: {},
    classification: index <= last ? (await classification(session)).sort((a, b) => a.position - b.position) : [],
  });
}

const pack = {
  generatedAt: new Date().toISOString(),
  source: "espn", sport: season.sport, series: season.series, statDictionary: season.statDictionary,
  race: {
    id: event.id, name: event.name, shortName: event.shortName, abbreviation: event.abbreviation, season: season.race.season, seasonType: season.race.seasonType, startDate: event.date, endDate: event.endDate,
    links: { results: `https://www.espn.com/f1/results/_/id/${event.id}` },
    circuit: {
      id: circuit.id, fullName: circuit.fullName, city: circuit.address.city, country: circuit.address.country, type: "Track",
      lengthKm: number(circuit.length), distanceKm: number(circuit.distance), laps: circuit.laps, turns: circuit.turns, direction: circuit.direction, established: circuit.established,
      lapRecord: { driverId: idIn(circuit.fastestLapDriver.$ref), time: circuit.fastestLapTime, year: circuit.fastestLapYear },
    },
  },
  drivers, constructors: season.constructors, sessions, standings: season.standings,
};
writeFileSync(new URL(weekend.file, folder), `${JSON.stringify(pack)}\n`);
console.log(`wrote ${fileURLToPath(new URL(weekend.file, folder))}: ${sessions.map((session) => `${session.type.abbreviation} ${session.classification.length}`).join(", ")}`);
for (const row of sessions[last].classification.slice(0, 4)) console.log(row.position, drivers[row.driverId].displayName, row.constructor, JSON.stringify(row.stats).slice(0, 200), JSON.stringify(row.status));
