import test from "node:test";
import assert from "node:assert/strict";
import type { ComponentType } from "react";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import type { SportMatch } from "../src/domain/matches";
import { isRetired, type UserPrediction } from "../src/domain/predictions";
import { AuthProvider } from "../src/features/auth/components/auth-provider";
import { gameMoments, secondOf } from "../src/features/matches/match-page/basketball/game";
import { BasketballMatchPage } from "../src/features/matches/match-page/basketball/basketball-match-page";
import { MatchTab as BasketballTab } from "../src/features/matches/match-page/basketball/match-tab";
import { StatsTab as BasketballStats } from "../src/features/matches/match-page/basketball/stats-tab";
import { sideColors } from "../src/features/matches/match-page/colors";
import { CricketMatchPage } from "../src/features/matches/match-page/cricket/cricket-match-page";
import { ballOf, statusOf } from "../src/features/matches/match-page/cricket/header";
import { inningsOf } from "../src/features/matches/match-page/cricket/innings";
import { MatchTab as CricketTab } from "../src/features/matches/match-page/cricket/match-tab";
import { StatsTab as CricketStats } from "../src/features/matches/match-page/cricket/stats-tab";
import { initialName, ordinal } from "../src/features/matches/match-page/labels";
import type { MatchPageProps, TabProps } from "../src/features/matches/match-page/match-page";
import { nextMatchToPlay } from "../src/features/matches/match-page/next-match";
import { PlayTab } from "../src/features/matches/match-page/play-tab";
import { climbed, gapText, orderNow } from "../src/features/matches/match-page/race/classification";
import { MatchTab as RaceTab } from "../src/features/matches/match-page/race/match-tab";
import { RaceMatchPage } from "../src/features/matches/match-page/race/race-match-page";
import { StatsTab as RaceStats } from "../src/features/matches/match-page/race/stats-tab";
import { yourMatch, yourQuiz } from "../src/features/matches/match-page/your-match";
import { matchViewFromHash, tabOfView } from "../src/features/matches/stats-presentation";
import { quizMarkerFor } from "../src/mocks/matches";
import { matchDemoAnchor } from "../src/mocks/matches/anchor";
import { sportFixtures } from "../src/mocks/matches/catalog";
import { matchDetailFor } from "../src/mocks/matches/details";

const pages: Record<string, { Page: ComponentType<MatchPageProps>; MatchTab: ComponentType<TabProps>; StatsTab: ComponentType<TabProps>; tab: string }> = {
  basketball: { Page: BasketballMatchPage, MatchTab: BasketballTab, StatsTab: BasketballStats, tab: "Match" },
  cricket: { Page: CricketMatchPage, MatchTab: CricketTab, StatsTab: CricketStats, tab: "Match" },
  motorsport: { Page: RaceMatchPage, MatchTab: RaceTab, StatsTab: RaceStats, tab: "Race" },
};
const fixtures = sportFixtures.filter((match) => match.sport in pages);
const of = (sport: string) => fixtures.filter((match) => match.sport === sport);
const router = { push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {} } as never;
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const shell = (node: React.ReactNode) => renderToStaticMarkup(<AppRouterContext.Provider value={router}><AuthProvider>{node}</AuthProvider></AppRouterContext.Provider>);
const tabs = (match: SportMatch) => {
  const { Page, MatchTab, StatsTab } = pages[match.sport];
  const detail = matchDetailFor(match);
  return { page: shell(<Page match={match} detail={detail} />), match: shell(<MatchTab match={match} scoreboard={detail.scoreboard} />), stats: shell(<StatsTab match={match} scoreboard={detail.scoreboard} />) };
};
const answered = (match: SportMatch, quiz: { id: string; questions: Array<{ id: string }> }, status: UserPrediction["status"], answer = 0): UserPrediction => ({ ...({} as UserPrediction), matchId: match.id, quizId: quiz.id, answers: Object.fromEntries(quiz.questions.map((question) => [question.id, answer])), multipliersByQuestion: {}, status });

test("every basketball, cricket and race page renders in all three tabs", () => {
  for (const sport of Object.keys(pages)) assert.ok(of(sport).length >= 7, sport);
  for (const match of fixtures) {
    const html = tabs(match);
    for (const [name, part] of Object.entries(html)) assert.doesNotMatch(text(part), /NaN|undefined|Infinity|\[object|&amp;dagger|null/, `${match.id} ${name}`);
    for (const label of [pages[match.sport].tab, "Play", "Stats", match.home.name]) assert.ok(text(html.page).includes(label), `${match.id} ${label}`);
    assert.doesNotMatch(Object.values(html).map(text).join(" "), /match intel|commentary|ball by ball|play by play|fantasy/i, match.id);
  }
});

test("the header says the score once it is on, and only the start time before", () => {
  for (const match of fixtures) {
    const header = tabs(match).page.split("</header>")[0];
    if (match.status === "scheduled") assert.match(header, /aria-label="Starts at \d\d:\d\d"/, match.id);
    else assert.doesNotMatch(header, /Starts at/, match.id);
    if (match.status !== "scheduled" && match.sport === "basketball") assert.ok(header.includes(`aria-label="${match.home.name} ${match.homeScore}, ${match.away.name} ${match.awayScore}"`), match.id);
  }
});

test("a match still to start shows no figures as if it had been played", () => {
  for (const match of fixtures.filter((entry) => entry.status === "scheduled")) {
    const html = tabs(match);
    assert.doesNotMatch(text(html.match), /Key moments|Wickets|Quarters|The race|Order/, match.id);
    assert.doesNotMatch(text(html.stats), /Box score|Scorecard|Shots/, match.id);
    if (match.sport === "motorsport") assert.doesNotMatch(html.page, /aria-label="First three"/, match.id);
  }
});

test("an old link to the race schedule or the predictions still lands on its tab", () => {
  const lands = (hash: string) => { const view = matchViewFromHash(hash); return view && tabOfView(view); };
  assert.equal(lands("#weekend-schedule"), "match");
  assert.equal(lands("#predict"), "play");
  for (const match of of("motorsport")) assert.ok(matchDetailFor(match).scoreboard.race === undefined || tabs(match).match.includes('id="weekend-schedule"'), match.id);
});

test("no quiz question is on a cover, and only the player's own results are told", () => {
  for (const match of fixtures) {
    const detail = matchDetailFor(match);
    for (const status of [undefined, "locked", "settled"] as const) {
      if (status === "settled" && match.status !== "finished") continue;
      const entries = detail.quizzes.map((quiz) => (status ? answered(match, quiz, status) : undefined));
      const quizzes = detail.quizzes.map((quiz, index) => yourQuiz(match, quiz, entries[index], quizMarkerFor(match)));
      const html = shell(<PlayTab match={match} detail={detail} yours={yourMatch(quizzes)} onShow={() => {}} />);
      const covers = text(html.split("<article").slice(1).filter((card) => !/^[^>]*data-pick/.test(card)).join(" "));
      assert.match(covers, /\w/, match.id);
      for (const question of detail.quizzes.flatMap((quiz) => quiz.questions)) assert.ok(!covers.includes(question.text), `${match.id} ${status}: ${question.text}`);
      if (match.status === "finished" && status === "locked") {
        assert.ok(quizzes.every((entry) => entry.state === "ready" && entry.answers.every((answer) => answer.mark === "sealed")), match.id);
        assert.doesNotMatch(html, /data-mark="(right|wrong)"/, match.id);
      }
    }
  }
});

test("every question of a finished match has one right answer and nothing is cancelled", () => {
  for (const match of fixtures.filter((entry) => entry.status === "finished")) {
    const marker = quizMarkerFor(match)!;
    for (const quiz of matchDetailFor(match).quizzes) {
      for (const question of quiz.questions) {
        const right = marker.answer(quiz.id, question);
        assert.ok(right != null && right >= 0 && right < question.options.length, `${match.id} ${quiz.id}.${question.id}`);
        const marks = question.options.map((_, answer) => marker.track(quiz.id, question, answer).mark);
        assert.deepEqual(marks.map((mark, index) => (mark === "right" ? index : -1)).filter((index) => index >= 0), [right], `${match.id} ${quiz.id}.${question.id}`);
        assert.ok(marks.every((mark) => mark === "right" || mark === "wrong"), `${match.id} ${quiz.id}.${question.id}`);
      }
    }
  }
});

test("a decided answer has its place on the match's own line", () => {
  for (const match of fixtures.filter((entry) => entry.status !== "scheduled" && entry.sport !== "motorsport")) {
    const { scoreboard, quizzes } = matchDetailFor(match);
    const marker = quizMarkerFor(match)!;
    for (const quiz of quizzes) for (const question of quiz.questions) for (const answer of question.options.keys()) {
      const { mark, at } = marker.track(quiz.id, question, answer);
      if (!at || (mark !== "right" && mark !== "wrong")) continue;
      const place = match.sport === "basketball" ? secondOf(scoreboard.flow!, at) : ballOf(scoreboard.worm!, at);
      const end = match.sport === "basketball" ? scoreboard.flow!.t.at(-1)! : scoreboard.worm!.maxBalls;
      assert.ok(place != null && place >= 0 && place <= end, `${match.id} ${question.id} at ${at}: ${place}`);
    }
  }
});

test("basketball's key moments are the runs and the basket that took the lead", () => {
  for (const match of of("basketball").filter((entry) => entry.status !== "scheduled")) {
    const { scoreboard } = matchDetailFor(match);
    const moments = gameMoments(scoreboard);
    assert.ok(moments.length > 0 && moments.length <= 4, match.id);
    assert.deepEqual(moments.map((moment) => moment.second), moments.map((moment) => moment.second).sort((a, b) => a - b), match.id);
    for (const moment of moments) {
      const [home, away] = moment.score.split(" – ").map(Number);
      const index = scoreboard.flow!.t.findLastIndex((time) => time <= moment.second);
      assert.deepEqual([home, away], [scoreboard.flow!.home[index], scoreboard.flow!.away[index]], `${match.id} ${moment.clock}`);
      if (moment.kind === "lead") assert.ok(moment.side === "home" ? home > away : away > home, `${match.id} ${moment.clock}`);
    }
  }
});

test("a live game's clock is the clock it stopped at", () => {
  const { flow } = matchDetailFor(of("basketball").find((match) => match.id === "wnba_nyl_lva")!).scoreboard;
  assert.equal(secondOf(flow!, "Q4 7:00"), flow!.t.at(-1));
  assert.equal(secondOf(flow!, "Q9 1:00"), null);
});

test("cricket's score, overs and what is needed come from the match", () => {
  const live = of("cricket").find((match) => match.id === "1496576")!;
  assert.deepEqual(inningsOf(live, "away"), { score: "92/2", runs: 92, overs: "10" });
  assert.equal(statusOf(live, matchDetailFor(live).scoreboard), "Need 68 off 60");
  const over = of("cricket").find((match) => match.id === "t20i_ind_pak")!;
  // All out is the runs alone.
  assert.deepEqual(inningsOf(over, "away"), { score: "114", runs: 114, overs: "18" });
  assert.equal(statusOf(over, matchDetailFor(over).scoreboard), "India won by 61 runs");
  assert.equal(inningsOf(of("cricket").find((match) => match.status === "scheduled")!, "home"), null);
});

test("the wickets listed are the wickets in the score", () => {
  for (const match of of("cricket").filter((entry) => entry.status !== "scheduled")) {
    for (const innings of matchDetailFor(match).scoreboard.worm!.innings) {
      const lost = Number(/\/(\d+)/.exec(String(match[`${innings.side}Score`]))?.[1] ?? 10);
      assert.equal(innings.wickets.length, lost, `${match.id} ${innings.side}`);
    }
  }
});

test("a race shows its first three, who climbed, and who never finished", () => {
  for (const match of of("motorsport").filter((entry) => entry.status !== "scheduled")) {
    const { race } = matchDetailFor(match).scoreboard;
    const cars = orderNow(match, race);
    assert.deepEqual(cars.slice(0, 3).map((car) => car.position), [1, 2, 3], match.id);
    const header = tabs(match).page.split("</header>")[0];
    for (const car of cars.slice(0, 3)) assert.ok(header.includes(car.name), `${match.id} ${car.name}`);
    for (const car of cars.filter(isRetired)) { assert.equal(gapText(car), "Out"); assert.equal(climbed(car), null); }
    assert.ok(cars.every((car) => !/LAPS?|DNF/.test(gapText(car))), match.id);
  }
});

test("both sides of a graph can be told apart and read on the dark page", () => {
  const light = (hex: string) => { const [r, g, b] = [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255).map((value) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  for (const match of [...of("basketball"), ...of("cricket")]) {
    const { home, away } = sideColors({ match, scoreboard: matchDetailFor(match).scoreboard });
    for (const color of [home, away]) assert.ok((light(color) + 0.05) / 0.058 >= 2.95, `${match.id} ${color}`);
    const [a, b] = [home, away].map((hex) => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16)));
    assert.ok(Math.hypot(...a.map((value, index) => value - b[index])) >= 100, `${match.id} ${home} ${away}`);
  }
});

test("a match you can no longer play points to the next one in its own sport", () => {
  for (const match of fixtures.filter((entry) => entry.status !== "scheduled")) {
    const next = nextMatchToPlay(match, sportFixtures, matchDemoAnchor)!;
    assert.equal(next.sport, match.sport, match.id);
    assert.equal(next.status, "scheduled", match.id);
  }
});

test("names and places are written the way people say them", () => {
  assert.equal(initialName("Shai Gilgeous-Alexander"), "S. Gilgeous-Alexander");
  assert.equal(initialName("Élodie Bouchez"), "É. Bouchez");
  assert.equal(initialName("J. Smith"), "J. Smith");
  assert.equal(initialName("Neymar"), "Neymar");
  assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 112].map(ordinal), ["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "112th"]);
});
