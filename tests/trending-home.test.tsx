import test from "node:test";
import assert from "node:assert/strict";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import type { SportMatch } from "../src/domain/matches";
import { marketCanBuy, type PickPosition } from "../src/domain/predictions";
import { matchSportOrder } from "../src/domain/sports";
import { AuthProvider } from "../src/features/auth/components/auth-provider";
import { freeQuiz } from "../src/features/matches/components/feed-parts";
import { MatchTicket } from "../src/features/matches/components/match-ticket";
import { SportHubTabs } from "../src/features/matches/components/sport-hub-tabs";
import { SportMatchFeed } from "../src/features/matches/components/sport-match-feed";
import { TrendingFeed } from "../src/features/matches/components/trending-feed";
import { picksFor } from "../src/features/matches/match-page/match-picks";
import { yourMatch, yourQuiz } from "../src/features/matches/match-page/your-match";
import { isDemoPick, pickAbout, pickTitle } from "../src/features/matches/pick-titles";
import { byLeague, calendarMonth, dayTile, openingDay, shiftDay, sportDays, todayIn } from "../src/features/matches/sport-days";
import { raceName, shortTeamName } from "../src/features/matches/short-names";
import { ticketClock, ticketStub } from "../src/features/matches/ticket";
import { selectTrending, trendingSections } from "../src/features/matches/trending";
import { matchById, motorsportWeekendFor, quizMarkerFor, sportFixtures } from "../src/mocks/matches";
import { matchDetailFor } from "../src/mocks/matches/details";
import { pickMarketById, pickMarkets } from "../src/mocks/picks";

const router = { push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {} } as never;
const shell = (node: React.ReactNode) => renderToStaticMarkup(<AppRouterContext.Provider value={router}><AuthProvider>{node}</AuthProvider></AppRouterContext.Provider>);
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ");
const fixtures = sportFixtures.filter((match) => match.sport !== "tennis");
const trending = selectTrending({ fixtures: sportFixtures, markets: pickMarkets, weekendOf: (match) => motorsportWeekendFor(match)?.id ?? match.id, playable: (match) => freeQuiz(match) != null });
const page = shell(<TrendingFeed />);

test("Trending has the sections of web.statoz.in in its order, each with the cards chosen for it", () => {
  const sections = page.split(/<section /).slice(1).map((html) => [
    /aria-label="([^"]+)"/.exec(html)?.[1],
    // Every card has one way in, and a season pick one more to the rest of its league; the heading's own link is left out.
    [...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map(([, href]) => href).filter((href) => !["/picks", "/quiz"].includes(href) && !href.startsWith("/?") && !href.endsWith("#more")),
  ]);
  const picks = (ids: string[]) => ids.map((id) => `/picks/${id}`), matches = (ids: string[]) => ids.map((id) => `/matches/${id}`);
  // Signed out there is no result to reveal, so that section, second in line, is not there.
  assert.deepEqual(sections, [
    ["Trending Picks", picks(trending.picks)],
    ["Trending Matches", matches(trending.matches)],
    ["Trending Futures", picks(trending.futures)],
    ["Sports Quiz", matchSportOrder.map((sport) => `/play/quiz/${sport}`)],
    ["More Matches", matches(trending.more)],
    ["Trending Races", matches(trending.races)],
    ["Trending Quizzes", trending.quizzes.map((id) => `/matches/${id}/predict/${freeQuiz(matchById(id)!)!.id}`)],
    ["Trending Events", picks(trending.events)],
    ["Trending Predictions", picks(trending.predictions)],
  ]);
});

test("the sports take turns in every section, nothing is shown twice, and every pick is still open", () => {
  const { matches, more, races, quizzes, picks, futures, events, predictions } = trending;
  for (const ids of [[...matches, ...more, ...races], [...picks, ...futures, ...events, ...predictions], quizzes]) assert.equal(new Set(ids).size, ids.length);
  assert.ok([...picks, ...futures, ...events, ...predictions].every((id) => marketCanBuy(pickMarketById(id)!)));
  for (const ids of [futures, events, predictions]) assert.deepEqual(ids.slice(0, 4).map((id) => pickMarketById(id)!.sport), matchSportOrder);
  assert.deepEqual(quizzes.slice(0, 4).map((id) => matchById(id)!.sport), matchSportOrder);
  for (const ids of [matches, more]) assert.deepEqual(ids.slice(0, 3).map((id) => matchById(id)!.sport), matchSportOrder.filter((sport) => sport !== "motorsport"));
});

test("live comes first, then your club, then the next to start, and a season that is over asks for no winner", () => {
  const [sample] = fixtures.filter(({ sport }) => sport === "football"), title = pickMarketById("laliga_title_2027")!;
  const match = (id: string, status: SportMatch["status"], day: number, leagueId = "league"): SportMatch => ({ ...sample, id, status, leagueId, kickoff: `2026-09-0${day}T12:00:00.000Z` });
  const season = [match("played", "finished", 1), match("later", "scheduled", 5), match("next", "scheduled", 4), match("mine", "scheduled", 6), match("live", "live", 3)];
  const chosen = selectTrending({ fixtures: [...season, match("final", "finished", 2, "cup")], markets: [{ ...title, id: "league", leagueId: "league" }, { ...title, id: "cup", leagueId: "cup" }], yours: ({ id }) => Number(id === "mine") });
  assert.deepEqual(chosen.matches, ["live", "mine", "next", "later", "final", "played"]);
  assert.deepEqual(chosen.quizzes, ["mine", "next", "later"]);
  assert.deepEqual(chosen.futures, ["league"]);
  const empty = selectTrending({ fixtures: [], markets: [] });
  assert.ok(trendingSections.every((section) => empty[section].length === 0));
});

test("Trending tells no quiz question, marks sample championships, and prints nothing broken", () => {
  const words = text(page);
  assert.doesNotMatch(words, /NaN|undefined|Infinity|\[object|null|match intel/i);
  for (const id of trending.quizzes) for (const { question } of freeQuiz(matchById(id)!)!.questions) assert.ok(!words.includes(question), question);
  const demos = [...trending.picks, ...trending.futures, ...trending.events, ...trending.predictions].filter((id) => isDemoPick(pickMarketById(id)!));
  assert.ok(demos.length >= 3);
  assert.equal(words.match(/\bDemo\b/g)?.length, demos.length);
});

test("every match reads as a ticket: score once it is on, start before, clock while live", () => {
  for (const match of fixtures) {
    const html = shell(<MatchTicket match={match} />), label = /<a [^>]*aria-label="([^"]+)"/.exec(html)?.[1] ?? "";
    assert.doesNotMatch(text(html) + label, /NaN|undefined|Infinity|\[object|null/, match.id);
    if (match.sport !== "motorsport" && match.status !== "scheduled") assert.ok(label.includes(` ${match.homeScore ?? 0}, `) && label.includes(` ${match.awayScore ?? 0}`), match.id);
    if (match.status === "scheduled") assert.match(text(html), /\d\d:\d\d/, match.id);
    if (match.status === "live") {
      const { text: clock, done } = ticketClock(match, matchDetailFor(match).scoreboard);
      assert.ok(clock && text(html).includes(clock), match.id);
      assert.ok(done === undefined || (done > 0 && done <= 1), `${match.id} ${done}`);
    }
  }
});

test("the stub says the one thing that matters most, and never calls you to a finished match", () => {
  const stub = (match: SportMatch, positions: PickPosition[] = []) => {
    const marker = quizMarkerFor(match);
    return ticketStub({ match, markets: picksFor(match), positions, yours: yourMatch(matchDetailFor(match).quizzes.map((quiz) => yourQuiz(match, quiz, undefined, marker))) });
  };
  for (const match of fixtures) {
    const { games, word } = stub(match);
    if (match.status === "finished") { assert.equal(word, null, match.id); assert.ok(games.every(({ state }) => state === "off"), match.id); }
    if (match.status === "live") assert.ok(games.every(({ state }) => state === "live"), `${match.id}: a quiz you missed is not offered`);
  }
  const live = fixtures.find((match) => match.status === "live" && picksFor(match).length)!, [market] = picksFor(live);
  const mine = { id: "p", marketId: market.id, outcomeId: market.outcomes[0].id, stakeOz: 250, shareCount: 2, status: "live" } as PickPosition;
  assert.deepEqual(stub(live, [mine]).word, { kind: "coins", coins: 250, won: false });
  assert.equal(stub(live, [mine]).games.find(({ glyph }) => glyph === "picks")?.state, "in");
});

test("picks and names stay short enough for a card, and no code borrows another team's name", () => {
  for (const market of pickMarkets.filter(({ sport }) => sport !== "tennis")) {
    const title = pickTitle(market);
    assert.ok(title === null || (title.length > 0 && title.length <= 40), title ?? market.id);
    assert.ok(pickAbout(market).text, market.id);
    if (market.status !== "upcoming" || market.type === "future") assert.equal(pickAbout(market).starts, undefined, market.id);
  }
  for (const match of fixtures.filter(({ sport }) => sport !== "motorsport")) for (const team of [match.home, match.away]) {
    const short = shortTeamName(match.sport, team);
    assert.ok(short.length >= 3 && short.length <= 14, `${team.name}: ${short}`);
  }
  const named = (name: string) => { const match = fixtures.find(({ home, away }) => home.name === name || away?.name === name); return match && shortTeamName(match.sport, match.home.name === name ? match.home : match.away); };
  assert.equal(named("Dallas Wings"), "Wings");
  assert.equal(named("Phoenix Mercury"), "Mercury");
  assert.equal(named("Chicago Fire FC"), "Chicago");
  assert.equal(raceName("Abu Dhabi Grand Prix"), "Abu Dhabi GP");
});

test("no card asks who wins: two sides with their chances already say it", () => {
  for (const html of [page, ...matchSportOrder.map((sport) => shell(<SportMatchFeed sport={sport} />))]) assert.doesNotMatch(text(html), /who (?:wins|will win)/i);
  // It is still read out, and a pick on anything else keeps its title.
  assert.match(page, /aria-label="Who wins[^"]*: details"/);
  assert.ok(pickMarkets.filter(({ type }) => type !== "match" && type !== "future").every((market) => pickTitle(market)));
});

test("each sport's page opens on today, with every match on the player's own day", () => {
  for (const timeZone of ["UTC", "Asia/Kolkata", "America/Los_Angeles", "Pacific/Auckland"]) for (const sport of matchSportOrder) {
    const today = todayIn(timeZone), days = sportDays(sport, timeZone), shown = days.flatMap(({ matches }) => matches);
    assert.deepEqual(days.map(({ key }) => key), [...new Set(days.map(({ key }) => key))].sort());
    assert.equal(new Set(shown).size, shown.length, `${sport}: a match is on one day only`);
    if (sport !== "motorsport") assert.equal(shown.length, fixtures.filter((match) => match.sport === sport).length, sport);
    for (const { key, matches } of days) for (const match of matches) {
      if (match.status === "live") assert.equal(key, today, match.id);
      if (match.status === "finished") assert.ok(key <= today, match.id);
      if (match.status === "scheduled") assert.equal(key, new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date(match.kickoff)), match.id);
    }
    assert.equal(openingDay(days, today)?.key, days.find(({ key }) => key >= today)?.key ?? days.at(-1)?.key);
  }
  assert.equal(dayTile("2026-08-25", "2026-08-25").over, "Today");
  assert.equal(dayTile("2026-08-26", "2026-08-25").over, "Wed");
  assert.equal(dayTile("2027-03-14", "2026-08-25").over, "Mar");
});

test("each sport page lists only the selected day's matches by league", () => {
  for (const sport of matchSportOrder) {
    const html = shell(<SportMatchFeed sport={sport} />), today = todayIn("UTC"), day = openingDay(sportDays(sport, "UTC"), today)!;
    assert.doesNotMatch(text(html), /NaN|undefined|Infinity|\[object|null/, sport);
    const links = [...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map(([, href]) => href);
    assert.deepEqual(links, [
      ...(sport === "football" ? ["/scoreline"] : []),
      ...byLeague(day.matches, () => false).flatMap(({ league, matches }) => [
        `/leagues/${league.id}`,
        ...matches.map(({ id }) => `/matches/${id}`),
      ]),
    ], sport);
    // Nothing else to play stands between the matches: football's way to Scoreline is the one thing over them.
    assert.doesNotMatch(html.replace(/<a [^>]*href="\/scoreline">/, ""), /data-tone=|data-reveal=|Picks and games|Your results/, sport);
  }
});

test("the arrows lead to the next day with a match, and the week around the day shows which others have none", () => {
  const today = todayIn("UTC"), full = (key: string) => dayTile(key, today).full;
  for (const sport of matchSportOrder) {
    const days = sportDays(sport, "UTC"), has = new Set(days.map(({ key }) => key));
    for (const [index, { key }] of days.entries()) {
      const html = shell(<SportMatchFeed sport={sport} chosen={key} />), strip = html.slice(html.indexOf('aria-label="Day"'));
      const buttons = [...strip.matchAll(/<button [^>]*aria-label="([^"]+)"[^>]*>/g)].slice(0, 9);
      const before = days[index - 1], after = days[index + 1];
      assert.equal(buttons[0][1], before ? `Previous day with matches: ${full(before.key)}` : "Previous day: no more matches");
      assert.equal(buttons[8][1], after ? `Next day with matches: ${full(after.key)}` : "Next day: no more matches");
      assert.deepEqual([buttons[0], buttons[8]].map(([tag]) => tag.includes("aria-disabled")), [!before, !after]);
      const week = [-3, -2, -1, 0, 1, 2, 3].map((by) => shiftDay(key, by));
      assert.deepEqual(buttons.slice(1, 8).map(([tag, label]) => [label.split(":")[0], !tag.includes("aria-disabled")]), week.map((day) => [full(day), has.has(day)]));
    }
  }
});

test("a calendar month has its days under their weekdays", () => {
  assert.deepEqual((({ title, blanks, keys }) => [title, blanks, keys.length, keys[0], keys.at(-1)])(calendarMonth("2026-08")), ["August 2026", 5, 31, "2026-08-01", "2026-08-31"]);
  assert.deepEqual((({ title, blanks, keys }) => [title, blanks, keys.length])(calendarMonth("2027-02")), ["February 2027", 0, 28]);
  assert.equal(calendarMonth("2028-02").keys.length, 29);
  assert.equal(shiftDay("2026-12-31", 1), "2027-01-01");
});

test("the league with a club you follow comes first, and that match first in it", () => {
  const [day] = sportDays("football", "Asia/Kolkata").filter(({ matches }) => new Set(matches.map(({ leagueId }) => leagueId)).size > 1);
  const last = byLeague(day.matches, () => false).at(-1)!.matches.at(-1)!;
  const [first] = byLeague(day.matches, (match) => match === last);
  assert.equal(first.matches[0], last);
  assert.equal(byLeague(day.matches, (match) => match === last).flatMap(({ matches }) => matches).length, day.matches.length);
});

test("the sport bar names every sport and says which are on, with nothing in it twice", () => {
  const html = shell(<SportHubTabs selected="football" onSelect={() => {}} searchQuery="" live={["football", "cricket"]} />);
  assert.deepEqual([...html.matchAll(/role="tab" aria-label="([^"]+)" aria-selected="(true|false)"/g)].map(([, label, on]) => [label, on]), [
    ["Trending", "false"], ["Football, live now", "true"], ["Cricket, live now", "false"], ["Basketball", "false"], ["Motorsport", "false"],
  ]);
  for (const name of ["Trending", "Football", "Cricket", "Basketball", "Motorsport"]) assert.ok(text(html).includes(name), name);
  assert.doesNotMatch(html, /Explore all sports/);
});

test("a sport's page opens on the day asked for, and on its own day when it has nothing then", () => {
  const today = todayIn("UTC"), pressed = (sport: "football" | "motorsport", chosen: string) => /aria-label="([^":]+)[^"]*" aria-current="date"/.exec(shell(<SportMatchFeed sport={sport} chosen={chosen} />))?.[1];
  const other = sportDays("football", "UTC").find(({ key }) => key !== today)!;
  assert.equal(pressed("football", other.key), dayTile(other.key, today).full);
  assert.equal(pressed("motorsport", "2001-01-01"), dayTile(openingDay(sportDays("motorsport", "UTC"), today)!.key, today).full);
});

test("both home pages are sent ready for their entrance, each card with its place in the line", () => {
  const football = shell(<SportMatchFeed sport="football" />);
  for (const html of [page, football]) assert.match(html, /^<div [^>]*data-enter="true"/);
  assert.doesNotMatch(page + football, /data-wait|data-pass/, "without script nothing stays hidden");
  const first = page.split("<section ")[2];
  assert.deepEqual([...first.matchAll(/<li style="--i:(\d)"/g)].map(([, place]) => Number(place)), trending.matches.map((_, index) => Math.min(index, 7)));
});
