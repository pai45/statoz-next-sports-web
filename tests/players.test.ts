import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { aboutPlayer, ageOn, arcStats, callName, careerArc, courtShots, gameNotes, heatGrid, inOrder, mainSpots, pitchFilters, pitchShots, seasonTiles, spotPlaces, strongFoot, careerScopes, cricketGroups, cricketScopes, decodePeople, duelGroups, duelHeadline, duelScore, boardsFor, competitionNames, counted, encodePeople, findPlayers, formSeries, leaders, leadingSide, mainBoards, matchColumns, matchFigure, metric, ordinal, playerPath, roleGroup, ratePer90, scoreKeys, scoreOf, searchPlayers, shapeOf, shortDate, sortByStat, sportOfLeague, statGroups, statsOf, tooThin, withScores, type PeopleFile, type RankingsFile, type StatFile } from "../src/domain/players";
import { coercePlayerLists } from "../src/features/players/state/player-list-store";
import { careerFor, dataFiles, iccRanksOf, inClubColours, mapFor, matchUps, openingBoards, players, directory, playerByPath, recordFor, similarPlayers, standingsFor, teamRoster, viewsOf } from "../src/mocks/players";
import { leaguesForQuery, matchesForQuery, teamsForQuery, type SearchDirectory } from "../src/features/matches/match-search";
import { allLeaguePlayerParams, leagueHubById, leagueHubSnapshots, leagueTeamById } from "../src/mocks/leagues";
import { espnPackFiles } from "../src/mocks/snapshots/espn";
import { espnPackPlayerParams, type EspnMatchPack } from "../src/mocks/matches/espn";
import { matchById } from "../src/mocks/matches";
import boxes from "../src/mocks/players/box-ids.json";

test("all ESPN starters and reserves have profiles, even without match totals", () => {
  const counts = { football: 0, cricket: 0, basketball: 0 };
  for (const pack of espnPackFiles as EspnMatchPack[]) {
    const sport = pack.sport;
    if (pack.status === "scheduled" || sport === "tennis" || sport === "motorsport") continue;
    for (const side of [pack.scoreboard.homeLineup, pack.scoreboard.awayLineup]) {
      assert.ok(side);
      for (const player of [...side.players, ...side.substitutes]) {
        assert.ok(player.playerId, player.name);
        const profile = playerByPath(playerPath(sport, player.playerId));
        // A replay of last season's match lines up players who have left since.
        const lastSeason = pack.id === "epl_cfc_new";
        // The directory has only the two WNBA sides of the Mercury report, so these names link nowhere.
        const unlisted = pack.id === "wnba_nyl_lva";
        assert.equal(Boolean(profile), !player.noProfile, player.name);
        assert.ok(profile || lastSeason || unlisted, player.name);
        assert.ok(lastSeason || unlisted || profile!.teams.some(t => t.league === pack.leagueId), player.name);
        counts[sport]++;
      }
    }
  }
  assert.deepEqual(counts, { football: 370, basketball: 129, cricket: 118 });
});

test("one canonical profile per ESPN sport and ID, with local portraits only", () => {
  assert.equal(new Set(players.map(p => playerPath(p.sport,p.id))).size, players.length);
  assert.equal(new Set(players.map(p => p.sport)).size, 5);
  for (const p of players) {
    assert.match(p.id, /^\d+$/);
    assert.ok(p.name && p.teams.length);
    for (const t of p.teams) assert.ok(competitionNames[t.league], t.league);
    if (p.image) assert.ok(existsSync("public"+p.image), p.image);
    for(const field of Object.values({...p.stats,...p.bio})) assert.equal(typeof field, "string");
  }
});

test("search handles accents, clubs, abbreviations and unmatched terms", () => {
  assert.equal(searchPlayers(directory,"mbappe")[0].name,"Kylian Mbappé");
  assert.equal(searchPlayers(directory,"  VIRAT  KOHLI ")[0].id,"253802");
  assert.ok(searchPlayers(directory,"RCB").some(p=>p.id==="253802"));
  assert.ok(searchPlayers(directory,"Manchester City").some(p=>p.name==="Erling Haaland"));
  assert.equal(searchPlayers(directory,"zzzzxyz").length,0);
});

test("team, league leader, season and box score references have valid profiles", () => {
  for (const hub of leagueHubSnapshots) {
    for(const category of hub.leaderCategories) for(const leader of category.leaders) {
      if(leader.playerId) assert.ok(playerByPath(playerPath(hub.sport,leader.playerId)),leader.name);
    }
    if(["epl","laliga","ipl","nba"].includes(hub.id)) {
      for (const group of hub.groups) for (const {competitor:t} of group.rows) {
        assert.ok(teamRoster(hub.id,t.id,t.shortName).length,t.name);
      }
    }
  }
  for(const {leagueId,playerId} of allLeaguePlayerParams) {
    const hub=leagueHubSnapshots.find(h=>h.id===leagueId)!;
    assert.ok(playerByPath(playerPath(hub.sport,playerId)),leagueId+"/"+playerId);
  }
  for(const rows of Object.values(boxes)) for(const id of Object.values(rows)) {
    assert.ok(playerByPath(playerPath("basketball",id)));
  }
});

test("match links resolve in both directions and archived innings stay separate", () => {
  const links=new Set(espnPackPlayerParams.map(r=>r.matchId+"/"+r.playerId));
  for (const {matchId,playerId} of espnPackPlayerParams) {
    const match=matchById(matchId)!;
    assert.ok(playerByPath(playerPath(match.sport,playerId))?.matches.some(m=>m.id===matchId));
  }
  for(const p of players) for(const m of p.matches) {
    if(!m.archive && !m.box) assert.ok(links.has(m.id+"/"+p.id));
    if(m.box) assert.equal(matchById(m.id)?.sport,"basketball");
  }
  const kohli=playerByPath("/players/cricket/253802")!;
  assert.equal(kohli.stats.Runs,"675");
  assert.equal(kohli.matches[0].summary,"75* (42 balls)");
  assert.equal(kohli.matches.length,16);
});


const names = (query: string) => searchPlayers(directory, query).map(p => p.name);
test("search follows how fans type: nicknames, countries, roles, several words and typos", () => {
  for (const [query, name] of [
    ["man city", "Erling Haaland"], ["haaland city", "Erling Haaland"], ["halland", "Erling Haaland"], ["norway", "Erling Haaland"],
    ["kholi", "Virat Kohli"], ["kohli rcb", "Virat Kohli"], ["mbape", "Kylian Mbappé"], ["barca", "Lamine Yamal"],
    ["cr7", "Cristiano Ronaldo"], ["salah", "Mohamed Salah"], ["messi", "Lionel Messi"], ["dhoni", "MS Dhoni"], ["mandhana", "Smriti Mandhana"],
  ]) assert.ok(names(query).includes(name), `${query}: ${names(query).slice(0, 4)}`);
  assert.ok(searchPlayers(directory, "spurs").some(p => p.teams[0].team === "Tottenham Hotspur"));
  assert.ok(searchPlayers(directory, "india").slice(0, 20).every(p => p.country === "India"));
  assert.ok(searchPlayers(directory, "goalkeeper").every(p => /goalkeeper/i.test(p.role!)));
  assert.equal(findPlayers(directory, "halland").fuzzy, true);
  assert.equal(findPlayers(directory, "haaland").fuzzy, false);
});

test("lists open on leaders and never headline a zero", () => {
  assert.ok(directory.slice(0, 12).every(p => p.metric), directory.slice(0, 12).map(p => p.name).join());
  for (const p of directory) if (p.sport === "football" || p.sport === "cricket") assert.notEqual(p.value, "0", p.name);
  assert.deepEqual([...new Set(directory.filter(p => p.sport === "football").map(p => roleGroup(p.sport, p.role)))].sort(), ["Defender", "Forward", "Goalkeeper", "Midfielder"]);
});

test("season logs agree with the totals and never count a bench listing", () => {
  let checked = 0, close = 0;
  for (const p of players) {
    const league = p.teams[0].league;
    if (!["epl", "laliga"].includes(league) || !p.stats.Appearances) continue;
    const log = p.matches.filter(m => m.league === league);
    if (!log.length) continue;
    checked++;
    assert.ok(log.length <= Number(p.stats.Appearances) + 1, p.name);
    if (Math.abs(log.length - Number(p.stats.Appearances)) <= 1) close++;
  }
  assert.ok(checked > 800 && close / checked > .98, `${close}/${checked}`);
  const haaland = playerByPath("/players/football/253989")!;
  assert.deepEqual(haaland.ranks?.[0], { metric: "Goals", place: 1, league: "epl" });
  assert.ok(!haaland.matches.some(m => m.id === "401878753"), "a match shown as live must not reveal its result");
});

test("stat groups drop disciplines a player never took part in", () => {
  const kohli = playerByPath("/players/cricket/253802")!;
  assert.deepEqual(statGroups("cricket", kohli.stats).map(g => g.title), ["Batting", "Fielding"]);
  assert.equal(leadingSide("Goals", "3", "1"), -1);
  assert.equal(leadingSide("Economy", "9.1", "7.2"), 1);
  assert.equal(leadingSide("Goals", undefined, "2"), 0);
  assert.equal(metric("Height", "6' 5\""), "196 cm");
  assert.equal(metric("Weight", "205 lbs"), "93 kg");
  assert.equal(shortDate("2026-05-31"), "31 May");
  assert.equal(ageOn("2000-07-21", new Date(2026, 6, 20)), 25);
  assert.equal(ordinal(11) + ordinal(22), "11th22nd");
});

test("saved player lists survive bad data", () => {
  assert.deepEqual(coercePlayerLists("nope"), { followed: [], recent: [] });
  assert.deepEqual(coercePlayerLists('{"followed":["football/1","football/1","<x>",3]}'), { followed: ["football/1"], recent: [] });
});

const haaland = playerByPath("/players/football/253989")!;
test("standings compare a player with their own position and league", () => {
  const own = standingsFor(haaland)!;
  assert.equal(own.peers, "Premier League forwards");
  assert.equal(own.total.Goals.place, 1);
  assert.equal(own.total.Goals.share, 100);
  assert.equal(own.shape.length, 6);
  assert.equal(ratePer90("Goals", haaland.stats)!.toFixed(2), "0.95");
  assert.equal(ratePer90("Pass %", haaland.stats), undefined);
  let shaped = 0;
  for (const p of players) {
    const s = standingsFor(p);
    if (!s) continue;
    if (s.shape.length) shaped++;
    for (const table of [s.total, s.rate ?? {}]) for (const [stat, v] of Object.entries(table)) {
      assert.ok(v.share >= 0 && v.share <= 100 && v.place >= 0 && v.place <= v.of, p.name + stat);
      assert.ok(v.place || !Number(p.stats[stat]), p.name + stat);
    }
    assert.ok(similarPlayers(p).every(o => o.sport === p.sport && o.id !== p.id && roleGroup(o.sport, o.role) === roleGroup(p.sport, p.role)), p.name);
  }
  assert.ok(shaped > 900, String(shaped));
  const lionel = players.find(p => p.name === "Lionel Messi")!;
  assert.equal(standingsFor(lionel)!.peers, "MLS forwards");
  assert.ok(standingsFor(lionel)!.total.Goals.of > 80, "ranked against the whole of MLS, not only the players with a page");
});

test("leader boards show the league's best and leave small samples out", () => {
  for (const board of [...mainBoards, ...(["football", "basketball", "motorsport"] as const).flatMap(sport => boardsFor(sport)), ...cricketScopes.flatMap(scope => boardsFor("cricket", scope))]) {
    const top = leaders(board.sport === "cricket" ? withScores(directory, "cricket", statFile("cricket-" + board.league), board.league) : directory, board);
    if (board.sport === "cricket" && top.length < 5) { assert.ok(top.length > 2, board.league + board.stat); continue; }
    assert.equal(top.length, 5, board.stat);
    assert.ok(top.every(p => !tooThin(p, board.stat)), board.stat);
    assert.deepEqual(sortByStat(top, board.stat).map(p => p.id), top.map(p => p.id));
  }
  assert.ok(leaders(directory, { sport: "football", league: "epl", stat: "Clean sheets" }).every(p => p.role === "Goalkeeper"));
  const shooters = sortByStat(directory.filter(p => p.teams[0].league === "nba"), "3PT %").slice(0, 10);
  assert.ok(shooters.every(p => Number(scoreOf(p, "Threes / game")) >= 1), shooters.map(p => p.name).join());
});

test("match lines add up to the season and charts skip what never happened", () => {
  // A match the app still shows as live is left out of the log or only partly told, so those players are set aside.
  let checked = 0;
  for (const p of players) {
    if (p.sport !== "football") continue;
    const log = p.matches.filter(m => m.league === p.teams[0].league);
    if (!log.length || log.some(m => !m.archive && !m.line) || Number(p.stats.Appearances) !== log.length) continue;
    for (const stat of p.role === "Goalkeeper" ? ["Saves"] : ["Goals", "Assists", "Shots"]) {
      if (p.stats[stat] === undefined) continue;
      assert.equal(log.reduce((n, m) => n + Number(m.line?.[stat] ?? 0), 0), Number(p.stats[stat]), p.name + " " + stat);
    }
    checked++;
  }
  assert.ok(checked > 900, String(checked));
  const [series] = formSeries("football", haaland.role, haaland.matches);
  assert.equal(series.stat, "Goals");
  assert.ok(series.points[0].match.date < series.points.at(-1)!.match.date);
  const kohli = playerByPath("/players/cricket/253802")!;
  assert.equal(matchFigure("cricket", kohli.matches[0], "Runs"), "75*");
  assert.equal(matchFigure("cricket", kohli.matches[0], "Wickets"), "–");
  assert.equal(matchColumns("football", "Goalkeeper")[0].stat, "Saves");
  assert.equal(counted("1", "Goals") + counted("2", "Goals") + counted("1", "Fouls won"), "GoalGoalsFoul won");
});

test("Formula 1 results match the standings and keep an upcoming race hidden", () => {
  const drivers = players.filter(p => p.sport === "motorsport" && p.stats.Races);
  assert.equal(drivers.length, 22);
  for (const p of drivers) assert.ok(!p.matches.some(m => m.id === "600057441" || m.date > "2026-09-06"), p.name);
  assert.equal(drivers.reduce((n, p) => n + Number(p.stats.Wins), 0), Number(drivers[0].stats.Races));
});

test("careers follow a player across clubs", () => {
  const career = careerFor(haaland)!;
  assert.ok(career.seasons!.some(s => s.team === "Borussia Dortmund"));
  assert.ok(career.competitions!.some(c => c.name.includes("Champions League")));
});

test("season maps agree with the season and stay on the pitch", () => {
  let full = 0, mapped = 0, heated = 0;
  for (const p of players) {
    const map = mapFor(p);
    if (!map) continue;
    const played = new Set(p.matches.map(m => m.id));
    assert.ok(Object.keys(gameNotes(map)).every(id => played.has(id)), p.name + " has a map of a match that is not in the list");
    if (p.sport === "basketball") {
      const shots = courtShots(map);
      assert.ok(shots.every(s => played.has(s.game) && s.x >= 0 && s.x <= 50), p.name);
      continue;
    }
    const shots = pitchShots(map), goals = shots.filter(s => s.outcome === "goal").length;
    assert.ok(shots.every(s => played.has(s.game) && s.x >= 0 && s.x <= 100 && s.y >= 0 && s.y <= 100), p.name);
    assert.ok(goals <= Number(p.stats.Goals ?? 0), `${p.name} ${goals} goals on the map, ${p.stats.Goals} in the season`);
    if (Number(p.stats.Shots)) { mapped++; if (shots.length === Number(p.stats.Shots)) full++; }
    if (map.heat) { heated++; assert.equal(map.heat.length, heatGrid.wide * heatGrid.deep, p.name); assert.ok(map.touches! > 0 && map.over! <= Math.max(1, map.games.length), p.name); }
    assert.ok(mainSpots(map).every(({ spot }) => spotPlaces[spot]), p.name);
    assert.ok(pitchFilters(shots).every(f => f.count < shots.length && shots.filter(f.test).length === f.count), p.name);
  }
  assert.ok(full / mapped > .9 && heated > 850, `${full} of ${mapped} shot maps are complete, ${heated} heat maps`);
  const lionel = players.find(p => p.name === "Lionel Messi")!;
  assert.equal(strongFoot(pitchShots(mapFor(lionel)!)), "Left foot");
  assert.deepEqual(mainSpots(mapFor(lionel)).map(s => s.spot), ["RW", "ST", "AM"]);
});

test("a career reads in order, with clubs, caps and trophies", () => {
  const doncic = recordFor(players.find(p => p.name === "Luka Doncic")!)!;
  assert.deepEqual(doncic.seasons.filter(s => s.season === "2024–25").map(s => s.team), ["Los Angeles Lakers", "Dallas Mavericks"], "newest first, so the club he left comes second");
  assert.deepEqual(inOrder([{ season: "2", team: "C" }, { season: "2", team: "B" }, { season: "1", team: "C" }]).map(r => r.team), ["B", "C", "C"]);
  const lionel = players.find(p => p.name === "Lionel Messi")!, record = recordFor(lionel)!;
  assert.deepEqual(record.clubs.map(c => c.name), ["Inter Miami", "Paris Saint-Germain", "Barcelona"]);
  assert.equal(record.national[0].name, "Argentina");
  assert.match(record.trophies.at(-1)!.team!, /U-?\d\d/, "youth titles come last");
  assert.equal(record.seasons[0].stats.Goals, lionel.stats.Goals, "the table and the page agree on this season");
  const goals = careerArc(record.seasons, arcStats("football", "Forward"))[0];
  assert.equal(goals.stat, "Goals");
  assert.equal(Math.max(...goals.points.map(p => p.value)), 50);
  assert.deepEqual(careerArc(record.seasons.slice(0, 2), ["Goals"]), [], "two seasons are not a line");
  for (const p of players) for (const shelf of recordFor(p)?.trophies ?? []) assert.ok(shelf.won.length && shelf.won.every(w => w.name && w.seasons.length), p.name);
});

test("season tiles and the summary suit the position", () => {
  const raya = players.find(p => p.name === "David Raya")!, haaland = players.find(p => p.name === "Erling Haaland")!;
  assert.deepEqual(seasonTiles("football", haaland.role, haaland.stats).map(t => t.label), ["Goals", "Assists", "Started", "Matches", "Minutes", "Shots", "Yellow cards", "Red cards"]);
  assert.equal(seasonTiles("football", raya.role, raya.stats)[0].label, "Clean sheets");
  assert.match(aboutPlayer(raya, { season: raya.season, stats: raya.stats })[1], /clean sheets? and \d+ saves? in \d+ match/);
  for (const p of players) {
    const text = aboutPlayer(p, { season: p.season, record: recordFor(p), career: careerFor(p), stats: p.stats }).join(" ");
    assert.doesNotMatch(text, /undefined|NaN|classs| a (8|18|NBA)|(?<![\d.])1 (goals|assists|matches|saves|trophies)\b/, p.name + ": " + text);
  }
});

test("crest letters stay readable on pale club colours", () => {
  const crest = (color: string, badgeTextColor?: string) => inClubColours("epl", { id: "x", name: "X", shortName: "X", color, badgeTextColor }).badgeTextColor;
  assert.equal(crest("#ffffff", "#ffffff"), "#081019");
  assert.equal(crest("#ffff00"), "#081019");
  assert.equal(crest("#99c5ea", "#132257"), "#132257", "a colour chosen for the club is kept");
  assert.equal(crest("#ef0107", "#ffffff"), "#ffffff");
});

test("a comparison names the right leader, in totals and per 90 minutes", () => {
  const mbappe = playerByPath("/players/football/231388")!, saliba = playerByPath("/players/football/277385")!, raya = playerByPath("/players/football/196176")!;
  const all = (per90 = false) => duelGroups("football", haaland, mbappe, per90).flatMap(g => g.rows);
  const row = (stat: string, per90 = false) => all(per90).find(r => r.stat === stat)!;
  assert.deepEqual(row("Goals"), { stat: "Goals", left: haaland.stats.Goals, right: mbappe.stats.Goals, lead: leadingSide("Goals", haaland.stats.Goals, mbappe.stats.Goals), reach: [100 * 16 / 17, 100] });
  assert.equal(row("Goals", true).left, ratePer90("Goals", haaland.stats)!.toFixed(2));
  assert.deepEqual(row("Pass %", true), row("Pass %"), "a percentage does not change per 90");
  assert.equal(row("Pass %").reach![0], Number(haaland.stats["Pass %"]), "a percentage is drawn out of 100");
  assert.equal(row("Minutes", true), undefined);
  assert.equal(row("Big chances missed").lead, -1, "fewer missed chances is better");
  assert.equal(duelHeadline("football", haaland, mbappe).length, 6);
  // Different roles each bring their own figures, and one side may have none.
  const mixed = duelHeadline("football", raya, saliba).map(r => r.stat);
  assert.ok(mixed.includes("Clean sheets") && mixed.includes("Goals"), mixed.join());
  assert.ok(duelGroups("football", raya, saliba).some(g => g.title === "Goalkeeping"));
  for (const sport of ["football", "cricket", "basketball", "motorsport"] as const) {
    const list = players.filter(p => p.sport === sport && Object.keys(p.stats).length > 2).slice(0, 40);
    for (const p of list) for (const r of duelGroups(sport, list[0], p).flatMap(g => g.rows)) assert.ok((r.reach ?? []).every(v => v >= 0 && v <= 100), p.name + r.stat);
  }
  const kohli = playerByPath("/players/cricket/253802")!, bumrah = playerByPath("/players/cricket/625383")!;
  const cricket = duelGroups("cricket", kohli, bumrah).flatMap(g => g.rows);
  const high = cricket.find(r => r.stat === "Highest score")!;
  assert.equal(high.lead, -1, "a not out score still counts");
  assert.ok(high.reach![0] === 100 && high.reach![1] > 0);
  const conceded = cricket.find(r => r.stat === "Conceded")!;
  assert.deepEqual([conceded.left, conceded.lead], ["–", 0], "nobody leads a discipline the other never took part in");
  assert.equal(cricket.find(r => r.stat === "Best bowling")!.reach, undefined);
  const guard = playerByPath("/players/basketball/4278073")!, center = playerByPath("/players/basketball/3112335")!;
  assert.equal(duelHeadline("basketball", guard, center).length, 6);
  const file = statFile("football");
  const [one, two] = [haaland, mbappe].map(p => shapeOf(file, file.rows.find(r => r[0] === p.id))!);
  assert.equal(one.axes, two.axes);
  assert.equal(file.axes[one.axes].length, one.shares.length);
  // Playing more is not winning, and a figure already shown above is not repeated.
  assert.equal(row("Minutes").lead, 0);
  assert.ok(!duelGroups("football", haaland, mbappe, false, ["Goals"]).flatMap(g => g.rows).some(r => r.stat === "Goals"));
  assert.deepEqual(duelScore([{ stat: "x", left: "1", right: "2", lead: 1 }, { stat: "y", left: "1", right: "1", lead: 0 }]), [0, 1]);
  assert.equal(matchUps.length, 6);
});

const statFile = (name: string) => dataFiles[name + ".json"]() as StatFile;
test("the lists pages download hold everything the full records do", () => {
  const packed = dataFiles["people.json"]() as PeopleFile;
  const people = decodePeople(JSON.parse(JSON.stringify(packed)));
  assert.equal(people.length, directory.length);
  people.forEach((p, i) => {
    const { scores, thin, ...full } = directory[i];
    void scores; void thin;
    assert.deepEqual(JSON.parse(JSON.stringify(p)), JSON.parse(JSON.stringify({ ...full, formats: full.formats?.length ? full.formats : undefined, kit: full.kit?.[0] ? full.kit : p.kit })), p.name);
  });
  assert.deepEqual(encodePeople(people).rows.length, packed.rows.length);
  for (const sport of ["football", "basketball", "motorsport"] as const) {
    const scored = withScores(people, sport, statFile(sport));
    for (const p of directory.filter(p => p.sport === sport && p.scores)) {
      const own = scored.find(o => o.id === p.id)!;
      assert.deepEqual(scoreKeys[sport].map(key => scoreOf(own, key)), scoreKeys[sport].map(key => scoreOf(p, key)), p.name);
    }
  }
  // Small enough for a phone on a slow connection: each file is one short request.
  for (const [name, make] of Object.entries(dataFiles)) assert.ok(JSON.stringify(make()).length < 300_000, name);
});

test("cricket covers internationals, ICC events, leagues and domestic games", () => {
  assert.deepEqual(cricketGroups.map(g => g.name), ["International", "ICC", "Leagues", "Domestic"]);
  for (const scope of cricketScopes) {
    const file = statFile("cricket-" + scope);
    assert.ok(file.rows.length > 90 && file.season, scope);
    assert.equal(sportOfLeague(scope), "cricket");
    for (const row of file.rows) {
      const stats = statsOf(file, row);
      assert.ok(Number(stats["50+ scores"] ?? 0) >= Number(stats.Hundreds ?? 0), scope + row[0]);
      assert.ok(row[1] || playerByPath("/players/cricket/" + row[0]), scope + row[0]);
      if (scope !== "ipl") assert.ok(Number(stats.Matches) > 0, scope + row[0]);
    }
  }
  for (const scope of careerScopes) assert.ok(statFile("cricket-" + scope).career!.length > 300, scope);
  assert.equal(new Set(openingBoards.map(b => b.board.league)).size, 6);
});

test("a cricketer's record is right in every format", () => {
  const kohli = playerByPath("/players/cricket/253802")!, root = playerByPath("/players/cricket/303669")!;
  const { views, opening } = viewsOf(kohli);
  assert.deepEqual(views.map(v => v.key), ["test", "odi", "t20i", "ipl"]);
  assert.equal(opening, "odi", "he has retired from the other two and the IPL ended in May");
  // Figures anyone can look up: Tests, the 2023 World Cup and the 2014 and 2016 World T20s.
  assert.deepEqual([views[0].career!.Matches, views[0].career!.Runs, views[0].career!.Hundreds], ["123", "9230", "30"]);
  const icc = careerFor(kohli)!.icc!;
  const runs = (name: string, season: string) => icc.find(t => t.name === name && t.season === season)?.stats.Runs;
  assert.deepEqual([runs("World Cup", "2023"), runs("T20 World Cup", "2014"), runs("T20 World Cup", "2016")], ["765", "319", "273"]);
  // A Test has two innings, and both stay visible.
  const test = viewsOf(root).views.find(v => v.key === "test")!;
  const both = test.matches.find(m => m.innings?.length === 2)!;
  assert.match(matchFigure("cricket", both, "Runs"), / & /);
  assert.equal(test.standings!.peers, "Test batters");
  let checked = 0;
  for (const p of players.filter(p => p.sport === "cricket")) for (const v of viewsOf(p).views) {
    if (!v.season || v.key === "ipl" || !v.matches.length) continue;
    // Logs hold the last twelve matches a player had a part in, so only a full year can be added up.
    const year = v.matches.filter(m => m.date >= "2026-01-01");
    if (!careerScopes.includes(v.key) || year.length !== Number(v.stats.Matches)) continue;
    const total = year.flatMap(m => m.innings ?? [m.line ?? {}]).reduce((n, line) => n + Number(line.Runs ?? 0), 0);
    assert.equal(total, Number(v.stats.Runs ?? 0), p.name + " " + v.key);
    checked++;
  }
  assert.ok(checked > 300, String(checked));
});

test("ICC rankings name real players and keep ties level", () => {
  const { boards, date } = dataFiles["cricket-rankings.json"]() as RankingsFile;
  assert.match(date, /^2026-12-/);
  assert.equal(boards.length, 9);
  for (const { rows, format, kind } of boards) {
    assert.ok(rows.length >= 10, format + kind);
    assert.ok(rows.every(([id], i) => playerByPath("/players/cricket/" + id) && (!i || rows[i - 1][1] >= rows[i][1])), format + kind);
    const place = iccRanksOf(rows[0][0]).find(r => r.format === competitionNames[format])!;
    assert.equal(place.place, 1);
  }
});

test("cricket careers with gaps are compared on what both have", () => {
  const file = statFile("cricket-test");
  const side = (id: string) => ({ role: "Batter", stats: statsOf(file, file.career!.find(r => r[0] === id)!) });
  const [kohli, babar] = [side("253802"), side("348144")];
  assert.equal(babar.stats["Balls faced"], undefined, "his official record has no balls faced");
  const rows = [...duelHeadline("cricket", kohli, babar), ...duelGroups("cricket", kohli, babar).flatMap(g => g.rows)];
  assert.ok(rows.some(r => r.stat === "Runs") && !rows.some(r => r.left === "–" || r.right === "–"), rows.map(r => r.stat).join());
  const titles = (one: ReturnType<typeof side>, two: ReturnType<typeof side>) => duelGroups("cricket", one, two).map(g => g.title);
  assert.ok(!titles(kohli, side("303669")).includes("Bowling"), "a batter's few overs do not beat anyone on economy");
  assert.ok(titles(kohli, { ...side("625383"), role: "Bowler" }).includes("Bowling"));
  assert.deepEqual([callName("cricket", "Babar Azam"), callName("cricket", "Virat Kohli"), callName("football", "Kylian Mbappé")], ["Babar", "Kohli", "Mbappé"]);
});

test("the home search finds teams, leagues and matches, and only links to pages that exist", () => {
  const pages = JSON.parse(JSON.stringify(dataFiles["teams.json"]())) as SearchDirectory;
  for (const league of pages.leagues) assert.ok(leagueHubById(league.id), league.id);
  for (const { league, team } of pages.teams) assert.ok(leagueTeamById(league, team.id), league + "/" + team.id);
  const teams = (query: string) => teamsForQuery(query, pages).map(found => found.team.name);
  assert.equal(teams("man city")[0], teams("manchester city")[0]);
  assert.equal(teams("arsenal")[0], "Arsenal");
  assert.equal(leaguesForQuery("la liga", pages)[0].id, "laliga");
  for (const query of ["ipl", "indian premier league"]) assert.equal(leaguesForQuery(query, pages)[0].id, "ipl");
  const found = matchesForQuery("man city"), order = { live: 0, scheduled: 1, finished: 2 };
  assert.ok(found.length > 0 && found.every(m => [m.home.name, m.away.name].some(name => name.includes("City"))), found.map(m => m.id).join());
  assert.equal(new Set(found.map(m => m.id)).size, found.length);
  assert.deepEqual(found.map(m => order[m.status]), found.map(m => order[m.status]).sort());
  assert.deepEqual(matchesForQuery("zzzz"), []);
});
