import {
  formOf, gamesOf, placesOf, resultOf, sideOf, tally,
  type LeagueBoard, type LeagueEntry, type LeagueFace, type LeagueGame, type LeagueHub, type LeaguePageData, type LeagueRace, type LeagueRound, type PageGame, type TeamFigure, type TeamPageData,
} from "@/domain/leagues";
import type { SportMatch, SportTeam } from "@/domain/matches";
import { playerPath, roleGroup, scoreOf, sortByStat, thousands, type PlayerSummary } from "@/domain/players";
import { raceName } from "@/features/matches/short-names";
import { allMockMatchIds, fixturesForLeague } from "@/mocks/matches";
import { clubOf } from "@/mocks/onboarding/followable-leagues";
import { pickMarketsForLeague } from "@/mocks/picks";
import { allPlayers, directory, leagueBoards, playerByPath, sidePlayers } from "@/mocks/players";

import f1Package from "../snapshots/card-game/f1-italian-gp.json";
import { leagueHubById, leagueHubs } from "./catalog";

/*
 * Build-only: what the league and team pages show, put together from the
 * season, the players and the app's own matches. Kept out of this folder's
 * index, because the players read the leagues.
 */

/** Sides with a page of their own. In tennis and IndyCar a side is one person, and in Formula 1 a driver has a player page. */
const paged = (hub: LeagueHub, team: string) => hub.sport === "motorsport" ? hub.id === "f1" && hub.tables[1].rows.some((row) => row.team === team) : hub.sport !== "tennis";
const teamHref = (hub: LeagueHub, team: string) => `/leagues/${hub.id}/teams/${team}`;
export const leagueTeamParams = leagueHubs.flatMap((hub) => hub.teams.filter((team) => paged(hub, team.id)).map((team) => ({ leagueId: hub.id, teamId: team.id })));

const inApp = new Set(allMockMatchIds);
/** Nobody is at home in a World Cup group: its name says more. */
const groups = new Map(leagueHubs.filter(({ id }) => id === "fifa").flatMap(({ tables, games }) => games.flatMap((game) => {
  const group = game.stage ? undefined : tables.find(({ rows }) => rows.some(({ team }) => team === game.home));
  return group ? [[game.id, group.label] as const] : [];
})));
const onPage = (game: LeagueGame): PageGame => ({ ...game, ...(groups.has(game.id) ? { stage: groups.get(game.id) } : {}), ...(inApp.has(game.id) ? { page: true as const } : {}) });
const latestFirst = (games: readonly LeagueGame[], count: number) => games.filter((game) => game.score).slice(-count).reverse().map(onPage);
const soonestFirst = (games: readonly LeagueGame[], count: number) => games.filter((game) => !game.score).slice(0, count).map(onPage);

/* ---- People ---- */

const faceOf = ({ sport, name, number, image, thumb, kit }: PlayerSummary): LeagueFace => ({ sport, name, number, image, thumb, kit });
const entryOf = (player: PlayerSummary, stat: string, note?: string): LeagueEntry => ({
  name: player.name, note, value: thousands(scoreOf(player, stat) ?? "0"), face: faceOf(player),
  ...(playerByPath(playerPath(player.sport, player.id)) ? { href: playerPath(player.sport, player.id) } : {}),
});
/** What a figure is called on a button. */
const shortStat = (stat: string) => stat.replace(" / game", "").replace("Chances created", "Chances");

/* ---- Sides ---- */

/** Every side with a figure, the best first. `low` is for what is better the lower it is. */
type Ranking = { id: string; label: string; rows: { team: string; value: number; shown: string }[] };
function ranking(id: string, label: string, teams: readonly SportTeam[], valueOf: (team: string) => number | undefined, { low, digits = 0 }: { low?: boolean; digits?: number } = {}): Ranking {
  const rows = teams.flatMap(({ id: team }) => { const value = valueOf(team); return value === undefined || Number.isNaN(value) ? [] : [{ team, value, shown: thousands(value.toFixed(digits)) }]; });
  return { id, label, rows: rows.sort((a, b) => (low ? a.value - b.value : b.value - a.value)) };
}
const longestRun = (games: readonly LeagueGame[], team: string) => Math.max(0, ...formOf(games, team, 999).join("").split(/[DL]+/).map((run) => run.length));

const rankings = new Map<string, Ranking[]>();
function rankingsOf(hub: LeagueHub): Ranking[] {
  if (!rankings.has(hub.id)) rankings.set(hub.id, makeRankings(hub));
  return rankings.get(hub.id)!;
}
function makeRankings(hub: LeagueHub): Ranking[] {
  const { id, sport, teams } = hub;
  // A World Cup is its knock-outs too; elsewhere only the league's own matches count.
  const games = id === "fifa" ? hub.games.map((game) => ({ ...game, stage: undefined })) : hub.games.filter((game) => !game.stage);
  const row = new Map(tally(sport, teams.map((team) => team.id), games).map((one) => [one.team, one]));
  const each = (team: string, of: (one: NonNullable<ReturnType<typeof row.get>>) => number) => { const one = row.get(team); return one?.played ? of(one) : undefined; };
  const people = new Map(teams.map((team) => [team.id, sidePlayers(sport, id, team)]));
  const sum = (stat: string) => (team: string) => { const own = people.get(team)!; return own.length > 10 ? own.reduce((total, player) => total + (Number(scoreOf(player, stat)) || 0), 0) : undefined; };
  const shut = (team: string) => gamesOf(games, team).filter((game) => game.score![sideOf(game, team) === "home" ? 1 : 0] === 0).length;
  const away = (team: string) => games.filter((game) => game.away === team && resultOf(game, team) === "W").length;
  const run = (team: string) => longestRun(games, team);
  const played = games.some((game) => game.score);
  const list = sport === "football" && played ? [
    ranking("goals", "Goals", teams, (team) => each(team, (one) => one.scored)),
    ranking("conceded", "Conceded", teams, (team) => each(team, (one) => one.conceded), { low: true }),
    ranking("sheets", "Clean sheets", teams, shut),
    ranking("run", "Wins in a row", teams, run),
    ranking("shots", "Shots", teams, sum("Shots")),
  ] : sport === "basketball" && played ? [
    ranking("points", "Points", teams, (team) => each(team, (one) => one.scored / one.played), { digits: 1 }),
    ranking("conceded", "Conceded", teams, (team) => each(team, (one) => one.conceded / one.played), { low: true, digits: 1 }),
    ranking("away", "Away wins", teams, away),
    ranking("run", "Wins in a row", teams, run),
  ] : sport === "cricket" && played ? [
    ranking("sixes", "Sixes", teams, sum("Sixes")),
    ranking("wickets", "Wickets", teams, sum("Wickets")),
    ranking("run", "Wins in a row", teams, run),
  ] : id === "f1" ? [
    ranking("wins", "Wins", makersOf(hub), (team) => f1Rounds.filter((round) => makerOf.get(round.podium[0]) === team).length),
    ranking("podiums", "Podiums", makersOf(hub), (team) => f1Rounds.flatMap((round) => round.podium).filter((driver) => makerOf.get(driver) === team).length),
  ] : [];
  return list.filter(({ rows }) => rows.length > 2);
}

/* ---- Formula 1 ---- */

const makerOf = new Map(Object.entries(f1Package.drivers as unknown as Record<string, { constructorId: string }>).map(([id, driver]) => [id, String(driver.constructorId)]));
const makersOf = (hub: LeagueHub) => hub.teams.filter((team) => hub.tables[1]?.rows.some((row) => row.team === team.id));
const raceDone = (name: string) => !fixturesForLeague("f1").some((match) => raceName(match.home.name) === name && match.status !== "finished");

/** The rounds in the official points. There is no result of the one left out of `f1Shown`, so its points join the next. */
const f1Codes = ["AUS", "CHN", "JPN", "MIA", "CAN", "MCO", "BAR", "AUT", "GBR", "BEL", "HUN", "NLD", "ITA"], f1Shown = f1Codes.filter((code) => code !== "NLD");
const f1Points = new Map(f1Package.standings.drivers.map((row) => [String(row.driverId), row.byRace as Record<string, number>]));

/** Each Grand Prix that is over, from what its drivers did. Somebody the feed left off the podium is the one with that place's points. */
const f1Rounds: LeagueRound[] = (() => {
  const rounds = new Map<string, { name: string; at: string; finish: Map<number, string>; points: Record<string, number> }>();
  for (const driver of allPlayers) if (driver.sport === "motorsport") for (const match of driver.matches) {
    if (match.league !== "f1" || !match.line) continue;
    const round = rounds.get(match.id) ?? { name: match.title, at: match.date, finish: new Map<number, string>(), points: {} as Record<string, number> };
    rounds.set(match.id, round);
    const place = Number(match.line.Finish), points = Number(match.line.Points) || 0;
    if (place) round.finish.set(place, driver.id);
    if (points) round.points[driver.id] = points;
  }
  return [...rounds].filter(([, round]) => raceDone(round.name)).sort(([, a], [, b]) => a.at.localeCompare(b.at)).map(([id, { name, finish, points }], index) => {
    const worth = [25, 18, 15], placed = new Set(finish.values()), code = f1Shown[index];
    return { id, code, name, points, podium: [1, 2, 3].flatMap((place) => finish.get(place) ?? [...f1Points.keys()].find((driver) => f1Points.get(driver)![code] === worth[place - 1] && !placed.has(driver)) ?? []) };
  });
})();

/** The championship, race by race. */
const f1Race = (hub: LeagueHub): LeagueRace => ({
  round: "Race", rounds: f1Shown,
  lines: hub.tables[0].rows.slice(0, 5).map(({ team }) => {
    let total = 0;
    return { team, points: f1Codes.flatMap((code) => { total += f1Points.get(team)?.[code] ?? 0; return f1Shown.includes(code) ? [total] : []; }) };
  }),
});

/** The five at the top, match by match. */
function seasonRace(hub: LeagueHub): LeagueRace | undefined {
  if (hub.sport !== "football" || hub.tables[0]?.id !== "all") return undefined;
  const lines = hub.tables[0].rows.slice(0, 5).map(({ team }) => {
    let total = 0;
    return { team, points: gamesOf(hub.games, team).filter((game) => !game.stage).map((game) => (total += { W: 3, D: 1, L: 0 }[resultOf(game, team)!])) };
  });
  const most = Math.max(...lines.map((line) => line.points.length));
  return most > 2 ? { round: "Match", rounds: Array.from({ length: most }, (_, index) => String(index + 1)), lines } : undefined;
}

/* ---- The league page ---- */

const summaryOf = new Map(directory.filter((player) => player.sport === "motorsport").map((player) => [player.id, player]));

export function leaguePageFor(id: string): LeaguePageData | undefined {
  const hub = leagueHubById(id);
  if (!hub) return undefined;
  const { sport, name, season, columns, tables, zones, champion, games } = hub;
  const clubOn = (player: PlayerSummary) => player.teams[0]?.team || player.country;
  const sides = rankingsOf(hub).map(({ id, label, rows }): LeagueBoard => ({ id, label, top: rows.slice(0, 10).map(({ team, shown }) => ({ name: hub.teams.find((one) => one.id === team)!.name, value: shown, team, href: teamHref(hub, team) })) }));
  const players = leagueBoards(sport, id).map(({ stat, top }): LeagueBoard => ({ id: stat, label: shortStat(stat), top: top.map((player) => entryOf(player, stat, clubOn(player))) }));
  const links = Object.fromEntries(hub.teams.flatMap((team) => paged(hub, team.id) ? [[team.id, teamHref(hub, team.id)]] : id === "f1" && playerByPath(playerPath("motorsport", team.id)) ? [[team.id, playerPath("motorsport", team.id)]] : []));
  return {
    id, sport, name, season, columns, tables, zones, champion, links,
    teams: Object.fromEntries(hub.teams.map((team) => [team.id, team])),
    faces: id === "f1" ? Object.fromEntries(hub.tables[0].rows.flatMap(({ team }) => { const face = summaryOf.get(team); return face?.thumb ? [[team, faceOf(face)]] : []; })) : undefined,
    rounds: id === "f1" ? [...f1Rounds].reverse() : undefined,
    results: latestFirst(games, 200), ahead: soonestFirst(games, 60),
    matches: inOrder(fixturesForLeague(id)), markets: pickMarketsForLeague(id),
    players, sides, race: id === "f1" ? f1Race(hub) : seasonRace(hub),
    everyone: players.length || allPlayers.some((player) => player.teams.some((team) => team.league === id)) ? `/players?sport=${sport}&league=${id}` : undefined,
  };
}
const rank = { live: 0, scheduled: 1, finished: 2 };
/** Live, then the next to start, then the latest to end. */
const inOrder = (matches: SportMatch[]) => [...matches].sort((a, b) => rank[a.status] - rank[b.status] || (a.status === "finished" ? b.kickoff.localeCompare(a.kickoff) : a.kickoff.localeCompare(b.kickoff)));

/* ---- The team page ---- */

const keyStats: Partial<Record<LeagueHub["sport"], string[]>> = {
  football: ["Goals", "Assists", "Chances created"], basketball: ["Points / game", "Rebounds / game", "Assists / game"], cricket: ["Runs", "Wickets", "Sixes"], motorsport: ["Points"],
};
const lines: Partial<Record<LeagueHub["sport"], [role: string, label: string][]>> = {
  football: [["Goalkeeper", "Goalkeepers"], ["Defender", "Defenders"], ["Midfielder", "Midfielders"], ["Forward", "Forwards"]],
  cricket: [["Batter", "Batters"], ["Wicketkeeper", "Wicketkeepers"], ["All-rounder", "All-rounders"], ["Bowler", "Bowlers"]],
  basketball: [["Guard", "Guards"], ["Forward", "Forwards"], ["Center", "Centers"]],
};

export function teamPageFor(leagueId: string, teamId: string): TeamPageData | undefined {
  const hub = leagueHubById(leagueId), team = hub?.teams.find((one) => one.id === teamId);
  if (!hub || !team || !paged(hub, teamId)) return undefined;
  const { id, sport, name, season, zones } = hub;
  const own = hub.games.filter((game) => sideOf(game, teamId)), club = clubOf(sport, team);
  const isTeam = (other: Pick<SportTeam, "id" | "name" | "shortName">) => other.id === teamId || other.name === team.name || (club !== undefined && clubOf(sport, other)?.key === club.key);
  const matches = id === "f1" ? [] : inOrder(fixturesForLeague(id).filter((match) => isTeam(match.home) || isTeam(match.away)));
  const table = hub.tables.find((one) => !["home", "away", "drivers"].includes(one.id) && one.rows.some((row) => row.team === teamId)), row = table?.rows.find((one) => one.team === teamId);
  const rivals = (table?.rows ?? []).map((one) => one.team);
  const people = sidePlayers(sport, id, team);
  const top = (stat: string) => sortByStat(people.filter((player) => Number(scoreOf(player, stat)) > 0), stat)[0];
  const drivers = id === "f1" ? sortByStat(people, "Points").filter((player) => scoreOf(player, "Points") !== undefined).slice(0, 2) : undefined;
  // One face for one figure: somebody who leads two is shown for the first, and the next best for the other.
  const shown = new Set<string>();
  const stars = drivers?.map((player) => ({ ...entryOf(player, "Points"), label: "Points" })) ?? (keyStats[sport] ?? []).flatMap((stat) => {
    const star = top(stat);
    if (!star || shown.has(star.id + stat)) return [];
    shown.add(star.id + stat);
    return [{ ...entryOf(star, stat), label: shortStat(stat) }];
  });
  const met = new Set([teamId, ...own.flatMap((game) => [game.home, game.away])]);
  return {
    league: { id, sport, name, season, zones }, team, teams: Object.fromEntries(hub.teams.filter((one) => met.has(one.id)).map((one) => [one.id, one])),
    standing: row && { place: row.place, of: table!.rows.length, ...(hub.tables.length > 1 && table!.id !== "all" && id !== "f1" ? { table: id === "fifa" ? table!.label : `the ${table!.label} Conference` } : {}), zone: row.zone, ...(hub.champion === teamId ? { champion: true as const } : {}) },
    results: latestFirst(own, 120), ahead: soonestFirst(own, 60), matches,
    markets: pickMarketsForLeague(id).filter((market) => matches.some((match) => match.id === market.matchId) || market.outcomes.some((outcome) => isTeam({ id: outcome.id, name: outcome.label, shortName: outcome.label }))),
    path: id === "fifa" || sport === "motorsport" ? [] : pathOf(hub, teamId, rivals, row?.place),
    figures: rankingsOf(hub).flatMap(({ label, rows }): TeamFigure[] => { const found = rows.find((one) => one.team === teamId); return found ? [{ label, value: found.shown, place: 1 + rows.findIndex((one) => one.shown === found.shown) }] : []; }),
    stars,
    squad: squadOf(sport, people),
  };
}
/** After its latest match a side stands where the table has it now. */
function pathOf(hub: LeagueHub, team: string, rivals: string[], now?: number) {
  const path = placesOf(hub.sport, team, rivals, hub.games.filter((game) => rivals.includes(game.home) || rivals.includes(game.away)));
  return path.map((spot, index) => (now && index === path.length - 1 ? { ...spot, place: now } : spot));
}
function squadOf(sport: LeagueHub["sport"], people: PlayerSummary[]): TeamPageData["squad"] {
  const entry = (player: PlayerSummary) => ({ ...entryOf(player, ""), value: player.number ?? "", face: faceOf(player) });
  const groups = (lines[sport] ?? []).map(([role, label]) => ({ label, players: people.filter((player) => roleGroup(sport, player.role) === role) }));
  const placed = new Set(groups.flatMap((group) => group.players)), rest = people.filter((player) => !placed.has(player));
  return [...groups, { label: groups.some((group) => group.players.length) ? "Others" : sport === "motorsport" ? "Drivers" : "Players", players: rest }].filter((group) => group.players.length).map(({ label, players }) => ({ label, players: players.map(entry) }));
}
