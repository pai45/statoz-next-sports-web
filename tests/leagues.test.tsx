import test from "node:test";
import assert from "node:assert/strict";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { formOf, inTableOrder, movesOf, placesOf, resultOf, streakOf, tally, type LeagueGame } from "../src/domain/leagues";
import { AuthProvider } from "../src/features/auth/components/auth-provider";
import { LeagueScreen, TeamScreen } from "../src/features/leagues";
import { MatchPlayerScreen } from "../src/features/matches/components/match-player-screen";
import { ballsOf, playerFigures } from "../src/features/matches/match-player";
import { leagueHubById, leagueHubs, leagueTeamByCode } from "../src/mocks/leagues";
import { leaguePageFor, leagueTeamParams, teamPageFor } from "../src/mocks/leagues/pages";
import { matchById, matchDetailFor, sportFixtures } from "../src/mocks/matches";
import { espnPackPlayerParams } from "../src/mocks/matches/espn";
import { playerByPath } from "../src/mocks/players";

const router = { push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {} } as never;
const shell = (node: React.ReactNode, tab = "") => renderToStaticMarkup(<AppRouterContext.Provider value={router}><SearchParamsContext.Provider value={new URLSearchParams(tab && { tab }) as never}><AuthProvider>{node}</AuthProvider></SearchParamsContext.Provider></AppRouterContext.Provider>);
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ");
const tabs = (html: string) => [...html.matchAll(/role="tab" id="(?:league|team)-(\w+)"/g)].map(([, id]) => id);
const teamPaths = new Set(leagueTeamParams.map(({ leagueId, teamId }) => `/leagues/${leagueId}/teams/${teamId}`));

/** Everything a page says is said whole, and everything it links to is there. */
function sound(html: string, page: string) {
  assert.doesNotMatch(text(html), /NaN|undefined|Infinity|\[object|\bnull\b|[Dd]ossier|Who wins\?/, page);
  for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
    if (/^\/leagues\/[^/]+\/teams\//.test(href)) assert.ok(teamPaths.has(href.split("?")[0]), `${page}: ${href}`);
    else if (/^\/players\/\w+\/\w/.test(href)) assert.ok(playerByPath(href), `${page}: ${href}`);
    else if (/^\/matches\/[^/]+$/.test(href)) assert.ok(matchById(href.slice(9)), `${page}: ${href}`);
  }
}

const game = (id: string, home: string, away: string, score?: [number, number], more: Partial<LeagueGame> = {}): LeagueGame => ({ id, at: `2026-08-${id.padStart(2, "0")}T15:00:00Z`, home, away, score, ...more });
const season = [game("1", "a", "b", [2, 0]), game("2", "c", "a", [1, 1]), game("3", "b", "c", [3, 0]), game("4", "a", "c", [0, 1]), game("5", "b", "a")];

test("a table is worked out from its matches, and a cup tie on penalties has a winner", () => {
  const rows = inTableOrder("football", tally("football", ["a", "b", "c"], season));
  // All have a win; a and c have a point more, and a the better margin.
  assert.deepEqual(rows.map(({ team, points, scored, conceded }) => [team, points, scored, conceded]), [["a", 4, 3, 2], ["c", 4, 2, 4], ["b", 3, 3, 2]]);
  assert.deepEqual(tally("football", ["a", "b", "c"], season, "home").map(({ played }) => played), [2, 1, 1]);
  assert.equal(formOf(season, "a").join(""), "WDL");
  assert.equal(streakOf(["L", "W", "W"]), "W2");
  assert.deepEqual(placesOf("football", "a", ["a", "b", "c"], season), [{ game: "1", place: 1 }, { game: "2", place: 1 }, { game: "4", place: 1 }]);
  assert.equal(movesOf("football", ["a", "b", "c"], season, ["a", "c", "b"]).size, 3);
  const shootOut = game("6", "a", "b", [1, 1], { stage: "Final", winner: "away" });
  assert.deepEqual([resultOf(shootOut, "a"), resultOf(shootOut, "b"), resultOf(shootOut, "c")], ["L", "W", undefined]);
  assert.equal(tally("football", ["a"], [shootOut])[0].played, 0, "a final is not in the table");
});

test("the leagues are whole: every side is known, every table adds up, and nothing the app keeps open is told", () => {
  const open = new Set(sportFixtures.filter(({ status }) => status !== "finished").map(({ id }) => id));
  for (const hub of leagueHubs) {
    const teams = new Set(hub.teams.map(({ id }) => id));
    assert.equal(teams.size, hub.teams.length, hub.id);
    for (const one of hub.games) {
      assert.ok(teams.has(one.home) && teams.has(one.away), `${hub.id} ${one.id}`);
      if (open.has(one.id)) assert.equal(one.score, undefined, `${hub.id} ${one.id} is still open here`);
    }
    for (const table of hub.tables) {
      assert.deepEqual(table.rows.map(({ place }) => place), table.rows.map((_, index) => index + 1), `${hub.id} ${table.id}`);
      for (const row of table.rows) { assert.ok(teams.has(row.team)); assert.equal(row.cells.length, hub.columns.length); }
      const main = table.rows.map(({ cells }) => Number(cells.at(-1)));
      assert.deepEqual(main, [...main].sort((a, b) => b - a), `${hub.id} ${table.id} is in order`);
    }
  }
  const epl = leagueHubById("epl")!;
  assert.deepEqual(epl.tables.map(({ id }) => id), ["all", "home", "away"]);
  for (const { team, cells } of epl.tables[0].rows) assert.equal(Number(cells[0]), ["home", "away"].reduce((sum, where) => sum + Number(epl.tables.find(({ id }) => id === where)!.rows.find((row) => row.team === team)!.cells[0]), 0), team);
  assert.deepEqual(["fifa", "ipl", "mls", "wnba"].map((id) => leagueHubById(id)!.champion && leagueHubById(id)!.teams.find((team) => team.id === leagueHubById(id)!.champion)!.name), ["Spain", "Royal Challengers Bengaluru", "Vancouver Whitecaps", "Golden State Valkyries"]);
  assert.equal(leagueTeamByCode("epl", "MNC"), leagueTeamByCode("epl", "MCI"), "a feed's code still finds the side");
});

test("every league page has only the tabs it can fill, and each of them stands", () => {
  const expected: Record<string, string[]> = { epl: ["table", "matches", "stats"], fifa: ["table", "matches", "stats"], t20i: ["matches", "stats"], atp: ["table", "matches"], f1: ["table", "matches", "stats"], nba: ["table", "matches", "stats"] };
  for (const { id, teams } of leagueHubs) {
    const data = leaguePageFor(id)!, first = shell(<LeagueScreen data={data} />), all = tabs(first);
    if (expected[id]) assert.deepEqual(all, expected[id], id);
    for (const tab of all) {
      const html = shell(<LeagueScreen data={data} />, tab);
      sound(html, `${id} ${tab}`);
      assert.match(html, new RegExp(`aria-selected="true"[^>]*id="league-${tab}"|id="league-${tab}"[^>]*aria-selected="true"`));
    }
    if (data.tables.length) for (const row of data.tables[0].rows) assert.ok(text(first).includes(teams.find((team) => team.id === row.team)!.name), `${id} ${row.team}`);
  }
  assert.deepEqual(tabs(shell(<LeagueScreen data={leaguePageFor("epl")!} />, "nonsense")).length, 3);
});

test("every team page stands, and its line ends where the table has the side", () => {
  for (const { leagueId, teamId } of leagueTeamParams) {
    const data = teamPageFor(leagueId, teamId)!, name = `${leagueId} ${data.team.name}`;
    const all = tabs(shell(<TeamScreen data={data} />));
    for (const tab of all.length ? all : [""]) sound(shell(<TeamScreen data={data} />, tab), `${name} ${tab}`);
    if (data.path.length) assert.equal(data.path.at(-1)!.place, data.standing!.place, name);
    for (const { place, label } of data.figures) assert.ok(place! >= 1 && place! <= 48, `${name} ${label}`);
    for (const one of [...data.results, ...data.ahead]) assert.ok(data.teams[one.home] && data.teams[one.away], name);
  }
  assert.ok(teamPageFor("fifa", "esp")!.results.every(({ stage }) => stage), "a World Cup match is in a group or a round, not at home");
  assert.equal(teamPageFor("f1", "5829"), undefined, "a driver has a player page instead");
  assert.equal(teamPageFor("atp", "alcaraz"), undefined);
});

test("Formula 1 has three on every podium, and the race for the title ends on the points in the table", () => {
  const { rounds, race, tables } = leaguePageFor("f1")!;
  assert.ok(rounds!.length >= 12 && rounds!.every(({ podium }) => new Set(podium).size === 3));
  for (const { team, points } of race!.lines) assert.equal(String(points.at(-1)), tables[0].rows.find((row) => row.team === team)!.cells.at(-1));
  const epl = leaguePageFor("epl")!;
  for (const { team, points } of epl.race!.lines) assert.equal(String(points.at(-1)), epl.tables[0].rows.find((row) => row.team === team)!.cells.at(-1));
});

test("one player in one match: three figures, no zeros, and every ball", () => {
  const stat = (label: string, value: string) => ({ label, value });
  const back = { role: "Right Back", stats: [stat("TOTAL GOALS", "0"), stat("GOAL ASSISTS", "1"), stat("TOUCHES", "69"), stat("TOTAL SHOTS", "1"), stat("GOALS CONCEDED", "3"), stat("RED CARDS", "0"), stat("YELLOW CARDS", "1")] };
  assert.deepEqual(playerFigures("football", back), { top: [{ label: "Assists", value: "1" }, { label: "Touches", value: "69" }, { label: "Shots", value: "1" }], rest: [{ label: "Yellow cards", value: "1" }] });
  assert.deepEqual(playerFigures("football", { role: "Goalkeeper", stats: [stat("SAVES", "4"), stat("GOALS CONCEDED", "0"), stat("TOUCHES", "40")] }).top.map(({ value }) => value), ["4", "0", "40"]);
  assert.equal(playerFigures("cricket", { role: "Batter", stats: [stat("RUNS", "0"), stat("BALLS", "1")] }).top.length, 2, "a duck is shown");

  const kohli = matchDetailFor(matchById("1535465")!).scoreboard.players!.find(({ name }) => name === "Virat Kohli")!, [batting, ...others] = ballsOf(kohli);
  const balls = batting.overs.flatMap((over) => over.balls), runs = balls.filter(({ kind }) => ["run", "four", "six"].includes(kind)).reduce((sum, { says }) => sum + Number(says), 0);
  assert.equal(others.length, 0);
  assert.equal(String(runs), kohli.stats.find(({ label }) => label === "RUNS")!.value, "the beads add up to the innings");
  const krunal = ballsOf(matchDetailFor(matchById("1535465")!).scoreboard.players!.find(({ name }) => name === "Krunal Pandya")!);
  assert.deepEqual(krunal.map(({ title }) => title), ["Batting", "Bowling"]);
  assert.equal(krunal[1].overs.length, 4);

  for (const { matchId, playerId } of espnPackPlayerParams) {
    const match = matchById(matchId)!, player = matchDetailFor(match).scoreboard.players!.find(({ id }) => id === playerId)!;
    const html = shell(<MatchPlayerScreen match={match} player={player} profile={Boolean(playerByPath(`/players/${match.sport}/${playerId}`))} />);
    sound(html, `${matchId} ${player.name}`);
    assert.ok(text(html).includes(player.name));
  }
});
