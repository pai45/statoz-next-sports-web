import test from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { comparisonShares, defaultMatchTab, matchTabFromHash, statText, tennisSetRows, traceIndexForKey } from "../src/features/matches/stats-presentation";
import { MatchScoreboard } from "../src/features/matches/components/match-scoreboard";
import { StatComparisonRow } from "../src/features/matches/components/match-stats-shell";
import { MatchTraceChart } from "../src/features/matches/components/match-trace-chart";
import { FootballMomentumChart, readableOnDark } from "../src/features/matches/components/football-momentum-chart";
import { FootballOverview, eventMinute, footballEventItems } from "../src/features/matches/components/football-overview";
import { TeamStatGroups } from "../src/features/matches/components/report-overview";
import { BasketballOverview } from "../src/features/matches/components/basketball-overview";
import { CricketOverview } from "../src/features/matches/components/cricket-overview";
import { MatchDetailContext } from "../src/features/matches/components/match-detail-context";
import { sportFixtures } from "../src/mocks/matches/catalog";
import { matchDetailFor } from "../src/mocks/matches/details";
import { espnPackFor } from "../src/mocks/matches/espn";
import type { Sport } from "../src/domain/sports";

test("comparisons preserve zero and ties without assigning an advantage", () => {
  assert.deepEqual(comparisonShares(0, 0), {home: 0, away: 0});
  assert.deepEqual(comparisonShares(5, 5), {home: .5, away: .5});
  assert.deepEqual(comparisonShares(0, 10), {home: 0, away: 1});
  assert.equal(comparisonShares(undefined, 2), null);
  assert.equal(comparisonShares(NaN, 0), null);
  assert.equal(statText(0), "0");
  assert.equal(statText(undefined), "—");
  assert.equal(statText(Infinity), "—");
});

test("fixture set scores take precedence over generic scoreboard rows", () => {
  const fallback = {scoreRows: [{label: "Set 1", home: "6", away: "4"}]};
  assert.deepEqual(tennisSetRows({tennisSets: [{homeScore: 0, awayScore: 1}]}, fallback), [{label: "Set 1", home: "0", away: "1"}]);
  assert.deepEqual(tennisSetRows({}, fallback), fallback.scoreRows);
  assert.deepEqual(tennisSetRows({}, {scoreRows: []}), []);
});

test("stats entry preserves the existing picks entry", () => {
  assert.equal(matchTabFromHash("#stats"), "stats");
  assert.equal(matchTabFromHash("#picks"), "picks");
  assert.equal(matchTabFromHash("#unknown"), null);
});

test("every match tab is addressable by hash", () => {
  assert.equal(matchTabFromHash("#predict"), "predict");
  assert.equal(matchTabFromHash("#tops"), "tops");
  assert.equal(matchTabFromHash(""), null);
  assert.equal(matchTabFromHash("#"), null);
});

test("a live match opens on the scoreboard; others open on predict", () => {
  assert.equal(defaultMatchTab("live"), "stats");
  assert.equal(defaultMatchTab("scheduled"), "predict");
  assert.equal(defaultMatchTab("finished"), "predict");
});

test("chart keyboard navigation supports endpoints and clamps its range", () => {
  assert.equal(traceIndexForKey("Home", 7, 10), 0);
  assert.equal(traceIndexForKey("End", 1, 10), 9);
  assert.equal(traceIndexForKey("ArrowRight", 9, 10), 9);
  assert.equal(traceIndexForKey("ArrowLeft", 0, 10), 0);
  assert.equal(traceIndexForKey("ArrowUp", 1, 10), 2);
  assert.equal(traceIndexForKey("Tab", 1, 10), null);
});

test("similar team colours and long labels retain both values and a patterned away bar", () => {
  const html = renderToStaticMarkup(<StatComparisonRow stat={{label: "A very long statistic label for both competitors", home: "0", away: "0", homeValue: 0, awayValue: 0}} homeColor="#123456" awayColor="#123456" />);
  assert.ok(html.includes("data-away"));
  assert.ok(html.includes("width:0%"));
  assert.ok(html.toLowerCase().includes("a very long statistic label"));
  assert.ok(!html.includes("NaN"));
});

for (const sport of ["football", "cricket", "basketball", "tennis", "motorsport"] as Sport[]) {
  test(`${sport} renders the shared report with accessible section controls`, () => {
    const fixture = sportFixtures.find(match => match.sport === sport && match.status !== "scheduled")!;
    assert.ok(fixture);
    const html = renderToStaticMarkup(<MatchScoreboard match={fixture} scoreboard={matchDetailFor(fixture).scoreboard} />);
    assert.ok(html.includes(`data-match-stats="${sport}"`));
    assert.ok(!html.includes("Inside the match"));
    assert.ok(!html.includes("/ MATCH CENTRE"));
    assert.ok(!html.includes("MATCH COMPLETE"));
    assert.ok(html.includes('role="tablist"'));
    assert.ok(html.includes('role="tabpanel"'));
    assert.ok(!html.includes("NaN"));
    if (sport === "tennis") assert.ok(!html.includes("STARTING FIVE"));
  });
  test(`${sport} renders each available fixture lifecycle without invalid figures`, () => {
    const statuses = new Set(sportFixtures.filter(match => match.sport === sport).map(match => match.status));
    for (const status of statuses) {
      const fixture = sportFixtures.find(match => match.sport === sport && match.status === status)!;
      const html = renderToStaticMarkup(<MatchScoreboard match={fixture} scoreboard={matchDetailFor(fixture).scoreboard} />);
      assert.ok(html.includes(`data-status="${status}"`));
      assert.ok(!html.includes("NaN"));
      if (status === "scheduled") assert.ok(!html.includes("TEAM CONTROL"));
    }
  });
}

test("scheduled reports never present generated performance figures", () => {
  const fixture = {...sportFixtures[0], status: "scheduled" as const};
  const html = renderToStaticMarkup(<MatchScoreboard match={fixture} scoreboard={matchDetailFor(fixture).scoreboard} />);
  assert.ok(html.includes("PRE-MATCH"));
  assert.ok(!html.includes("TEAM CONTROL"));
  assert.ok(!html.includes("TOP STATS"));
  assert.ok(!html.includes("RACE WINNER"));
});

test("an empty trace renders unavailable rather than a zero score", () => {
  const html = renderToStaticMarkup(<MatchTraceChart match={sportFixtures[0]} trace={{title: "Momentum", unit: "pressure", ticks: [], home: [], away: []}} />);
  assert.ok(html.toLowerCase().includes("chart unavailable"));
  assert.ok(!html.includes('role="slider"'));
});

test("finished football momentum pins every goal to the side that scored it", () => {
  for (const fixture of sportFixtures.filter((match) => match.sport === "football" && match.status === "finished")) {
    const momentum = matchDetailFor(fixture).scoreboard.momentum;
    if (!momentum) continue;
    const goals = (side: "home" | "away") => momentum.events.filter((event) => event.kind === "goal" && event.side === side).length;
    assert.equal(goals("home"), Number(fixture.homeScore), `${fixture.id} home goals`);
    assert.equal(goals("away"), Number(fixture.awayScore), `${fixture.id} away goals`);
    assert.equal(momentum.labels.length, momentum.values.length);
    assert.ok(momentum.values.every((value) => Math.abs(value) <= 100), `${fixture.id} values stay within ±100`);
    assert.ok(momentum.halfIndex >= 45 && momentum.halfIndex < momentum.values.length);
  }
});

test("the momentum chart reads Chelsea v Liverpool as FotMob does", () => {
  const fixture = sportFixtures.find((match) => match.id === "401879213")!;
  const momentum = matchDetailFor(fixture).scoreboard.momentum!;
  assert.deepEqual(momentum.events.map((event) => `${event.kind}:${event.side}:${event.minute}`), ["goal:home:17'", "red:away:60'", "goal:home:82'", "goal:home:87'"]);
  const html = renderToStaticMarkup(<FootballMomentumChart match={fixture} momentum={momentum} />);
  assert.match(html, /role="slider"/);
  assert.match(html, />HT</);
  assert.match(html, />FT</);
  assert.equal((html.match(/data-kind="goal"/g) ?? []).length, 3);
});

test("dark kit colours are lifted to stay readable on the data panel", () => {
  assert.notEqual(readableOnDark("#0a2240"), "#0a2240");
  assert.equal(readableOnDark("#ff6b6b"), "#ff6b6b");
});

const playedFootball = () => sportFixtures.filter((match) => match.sport === "football" && match.status !== "scheduled");

test("the football overview leads with momentum, top stats and events, and never invents a report", () => {
  for (const fixture of playedFootball()) {
    const scoreboard = matchDetailFor(fixture).scoreboard;
    const html = renderToStaticMarkup(<FootballOverview match={fixture} scoreboard={scoreboard} onAllStats={() => {}} />);
    assert.ok(!html.includes("NaN"), fixture.id);
    assert.ok(html.includes("EVENTS"), fixture.id);
    assert.ok(!html.includes("MATCH REVIEW"), fixture.id);
    assert.ok(!html.includes("MATCH INTEL"), fixture.id);
    if (scoreboard.momentum) assert.ok(html.includes('aria-label="Match momentum"'), fixture.id);
    if (scoreboard.topStats?.length) assert.ok(html.includes("TOP STATS") && html.includes("ALL TEAM STATS"), fixture.id);
    for (const [key, heading] of [["form", "TEAM FORM"], ["headToHead", "HEAD-TO-HEAD"], ["table", "LEAGUE TABLE"]] as const) {
      assert.equal(html.includes(heading), Boolean(scoreboard[key]), `${fixture.id} ${heading}`);
    }
  }
});

test("cards without data leave the overview", () => {
  const fixture = sportFixtures.find((match) => match.id === "401879213")!;
  const { form, headToHead, table, momentum, ...rest } = matchDetailFor(fixture).scoreboard;
  assert.ok(form && headToHead && table && momentum);
  const html = renderToStaticMarkup(<FootballOverview match={fixture} scoreboard={{ ...rest, timeline: [] }} />);
  for (const heading of ["TEAM FORM", "HEAD-TO-HEAD", "LEAGUE TABLE", "Match momentum", "ALL TEAM STATS"]) assert.ok(!html.includes(heading), heading);
  assert.ok(html.includes("No goals, cards or substitutions were recorded."));
});

test("events carry the running score into the half-time and full-time dividers", () => {
  const fixture = sportFixtures.find((match) => match.id === "401879213")!;
  const items = footballEventItems(matchDetailFor(fixture).scoreboard.timeline);
  assert.deepEqual(items.filter((item) => item.kind === "divider").map((item) => item.kind === "divider" && item.label), ["HT 1-0", "FT 3-0"]);
  const goals = items.flatMap((item) => (item.kind === "event" && item.score ? [`${item.event.minute} ${item.score.home}-${item.score.away} ${item.event.detail ?? ""}`] : []));
  assert.deepEqual(goals, ["17' 1-0 Header · assist Pedro Neto", "82' 2-0 Right foot", "87' 3-0 Left foot · assist Moisés Caicedo"]);
  const barcola = items.find((item) => item.kind === "event" && item.event.type === "red");
  assert.equal(barcola?.kind === "event" && barcola.event.detail, "Second yellow");
  assert.equal(eventMinute("45'+5'"), "45+5′");
  assert.equal(eventMinute("17'"), "17′");
});

test("form and meetings only look back from the match, and the table waits for full time", () => {
  for (const fixture of playedFootball()) {
    const { form, headToHead, table } = matchDetailFor(fixture).scoreboard;
    const kickoff = Date.parse(espnPackFor(fixture.id)?.source.date ?? fixture.kickoff);
    for (const result of [...(form?.home ?? []), ...(form?.away ?? [])]) assert.ok(Date.parse(result.date) < kickoff, `${fixture.id} form ${result.date}`);
    for (const meeting of headToHead?.meetings ?? []) assert.ok(Date.parse(meeting.date) < kickoff, `${fixture.id} meeting ${meeting.date}`);
    if (headToHead) assert.equal(headToHead.homeWins + headToHead.draws + headToHead.awayWins, headToHead.meetings.length);
    if (fixture.status === "live") assert.equal(table, undefined, fixture.id);
    for (const group of table?.groups ?? []) assert.ok(group.rows.some((row) => row.teamId === fixture.home.id || row.teamId === fixture.away.id), `${fixture.id} table rows use fixture ids`);
  }
});

test("team stats group every published figure", () => {
  const fixture = sportFixtures.find((match) => match.id === "401879213")!;
  const scoreboard = matchDetailFor(fixture).scoreboard;
  assert.deepEqual(scoreboard.statGroups?.map((group) => group.title), ["Top stats", "Shots", "Passing", "Defending", "Discipline"]);
  assert.deepEqual(scoreboard.topStats?.map((row) => `${row.label} ${row.home}-${row.away}`), ["Ball possession 53.9%-46.1%", "Expected goals (xG) 2.91-0.65", "Total shots 23-9", "Touches in opposition box 50-19"]);
  const html = renderToStaticMarkup(<TeamStatGroups match={fixture} scoreboard={scoreboard} />);
  assert.ok(html.includes("411/488 (84%)"));
  assert.ok(!html.includes("NaN"));
});

test("a finished ESPN match shows the date it was really played", () => {
  const fixture = sportFixtures.find((match) => match.id === "401879213")!;
  assert.equal(fixture.playedAt, "2026-12-05T12:30Z");
  assert.ok(renderToStaticMarkup(<MatchDetailContext match={fixture} />).includes("<dt>PLAYED</dt><dd>5 DEC"));
  const live = sportFixtures.find((match) => match.id === "401878753")!;
  assert.equal(live.playedAt, undefined);
});

const played = (sport: Sport) => sportFixtures.filter((match) => match.sport === sport && match.status !== "scheduled");

test("the basketball overview shows each card only when its data exists", () => {
  for (const fixture of played("basketball")) {
    const scoreboard = matchDetailFor(fixture).scoreboard;
    const html = renderToStaticMarkup(<BasketballOverview match={fixture} scoreboard={scoreboard} onAllStats={() => {}} />);
    assert.ok(!html.includes("NaN") && !html.includes("undefined"), fixture.id);
    assert.equal(html.includes('aria-label="Game flow"'), Boolean(scoreboard.flow && scoreboard.flow.t.length > 1), fixture.id);
    assert.equal(html.includes("SCORE BY QUARTER"), scoreboard.scoreRows.length > 0, fixture.id);
    assert.equal(html.includes("GAME LEADERS"), Boolean(scoreboard.leaders?.length), fixture.id);
    assert.equal(html.includes("TEAM FORM"), Boolean(scoreboard.form), fixture.id);
    assert.equal(html.includes("HEAD-TO-HEAD"), Boolean(scoreboard.headToHead), fixture.id);
    assert.equal(/STANDINGS|LEAGUE TABLE/.test(html), Boolean(scoreboard.table), fixture.id);
  }
  const fixture = sportFixtures.find((match) => match.id === "401909452")!;
  const { form, headToHead, table, flow, leaders, ...rest } = matchDetailFor(fixture).scoreboard;
  assert.ok(form && headToHead && table && flow && leaders);
  const bare = renderToStaticMarkup(<BasketballOverview match={fixture} scoreboard={{ ...rest, scoreRows: [] }} />);
  for (const heading of ["TEAM FORM", "HEAD-TO-HEAD", "STANDINGS", "Game flow", "GAME LEADERS", "SCORE BY QUARTER"]) assert.ok(!bare.includes(heading), heading);
});

test("basketball game flow ends on the score and its lead figures agree with the margins", () => {
  for (const fixture of played("basketball")) {
    const flow = matchDetailFor(fixture).scoreboard.flow;
    if (!flow) continue;
    assert.equal(flow.home.at(-1), Number(fixture.homeScore), `${fixture.id} home`);
    assert.equal(flow.away.at(-1), Number(fixture.awayScore), `${fixture.id} away`);
    for (let index = 1; index < flow.t.length; index += 1) assert.ok(flow.t[index] >= flow.t[index - 1], `${fixture.id} time runs forward`);
    const margins = flow.t.map((_, index) => flow.home[index] - flow.away[index]);
    assert.equal(flow.largestLead.home, Math.max(0, ...margins), `${fixture.id} home lead`);
    assert.equal(flow.largestLead.away, Math.max(0, ...margins.map((margin) => -margin)), `${fixture.id} away lead`);
    for (const run of flow.runs) assert.ok(run.points >= 8 && run.end >= run.start, `${fixture.id} run`);
  }
  const flow = matchDetailFor(sportFixtures.find((match) => match.id === "401909452")!).scoreboard.flow!;
  assert.deepEqual([flow.largestLead.home, flow.largestLead.away, flow.leadChanges, flow.ties], [10, 16, 4, 3]);
});

test("the cricket worm ends on each innings total and the chase carries its target", () => {
  for (const fixture of played("cricket")) {
    const { worm, innings = [] } = matchDetailFor(fixture).scoreboard;
    if (!worm) continue;
    for (const line of worm.innings) {
      const card = innings.find((entry) => entry.side === line.side)!;
      const [runs, wickets = "10"] = card.score.split("/");
      assert.equal(line.runs.at(-1), Number(runs), `${fixture.id} ${line.side} runs`);
      assert.equal(line.wickets.length, Number(wickets), `${fixture.id} ${line.side} wickets`);
      assert.ok(line.runs.length <= worm.maxBalls, `${fixture.id} ${line.side} balls`);
      for (const wicket of line.wickets) assert.ok(wicket.ball >= 1 && wicket.ball <= line.runs.length, `${fixture.id} wicket ball`);
    }
    const [first, second] = worm.innings;
    if (second?.target) assert.equal(second.target, (first.runs.at(-1) ?? 0) + 1, `${fixture.id} target`);
  }
});

test("the cricket overview reads the worm, top stats, each innings and the table", () => {
  for (const fixture of played("cricket")) {
    const scoreboard = matchDetailFor(fixture).scoreboard;
    const html = renderToStaticMarkup(<CricketOverview match={fixture} scoreboard={scoreboard} onAllStats={() => {}} />);
    assert.ok(!html.includes("NaN") && !html.includes("undefined"), fixture.id);
    assert.equal(html.includes('aria-label="Run worm"'), Boolean(scoreboard.worm?.innings.length), fixture.id);
    assert.equal(html.includes("1ST INNINGS"), Boolean(scoreboard.innings?.length), fixture.id);
    assert.equal(/STANDINGS|LEAGUE TABLE/.test(html), Boolean(scoreboard.table), fixture.id);
    if (fixture.status === "live") assert.equal(scoreboard.table, undefined, fixture.id);
  }
  const fixture = sportFixtures.find((match) => match.id === "1557461")!;
  const html = renderToStaticMarkup(<CricketOverview match={fixture} scoreboard={matchDetailFor(fixture).scoreboard} />);
  assert.ok(html.includes("Toss: Gulf Giants"));
  assert.ok(html.includes("Target 178"));
});

test("standings use each sport's own columns", () => {
  const expected: Partial<Record<Sport, string>> = { football: "P|GD|Pts", basketball: "W|L|PCT|GB", cricket: "M|W|L|NRR|Pts" };
  for (const fixture of sportFixtures) {
    const table = matchDetailFor(fixture).scoreboard.table;
    for (const group of table?.groups ?? []) {
      if (expected[fixture.sport]) assert.equal(group.columns.join("|"), expected[fixture.sport], fixture.id);
      for (const row of group.rows) assert.equal(row.values.length, group.columns.length, `${fixture.id} ${row.name}`);
    }
  }
});
