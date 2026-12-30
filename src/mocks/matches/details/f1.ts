import type { F1ClassificationRow, F1RaceReport, MatchDetailScoreboard } from "@/domain/matches";

import racePackage from "../../snapshots/card-game/f1-italian-gp.json";
import qatarPackage from "../../snapshots/espn/f1-qatar-gp.json";
import abuDhabiPackage from "../../snapshots/espn/f1-abu-dhabi-gp.json";
import bahrainPackage from "../../snapshots/espn/f1-bahrain-2026.json";
import belgianPackage from "../../snapshots/espn/f1-belgian-gp.json";
import dutchPackage from "../../snapshots/espn/f1-dutch-gp.json";

type RawClassification = {
  position: number;
  driverId: string;
  constructor?: string;
  teamColor?: string;
  grid?: number;
  status?: { name?: string; description?: string; laps?: number };
  stats: Record<string, Array<string | number>>;
};

type RacePackage = typeof racePackage;

/** Lap-record holders no longer on the grid, named from ESPN's athlete records. */
const formerDrivers: Record<string, string> = { "4623": "Kevin Magnussen", "293": "Pedro de la Rosa" };

/** Points up to a race, or counting it once it has been run: the feed's own total is the whole season's. */
function standingsAt(pkg: RacePackage, raced: boolean, colorOf: (driverId: string) => string) {
  const codes: string[] = pkg.standings.raceCodes;
  const upTo = codes.indexOf(pkg.race.abbreviation) + (raced ? 1 : 0);
  const counted = new Set(codes.slice(0, upTo));
  return (pkg.standings.drivers as Array<{ driverId: string; name: string; byRace: Record<string, number> }>)
    .map((entry) => ({ driverId: entry.driverId, name: entry.name, color: colorOf(entry.driverId), points: Object.entries(entry.byRace).reduce((total, [code, points]) => total + (counted.has(code) ? points : 0), 0) }))
    .sort((a, b) => b.points - a.points)
    .map((entry, index) => ({ position: index + 1, ...entry }));
}

/** Builds a race report from a card_game F1 package (ESPN data), raced or not. */
export function raceReportFrom(source: unknown, asset: string): F1RaceReport {
  const pkg = source as RacePackage;
  const drivers = pkg.drivers as Record<string, RacePackage["drivers"][keyof RacePackage["drivers"]] | undefined>;
  const constructors = pkg.constructors as Record<string, RacePackage["constructors"][keyof RacePackage["constructors"]] | undefined>;
  const driver = (id: string) => drivers[id];

  function row(raw: unknown): F1ClassificationRow {
    const entry = raw as RawClassification;
    const athlete = driver(String(entry.driverId));
    const team = athlete ? constructors[athlete.constructorId] : undefined;
    const stats = entry.stats;
    return {
      position: entry.position,
      driverId: String(entry.driverId),
      name: athlete?.displayName ?? `Driver ${entry.driverId}`,
      constructor: entry.constructor ?? team?.displayName ?? "—",
      color: `#${entry.teamColor || team?.color || "5cdfff"}`,
      grid: entry.grid ?? entry.position,
      status: entry.status?.description ?? "Classified",
      // ESPN gives a lapped car its laps down rather than a time.
      // A retirement reads DNF with the laps run, not as laps behind the winner.
      gap: entry.status?.name === "STATUS_RETIRED" ? `DNF · ${entry.status.laps ?? 0} LAP${entry.status.laps === 1 ? "" : "S"}`
        : stats.behindTime?.[1] != null ? String(stats.behindTime[1])
        : stats.behindLaps?.[1] != null && Number(stats.behindLaps[1]) > 0 ? `+${stats.behindLaps[1]} LAP${Number(stats.behindLaps[1]) === 1 ? "" : "S"}`
        : String(stats.totalTime?.[1] ?? ""),
      fastestLap: stats.fastestLap?.[1] === undefined ? undefined : String(stats.fastestLap[1]),
      pitStops: stats.pitsTaken?.[0] === undefined ? undefined : Number(stats.pitsTaken[0]),
    };
  }

  const sessions = pkg.sessions.map((session) => ({
    id: String(session.id),
    label: session.type.abbreviation,
    startsAt: session.date,
    classification: (session.classification as unknown[]).map(row),
  }));
  const race = sessions.find((session) => session.label === "Race")?.classification ?? [];
  const qualifying = sessions.find((session) => session.label === "Qual")?.classification
    ?? sessions.find((session) => session.label.toLowerCase().includes("qual"))?.classification
    ?? [];
  const run = sessions.filter((session) => session.classification.length > 0);
  const raceDriverIds = new Set(race.map((entry) => entry.driverId));
  // Before the race, the weekend chart follows the qualifying order instead.
  const field = race.length ? race : qualifying;
  const circuit = pkg.race.circuit;
  const lapRecord = circuit.lapRecord as { time: string; driverId: string };
  return {
    id: pkg.race.id,
    name: pkg.race.name,
    abbreviation: pkg.race.abbreviation,
    season: pkg.race.season,
    circuit: {
      fullName: circuit.fullName,
      asset,
      laps: circuit.laps,
      turns: circuit.turns,
      lengthKm: circuit.lengthKm,
      distanceKm: circuit.distanceKm,
      direction: circuit.direction,
      established: circuit.established,
      lapRecord: lapRecord.time,
      lapRecordDriver: driver(lapRecord.driverId)?.displayName ?? formerDrivers[lapRecord.driverId] ?? "Unknown",
    },
    winner: race[0],
    pole: qualifying[0] ?? (race.length ? race.reduce((best, entry) => entry.grid < best.grid ? entry : best, race[0]) : undefined),
    biggestGain: race.length ? race.reduce((best, entry) => entry.grid - entry.position > best.grid - best.position ? entry : best, race[0]) : undefined,
    race,
    sessions,
    weekendTicks: run.map((session) => session.label === "Race" ? "FIN" : session.label),
    weekendDrivers: field.slice(0, 8).filter((entry) => !race.length || raceDriverIds.has(entry.driverId)).map((entry) => ({
      id: entry.driverId,
      name: entry.name,
      abbreviation: driver(entry.driverId)?.abbreviation ?? entry.name.slice(0, 3).toUpperCase(),
      constructor: entry.constructor,
      color: entry.color,
      positions: run.map((session) => session.classification.find((candidate) => candidate.driverId === entry.driverId)?.position ?? 23),
    })),
    standings: standingsAt(pkg, race.length > 0, (id) => `#${constructors[driver(id)?.constructorId ?? ""]?.color || "5cdfff"}`),
  };
}

export const italianGpReport: F1RaceReport = raceReportFrom(racePackage, "/assets/motorsport/monza-circuit.svg");
export const qatarGpReport: F1RaceReport = raceReportFrom(qatarPackage, "/assets/motorsport/lusail-circuit.svg");
export const abuDhabiGpReport: F1RaceReport = raceReportFrom(abuDhabiPackage, "/assets/motorsport/yas-marina-circuit.svg");
/** The 2027 opener: Bahrain's circuit from ESPN; ESPN has no 2027 sessions yet. */
export const bahrainGp2027Report: F1RaceReport = { ...raceReportFrom(bahrainPackage, "/assets/motorsport/bahrain-circuit.svg"), id: "f1_bahrain_gp_2027", season: 2027, sessions: [], weekendTicks: [], weekendDrivers: [], standings: [] };

/** ESPN event 600057439, behind the catalog's own Belgian GP fixture. */
export const belgianGpReport: F1RaceReport = { ...raceReportFrom(belgianPackage, "/assets/motorsport/spa-circuit.svg"), id: "f1_belgian_gp" };
/** The Dutch weekend is under way in the demo: ESPN's first practice stands in for the running order, the rest is to come. */
export const dutchGpReport: F1RaceReport = { ...raceReportFrom(dutchPackage, "/assets/motorsport/zandvoort-circuit.svg"), id: "f1_dutch_gp" };
const dutchPracticeReport: F1RaceReport = { ...dutchGpReport, id: "f1_dutch_practice" };
/** Every race report a fixture can open, by fixture id. */
export const f1RaceReports: F1RaceReport[] = [belgianGpReport, italianGpReport, qatarGpReport, abuDhabiGpReport, bahrainGp2027Report, dutchGpReport, dutchPracticeReport];

const packages = new Map<string, unknown>([
  [belgianGpReport.id, belgianPackage], [italianGpReport.id, racePackage], [qatarGpReport.id, qatarPackage], [abuDhabiGpReport.id, abuDhabiPackage],
  [bahrainGp2027Report.id, bahrainPackage], [dutchGpReport.id, dutchPackage], [dutchPracticeReport.id, dutchPackage],
]);

/**
 * The rest of an ESPN weekend's scoreboard (facts, sessions, standings, pulse)
 * so its other tabs read the same feed as the race report.
 */
export function f1ScoreboardFor(report: F1RaceReport): Partial<MatchDetailScoreboard> | undefined {
  const pkg = packages.get(report.id) as RacePackage | undefined;
  if (!pkg) return undefined;
  // The weekend's own state: raced, under way (sessions done, race to come), or ahead.
  const status = report.winner ? "finished" : report.sessions.some((session) => session.classification.length > 0) ? "live" : "scheduled";
  const circuit = pkg.race.circuit as RacePackage["race"]["circuit"] & { city?: string; country?: string };
  const lead = report.winner ?? report.pole;
  const ran = report.sessions.filter((session) => session.classification.length > 0);
  const gapOf = (entry: F1ClassificationRow) => entry.gap && entry.gap !== "undefined" ? `  ${entry.gap}` : "";
  const sessionLabel = (label: string) => label === "Qual" ? "QUALIFYING" : label === "Race" ? "RACE" : label.replace(/^FP(\d)$/, "PRACTICE $1");
  return {
    facts: [
      { label: "STATUS", value: status === "finished" ? "CHEQUERED FLAG" : status === "live" ? "RACE WEEKEND" : "UPCOMING" },
      { label: "CIRCUIT", value: report.circuit.fullName },
      { label: "LAPS", value: String(report.circuit.laps) },
      ...(report.sessions.length ? [{ label: "SESSIONS DONE", value: `${ran.length} of ${report.sessions.length}` }] : [{ label: "SCHEDULE", value: "12-14 Mar 2027 (provisional)" }]),
    ],
    intel: {
      competition: "Formula 1",
      season: `FIA Formula One World Championship ${report.season}`,
      venue: [report.circuit.fullName, [circuit.city, circuit.country].filter(Boolean).join(", ")].filter(Boolean).join(" // "),
      facts: [
        { label: "DIRECTION", value: report.circuit.direction },
        { label: "LAP RECORD", value: `${report.circuit.lapRecord} · ${report.circuit.lapRecordDriver}` },
        { label: "ESTABLISHED", value: String(report.circuit.established) },
      ],
      ...(report.winner ? { resultNote: `${report.winner.name} won from P${report.winner.grid}` } : {}),
    },
    sessions: ran.map((session) => ({ label: sessionLabel(session.label), results: session.classification.slice(0, 3).map((entry) => `${entry.position}. ${entry.name}${entry.position > 1 ? gapOf(entry) : ""}`) })),
    driverStandings: report.standings.slice(0, 5).map((entry) => `${entry.name} · ${entry.points}`),
    scoreRows: [
      ...(report.winner ? [{ label: "WINNER", home: report.winner.name, away: report.winner.constructor }] : []),
      ...(report.pole ? [{ label: "POLE", home: report.pole.name, away: report.pole.constructor }] : []),
      { label: "LAPS", home: String(report.circuit.laps), away: `${report.circuit.distanceKm} KM` },
    ],
    stats: [],
    timeline: (report.winner ? report.race.slice(0, 3) : []).map((entry) => ({ minute: `P${entry.position}`, type: "score" as const, player: entry.name, secondary: `${entry.constructor} · from P${entry.grid}` })),
    commentary: ran.map((session) => ({ minute: session.label, text: `${sessionLabel(session.label)}: ${session.classification[0]?.name ?? "—"} ${session.label === "Race" ? "won" : "was fastest"}.` })),
    pulse: {
      value: lead ? (pkg.drivers as Record<string, { abbreviation?: string } | undefined>)[lead.driverId]?.abbreviation ?? lead.name.slice(0, 3).toUpperCase() : String(report.circuit.laps),
      label: report.winner ? "RACE WINNER" : report.pole ? "POLE SITTER" : "LAPS",
      caption: lead ? `${lead.name.toUpperCase()} · ${lead.constructor.toUpperCase()}` : report.circuit.fullName.toUpperCase(),
      side: "gold",
      statusLabel: status === "finished" ? "FULL TIME" : status === "live" ? "RACE WEEKEND" : "PRE-RACE",
      subtitle: `FIA Formula One World Championship ${report.season}`,
      metrics: [
        { label: "LAP", value: `${report.circuit.lengthKm} KM` },
        { label: "TURNS", value: String(report.circuit.turns) },
      ],
    },
  };
}
