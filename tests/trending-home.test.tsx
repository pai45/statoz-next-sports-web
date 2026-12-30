import test from "node:test";
import assert from "node:assert/strict";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import type { SportMatch } from "../src/domain/matches";
import { marketCanBuy, type PickPosition } from "../src/domain/predictions";
import { matchSportOrder } from "../src/domain/sports";
import { AuthProvider } from "../src/features/auth/components/auth-provider";
import { MatchTicket } from "../src/features/matches/components/match-ticket";
import { SportMatchFeed } from "../src/features/matches/components/sport-match-feed";
import { TrendingFeed } from "../src/features/matches/components/trending-feed";
import { selectEditorialCycles, selectFeaturedPicks } from "../src/features/matches/editorial-cycle";
import { picksFor } from "../src/features/matches/match-page/match-picks";
import { yourMatch, yourQuiz } from "../src/features/matches/match-page/your-match";
import { isDemoPick, pickAbout, pickTitle } from "../src/features/matches/pick-titles";
import { byLeague, dayTile, openingDay, picksForDay, sportDays, todayIn } from "../src/features/matches/sport-days";
import { raceName, shortTeamName } from "../src/features/matches/short-names";
import { ticketClock, ticketStub } from "../src/features/matches/ticket";
import { matchById, motorsportWeekendFor, quizMarkerFor, quizzesForMatch, sportFixtures } from "../src/mocks/matches";
import { matchDetailFor } from "../src/mocks/matches/details";
import { pickMarketById, pickMarkets } from "../src/mocks/picks";

const router = { push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {} } as never;
const shell = (node: React.ReactNode) => renderToStaticMarkup(<AppRouterContext.Provider value={router}><AuthProvider>{node}</AuthProvider></AppRouterContext.Provider>);
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ");
const fixtures = sportFixtures.filter((match) => match.sport !== "tennis");
const cycles = selectEditorialCycles(sportFixtures, pickMarkets, () => 0, (match) => motorsportWeekendFor(match)?.id ?? match.id);
const freeQuiz = (match: SportMatch) => quizzesForMatch(match).find(({ entryFee }) => entryFee === 0);
const page = shell(<TrendingFeed />);

test("Trending shows exactly the cards the selection picks, in its order", () => {
  const [rail, ...sports] = page.split(/<section /).slice(1);
  const links = (html: string) => [...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map(([, href]) => href).filter((href) => href !== "/picks" && !href.startsWith("/?"));
  // An arrow to each pick, plus "All n" where its answers did not all fit.
  const picks = (ids: string[]) => ids.flatMap((id) => [`/picks/${id}`]);
  const once = (hrefs: string[]) => hrefs.filter((href, index) => href !== hrefs[index - 1]);
  assert.deepEqual(once(links(rail)), picks(selectFeaturedPicks(pickMarkets).map(({ id }) => id)));
  assert.deepEqual(sports.map((html) => /data-sport="(\w+)"/.exec(html)?.[1]), cycles.map(({ sport }) => sport));
  cycles.forEach((cycle, index) => {
    assert.deepEqual(once(links(sports[index])), [
      ...[...cycle.matches, cycle.compact].flatMap((id) => (id ? [`/matches/${id}`] : [])),
      ...picks([...cycle.events, cycle.future].flatMap((id) => id ?? [])),
      `/play/quiz/${cycle.sport}`,
      ...cycle.missions.flatMap((id) => { const quiz = freeQuiz(matchById(id)!); return quiz ? [`/matches/${id}/predict/${quiz.id}`] : []; }),
    ], cycle.sport);
    assert.ok(sports[index].includes(`href="/?tab=match&amp;sport=${cycle.sport}"`), `${cycle.sport} heading`);
  });
});

test("Trending tells no quiz question, marks sample championships, and prints nothing broken", () => {
  const words = text(page);
  assert.doesNotMatch(words, /NaN|undefined|Infinity|\[object|null|match intel/i);
  for (const { missions } of cycles) for (const id of missions) for (const { question } of freeQuiz(matchById(id)!)?.questions ?? []) assert.ok(!words.includes(question), question);
  const demos = [...selectFeaturedPicks(pickMarkets), ...cycles.flatMap(({ future }) => (future && pickMarketById(future)) || [])].filter(isDemoPick);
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

test("a sport's page shows its day's matches once each, live ones first, then picks still open and games", () => {
  for (const sport of matchSportOrder) {
    const html = shell(<SportMatchFeed sport={sport} />), today = todayIn("UTC"), day = openingDay(sportDays(sport, "UTC"), today)!;
    assert.doesNotMatch(text(html), /NaN|undefined|Infinity|\[object|null/, sport);
    const tickets = [...html.matchAll(/<a [^>]*href="\/matches\/([^"/]+)"/g)].map(([, id]) => id);
    assert.deepEqual(tickets, byLeague(day.matches, () => false).flatMap(({ matches }) => matches.map(({ id }) => id)), sport);
    assert.equal(matchById(tickets[0])?.status, day.live ? "live" : matchById(tickets[0])?.status);
    assert.ok(html.includes(`href="/play/quiz/${sport}"`), sport);
    const picks = picksForDay({ sport, matches: day.matches, isToday: day.key === today, holds: () => false });
    assert.ok(picks.length > 0 && picks.length <= 4 && picks.every(marketCanBuy), sport);
    assert.equal(new Set(picks).size, picks.length, sport);
    for (const { id } of picks) assert.ok(html.includes(`href="/picks/${id}"`), id);
    // The quiz questions wait inside.
    for (const { id } of day.matches) for (const { question } of freeQuiz(matchById(id)!)?.questions ?? []) assert.ok(!text(html).includes(question), question);
  }
});

test("the league with a club you follow comes first, and that match first in it", () => {
  const [day] = sportDays("football", "Asia/Kolkata").filter(({ matches }) => new Set(matches.map(({ leagueId }) => leagueId)).size > 1);
  const last = byLeague(day.matches, () => false).at(-1)!.matches.at(-1)!;
  const [first] = byLeague(day.matches, (match) => match === last);
  assert.equal(first.matches[0], last);
  assert.equal(byLeague(day.matches, (match) => match === last).flatMap(({ matches }) => matches).length, day.matches.length);
});
