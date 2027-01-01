import { inTableOrder, formOf, movesOf, streakOf, tally, type LeagueColumn, type LeagueGame, type LeagueHub, type LeagueTable, type LeagueZone, type Tally } from "@/domain/leagues";
import { crestForSport, type SportTeam } from "@/domain/matches";
import { competitionNames, normalizeName } from "@/domain/players";
import type { Sport } from "@/domain/sports";
import { teamPaletteRegistry } from "@/mocks/identity/team-palettes.generated";
import { sportFixtures } from "@/mocks/matches";
import { clubOf } from "@/mocks/onboarding/followable-leagues";

import cricketPackage from "../snapshots/card-game/cricket-league-stats.json";
import f1Package from "../snapshots/card-game/f1-italian-gp.json";
import seasons from "./seasons.json";
import { seeds, type TeamSeed } from "./seeds";

/** Dark letters on a pale crest, such as Leeds United's. */
export function withInk(team: SportTeam): SportTeam {
  const [r, g, b] = team.color.slice(1).match(/../g)?.map((part) => parseInt(part, 16)) ?? [0, 0, 0];
  return (team.badgeTextColor ?? "#ffffff") === "#ffffff" && r * 0.299 + g * 0.587 + b * 0.114 > 165 ? { ...team, badgeTextColor: "#081019" } : team;
}
const seeded = (sport: Sport, [id, name, shortName, color, secondaryColor, badgeTextColor]: TeamSeed): SportTeam => withInk({ id, name, shortName, color, secondaryColor, badgeTextColor: badgeTextColor ?? "#ffffff", crest: crestForSport(sport) });

/** A side wears here what it wears on its tickets in Matches, or else the colours of the crest you can follow it by. */
function dressed(sport: Sport, team: SportTeam): SportTeam {
  const kit = teamPaletteRegistry.find((one) => one.sport === sport && one.name === team.name), club = kit ? undefined : clubOf(sport, team);
  if (kit) return { ...team, ...(sport === "football" ? { shortName: kit.abbreviation } : {}), color: kit.primaryColor.toLowerCase(), secondaryColor: kit.secondaryColor.toLowerCase(), badgeTextColor: kit.textColor };
  return club ? withInk({ ...team, color: club.color, secondaryColor: club.color2, badgeTextColor: "#ffffff" }) : team;
}
/** What the feeds call a side we write another way: MNC is our MCI. */
const fedCodes = new Map<string, string>();

/** A match the app shows as live or still to come: its real result would give the game away. */
const open = new Set(sportFixtures.filter((match) => match.status !== "finished").map((match) => match.id));

const columnsBySport: Record<"football" | "basketball" | "cricket", LeagueColumn[]> = {
  football: [{ id: "played", label: "P", name: "Played" }, { id: "won", label: "W", name: "Won", wide: true }, { id: "drawn", label: "D", name: "Drawn", wide: true }, { id: "lost", label: "L", name: "Lost", wide: true }, { id: "gap", label: "GD", name: "Goal difference" }, { id: "points", label: "Pts", name: "Points" }],
  basketball: [{ id: "won", label: "W", name: "Won" }, { id: "lost", label: "L", name: "Lost" }, { id: "behind", label: "GB", name: "Games behind the leader", wide: true }, { id: "streak", label: "Run", name: "Results in a row", wide: true }, { id: "share", label: "Win %", name: "Share of games won" }],
  cricket: [{ id: "played", label: "P", name: "Played" }, { id: "won", label: "W", name: "Won", wide: true }, { id: "lost", label: "L", name: "Lost", wide: true }, { id: "rate", label: "NRR", name: "Net run rate" }, { id: "points", label: "Pts", name: "Points" }],
};
const signed = (value: number, digits = 0) => (value > 0 ? "+" : value < 0 ? "−" : "") + Math.abs(value).toFixed(digits);
function cellsOf(sport: keyof typeof columnsBySport, row: Tally, leader: Tally, games: LeagueGame[]): string[] {
  const figures: Record<string, string> = {
    played: String(row.played), won: String(row.won), drawn: String(row.drawn), lost: String(row.lost), points: String(row.points),
    gap: signed(row.scored - row.conceded), rate: signed(row.rate, 2),
    behind: row === leader ? "–" : String((leader.won - row.won + row.lost - leader.lost) / 2),
    streak: sport === "basketball" ? streakOf(formOf(games, row.team, 99)) : "",
    share: row.played ? ((100 * row.won) / row.played).toFixed(1) : "–",
  };
  return columnsBySport[sport].map(({ id }) => figures[id]);
}

type Row = { id: string; name: string; code: string; points?: string; note?: string };
type Feed = { season: string; groups: { label: string; rows: Row[] }[]; colours: Record<string, string[]>; games: [string, string, string, string, number | null, number | null, string | 0, string | 0][] };
const feeds = seasons.leagues as unknown as Record<string, Feed>;

/** What ESPN's note on a place comes down to. */
const zoneOf = (note = ""): LeagueZone | undefined =>
  /champions league/i.test(note) ? { label: "Champions League", tone: "first" }
  : /europa league/i.test(note) ? { label: "Europa League", tone: "second" }
  : /conference league/i.test(note) ? { label: "Conference League", tone: "third" }
  : /relegation/i.test(note) ? { label: "Relegation", tone: "down" }
  : /round one/i.test(note) ? { label: "Playoffs", tone: "first" }
  : /wild card/i.test(note) ? { label: "Wild card", tone: "second" } : undefined;
const places: Record<string, { zones: LeagueZone[]; zone: (place: number) => number | undefined }> = {
  nba: { zones: [{ label: "Playoffs", tone: "first" }, { label: "Play-in", tone: "second" }], zone: (place) => (place <= 6 ? 0 : place <= 10 ? 1 : undefined) },
  ipl: { zones: [{ label: "Playoffs", tone: "first" }], zone: (place) => (place <= 4 ? 0 : undefined) },
};
/** Leagues whose place is worth something only through what came after it: who played on. */
const playedOn: Record<string, string> = { fifa: "Through", wnba: "Playoffs" };

type Build = { id: string; sport: "football" | "basketball" | "cricket"; fullName: string; shortCode: string; season: string; teams: SportTeam[]; groups: { label: string; rows: { id: string; note?: string }[] }[]; games: LeagueGame[]; over?: boolean; /** A result is held back here, so the official order of two level sides may already tell it. */ held?: boolean };

/** A league with its results: the tables are worked out from them, in the official order where sides are level. */
function seasonHub({ id, sport, fullName, shortCode, season, teams, groups, games, over, held }: Build): LeagueHub {
  const everyone = groups.flatMap(({ rows }) => rows.map((row) => row.id));
  // While a season runs a note belongs to the place; afterwards to the side that earned it.
  const notes = new Map(groups.flatMap(({ rows }) => rows.map((row, index) => [over ? row.id : String(index + 1), zoneOf(row.note)])));
  const onward = new Set(playedOn[id] ? games.filter((game) => game.stage && !/cup champ/i.test(game.stage)).flatMap((game) => [game.home, game.away]) : []);
  const zones: LeagueZone[] = places[id]?.zones ?? (playedOn[id] ? [{ label: playedOn[id], tone: "first" }] : [...new Map([...notes.values()].flatMap((zone) => (zone ? [[zone.label, zone]] : []))).values()]);
  const zoneFor = (team: string, place: number) => places[id]?.zone(place) ?? (onward.has(team) ? 0 : zones.findIndex((zone) => zone.label === notes.get(over ? team : String(place))?.label));
  const table = (label: string, official: string[], where?: "home" | "away"): LeagueTable => {
    const all = tally(sport, everyone, games, where).filter((row) => official.includes(row.team)), rows = inTableOrder(sport, all, where || (held && sport === "football") ? [] : official);
    const moves = where || over ? undefined : movesOf(sport, official, games, rows.map((row) => row.team));
    return {
      id: where ?? label.toLowerCase(), label: where ? where.replace(/^./, (letter) => letter.toUpperCase()) : label,
      rows: rows.map((row, index) => {
        const zone = where ? -1 : zoneFor(row.team, index + 1);
        return { team: row.team, place: index + 1, cells: cellsOf(sport, row, rows[0], games), form: formOf(where ? games.filter((game) => game[where] === row.team) : games.filter((game) => !game.stage), row.team), ...(moves?.get(row.team) ? { move: moves.get(row.team) } : {}), ...(zone >= 0 ? { zone } : {}) };
      }),
    };
  };
  const short = (label: string) => label.replace(/ Conference$/, "");
  const tables = groups.length > 1 ? groups.map(({ label, rows }) => table(short(label), rows.map((row) => row.id))) : [table("All", everyone), ...(sport === "football" ? [table("", everyone, "home"), table("", everyone, "away")] : [])];
  const last = games.findLast((game) => game.stage && game.score);
  const champion = over && last ? (last.winner === "away" || (!last.winner && last.score![1] > last.score![0]) ? last.away : last.home) : undefined;
  return { id, sport, name: competitionNames[id] ?? fullName, fullName, shortCode, season, teams, columns: columnsBySport[sport], tables, zones, games, champion };
}

/** A league from ESPN's season feed. `own` are the names and colours we already had for its sides. */
function fedHub(id: string, sport: "football" | "basketball", fullName: string, shortCode: string, own: readonly TeamSeed[] = []): LeagueHub {
  const feed = feeds[id], rows = feed.groups.flatMap((group) => group.rows);
  const seedFor = (row: Row) => own.find(([, name]) => normalizeName(name) === normalizeName(row.name)) ?? own.find(([, name, code]) => code === row.code || normalizeName(row.name).startsWith(normalizeName(name)));
  const taken = new Map(rows.map((row) => [row.id, own.length ? seedFor(row)?.[0] ?? row.code.toLowerCase() : row.id]));
  const teams = rows.map((row): SportTeam => {
    const seed = own.length ? seedFor(row) : undefined, [, color = "", trim = ""] = feed.colours[row.id] ?? [];
    return seed ? { ...seeded(sport, seed), name: row.name } : dressed(sport, withInk({ id: taken.get(row.id)!, name: row.name, shortName: row.code, color: `#${color || "3b4a66"}`.toLowerCase(), secondaryColor: `#${trim || "0f172b"}`.toLowerCase(), badgeTextColor: "#ffffff", crest: crestForSport(sport) }));
  });
  rows.forEach((row, index) => fedCodes.set(`${id}/${row.code}`, teams[index].id));
  const games = feed.games.map(([game, at, home, away, one, two, stage, winner]): LeagueGame => ({
    id: game, at, home: taken.get(home)!, away: taken.get(away)!,
    ...(one !== null && two !== null && !open.has(game) ? { score: [one, two] as [number, number] } : {}),
    ...(stage ? { stage: stageName(stage) } : {}),
    ...(winner ? { winner: winner as "home" | "away" } : {}),
  }));
  return seasonHub({ id, sport, fullName, shortCode, season: feed.season, teams, groups: feed.groups.map(({ label, rows: own }) => ({ label, rows: own.map((row) => ({ id: taken.get(row.id)!, note: row.note })) })), games, over: games.every((game) => game.score), held: feed.games.some(([game, , , , one]) => one !== null && open.has(game)) });
}
/** "eastern conference playoffs   wild card" is the East wild card, and "WNBA Finals - Game 7" is Finals game 7. */
function stageName(stage: string): string {
  const plain = stage.replace(/^WNBA (?=Finals|Semi)/, "").replace(/(east|west)ern conference playoffs\s+/i, "$1 ").replace(" - Game ", " game ").replace(/\s+/g, " ").replace("3rd place match", "third place").replace("mls cup", "MLS Cup").replace(" Championship", "");
  return plain.replace(/^./, (letter) => letter.toUpperCase());
}

/** 15.4 overs are 94 balls. A side that is all out is charged with all twenty. */
function innings(written: string): { runs: number; balls: number } {
  const [, runs, , wickets, overs, rest] = /^(\d+)(\/(\d+))?(?: \((\d+)(?:\.(\d))?\/\d+ ov)?/.exec(written) ?? [];
  return { runs: Number(runs), balls: wickets === undefined || wickets === "10" || overs === undefined ? 120 : Number(overs) * 6 + Number(rest ?? 0) };
}
const knockouts = ["Qualifier 1", "Eliminator", "Qualifier 2", "Final"];
function iplHub(): LeagueHub {
  const league = cricketPackage.leagues[0] as unknown as {
    name: string; abbreviation: string; seasonYear: number; teams: { id: string; displayName: string; abbreviation: string }[]; standings: { teamId: string; rank: number; matchPoints: number; matchesPlayed: number; matchesWon: number; matchesLost: number; netrr: number }[];
    fixtures: { id: string; kickoff: string; homeTeamId: string; awayTeamId: string; homeScore: string; awayScore: string }[];
  };
  const teams = league.teams.map((team): SportTeam => {
    const own = seeds.ipl.find(([, name, code]) => code === team.abbreviation || normalizeName(name) === normalizeName(team.displayName));
    return own ? dressed("cricket", { ...seeded("cricket", own), id: String(team.id), name: team.displayName, shortName: team.abbreviation }) : withInk({ id: String(team.id), name: team.displayName, shortName: team.abbreviation, color: "#3b4a66", badgeTextColor: "#ffffff", crest: "bats" });
  });
  const fixtures = [...league.fixtures].sort((a, b) => a.kickoff.localeCompare(b.kickoff)), counted = fixtures.length - knockouts.length;
  const games = fixtures.map((match, index): LeagueGame => {
    const [home, away] = [innings(match.homeScore), innings(match.awayScore)], none = [match.homeScore, match.awayScore].some((score) => !/^\d/.test(score ?? ""));
    return {
      id: String(match.id), at: match.kickoff, home: String(match.homeTeamId), away: String(match.awayTeamId),
      score: none ? [0, 0] : [home.runs, away.runs], written: none ? ["–", "–"] : [match.homeScore.replace(/ \(.*/, ""), match.awayScore.replace(/ \(.*/, "")], balls: [home.balls, away.balls],
      ...(none ? { winner: "none" as const } : {}), ...(index >= counted ? { stage: knockouts[index - counted] } : {}),
    };
  });
  const hub = seasonHub({ id: "ipl", sport: "cricket", fullName: league.name, shortCode: league.abbreviation, season: String(league.seasonYear), teams, groups: [{ label: "All", rows: league.standings.map((row) => ({ id: String(row.teamId) })) }], games, over: true });
  // The official figures. Rain can change a target, which the scores alone do not show.
  const official = new Map(league.standings.map((row) => [String(row.teamId), row]));
  return {
    ...hub,
    tables: hub.tables.map((table) => ({
      ...table,
      rows: [...official].map(([team, row], index) => ({ ...table.rows.find((own) => own.team === team)!, place: index + 1, zone: index < 4 ? 0 : undefined, cells: [row.matchesPlayed, row.matchesWon, row.matchesLost, signed(row.netrr, 2), row.matchPoints].map(String) })),
    })),
  };
}

const gapTable: LeagueColumn[] = [{ id: "gap", label: "Gap", name: "Points behind the leader" }, { id: "points", label: "Pts", name: "Points" }];
const gapRows = (rows: { team: string; points: number }[]) => rows.map(({ team, points }, index) => ({ team, place: index + 1, cells: [index ? signed(points - rows[0].points) : "–", String(points)] }));

function f1Hub(): LeagueHub {
  const makers = f1Package.constructors as Record<string, { id: string; displayName: string; name: string; color?: string }>;
  const drivers = f1Package.drivers as unknown as Record<string, { displayName: string; abbreviation: string; constructorId: string }>;
  const side = (id: string, name: string, shortName: string, color = "3b4a66"): SportTeam => withInk({ id, name, shortName, color: `#${color.replace("#", "")}`, secondaryColor: "#0f172b", badgeTextColor: "#ffffff", crest: "octagon" });
  const own = Object.values(makers), standings = f1Package.standings;
  const makerOf = (id: string) => own.find((maker) => String(maker.id) === String(drivers[id]?.constructorId));
  return {
    id: "f1", sport: "motorsport", name: "Formula 1", fullName: "Formula 1 World Championship", shortCode: "F1", season: String(standings.season),
    teams: [
      ...standings.drivers.map((row) => side(String(row.driverId), row.name, drivers[row.driverId]?.abbreviation ?? row.name.slice(0, 3).toUpperCase(), makerOf(String(row.driverId))?.color)),
      ...standings.constructors.flatMap((row) => { const maker = own.find((one) => String(one.id) === String(row.constructorId)); return maker ? [side(String(maker.id), maker.displayName, maker.name, maker.color)] : []; }),
    ],
    columns: gapTable, zones: [], games: [],
    tables: [
      { id: "drivers", label: "Drivers", rows: gapRows(standings.drivers.map((row) => ({ team: String(row.driverId), points: row.points }))) },
      { id: "teams", label: "Teams", rows: gapRows(standings.constructors.map((row) => ({ team: String(row.constructorId), points: row.points }))) },
    ],
  };
}
function indyHub(): LeagueHub {
  const { season, groups: [{ rows }] } = feeds.indy;
  const teams = rows.map((row) => {
    const own = seeds.indy.find(([, name]) => normalizeName(name) === normalizeName(row.name));
    return own ? { ...seeded("motorsport", own), name: row.name } : seeded("motorsport", [normalizeName(row.name).replace(/\W+/g, "-"), row.name, /^[A-Z]{3}$/.test(row.code) ? row.code : row.name.split(" ").at(-1)!.slice(0, 3).toUpperCase(), "#3b4a66", "#8494ad"]);
  });
  return { id: "indy", sport: "motorsport", name: "IndyCar", fullName: "IndyCar Series", shortCode: "INDY", season, teams, columns: gapTable, zones: [], games: [], tables: [{ id: "all", label: "Drivers", rows: gapRows(rows.map((row, index) => ({ team: teams[index].id, points: Number(row.points) }))) }] };
}

/** Tennis is as it was: made-up seasons in the order of the seeds. */
function tennisHub(id: string, name: string, shortCode: string, own: readonly TeamSeed[]): LeagueHub {
  const rows = own.map(([team], index) => { const won = Math.max(18, 38 - index); return { team, place: index + 1, cells: ["42", String(won), String(42 - won), String(Math.max(850, 10125 - index * 675))] }; });
  return {
    id, sport: "tennis", name, fullName: name, shortCode, season: "2026", teams: own.map((seed) => seeded("tennis", seed)), zones: [], games: [],
    columns: [{ id: "played", label: "P", name: "Played", wide: true }, { id: "won", label: "W", name: "Won" }, { id: "lost", label: "L", name: "Lost" }, { id: "points", label: "Pts", name: "Points" }],
    tables: [{ id: "all", label: "All", rows }],
  };
}

export const leagueHubs: LeagueHub[] = [
  fedHub("epl", "football", "English Premier League", "EPL"),
  fedHub("laliga", "football", "Spanish La Liga", "LAL"),
  fedHub("mls", "football", "Major League Soccer", "MLS", seeds.mls),
  fedHub("fifa", "football", "FIFA World Cup", "FIFA", seeds.fifa),
  iplHub(),
  { id: "t20i", sport: "cricket", name: "T20 Internationals", fullName: "International T20", shortCode: "T20I", season: "2026", teams: seeds.t20i.map((seed) => seeded("cricket", seed)), columns: [], tables: [], zones: [], games: [] },
  fedHub("nba", "basketball", "National Basketball Association", "NBA"),
  fedHub("wnba", "basketball", "Women’s National Basketball Association", "WNBA", seeds.wnba),
  tennisHub("wimbledon", "Wimbledon", "WIM", seeds.tennis),
  tennisHub("atp", "ATP Tour", "ATP", seeds.tennis),
  tennisHub("wta", "WTA Tour", "WTA", seeds.wta),
  f1Hub(),
  indyHub(),
];

const hubIndex = new Map(leagueHubs.map((hub) => [hub.id, hub]));
export const allLeagueIds = leagueHubs.map((hub) => hub.id);
export const leagueHubById = (id: string): LeagueHub | undefined => hubIndex.get(id);
/** A side by the code a feed knows it under. */
export const leagueTeamByCode = (leagueId: string, code: string): SportTeam | undefined => leagueHubById(leagueId)?.teams.find((team) => team.id === fedCodes.get(`${leagueId}/${code}`) || team.shortName === code);
export const leagueTeamById = (leagueId: string, teamId: string): SportTeam | undefined => leagueHubById(leagueId)?.teams.find((team) => team.id === teamId);
