import test from "node:test";
import assert from "node:assert/strict";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import type { UserPrediction } from "../src/domain/predictions";
import { AuthProvider } from "../src/features/auth/components/auth-provider";
import { FootballMatchPage } from "../src/features/matches/match-page/football/football-match-page";
import { MatchTab } from "../src/features/matches/match-page/football/match-tab";
import { keyMoments } from "../src/features/matches/match-page/football/moments";
import { nextMatchToPlay } from "../src/features/matches/match-page/next-match";
import { PlayTab } from "../src/features/matches/match-page/play-tab";
import { StatsTab, lineupSpots } from "../src/features/matches/match-page/football/stats-tab";
import { yourMatch, yourQuiz } from "../src/features/matches/match-page/your-match";
import { matchViewFromHash, openingView, tabOfView } from "../src/features/matches/stats-presentation";
import { fantasyContestFor } from "../src/mocks/fantasy";
import { quizMarkerFor } from "../src/mocks/matches";
import { matchDemoAnchor } from "../src/mocks/matches/anchor";
import { sportFixtures } from "../src/mocks/matches/catalog";
import { matchDetailFor } from "../src/mocks/matches/details";

const football = sportFixtures.filter((match) => match.sport === "football");
const byId = (id: string) => football.find((match) => match.id === id)!;
const router = { push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {} } as never;
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

test("every old tab link still lands on the right part of the page", () => {
  const lands = (hash: string) => { const view = matchViewFromHash(hash); return view && [view, tabOfView(view)]; };
  assert.deepEqual(lands("#predict"), ["play", "play"]);
  assert.deepEqual(lands("#picks"), ["picks", "play"]);
  assert.deepEqual(lands("#fantasy"), ["fantasy", "play"]);
  assert.deepEqual(lands("#tops"), ["tops", "play"]);
  assert.deepEqual(lands("#stats"), ["stats", "stats"]);
  assert.deepEqual(lands("#match"), ["match", "match"]);
  assert.equal(lands("#anything"), null);
  assert.equal(lands(""), null);
});

test("the page opens on Play before kick-off and on the match after it", () => {
  assert.equal(openingView("scheduled"), "play");
  assert.equal(openingView("live"), "match");
  assert.equal(openingView("finished"), "match");
});

test("your answers are never told before they are revealed", () => {
  const match = byId("401879213");
  const { quizzes } = matchDetailFor(match);
  const marker = quizMarkerFor(match);
  const quiz = quizzes[0];
  const locked: UserPrediction = { ...({} as UserPrediction), matchId: match.id, quizId: quiz.id, answers: Object.fromEntries(quiz.questions.map((question) => [question.id, 0])), multipliersByQuestion: {}, status: "locked" };
  const waiting = yourQuiz(match, quiz, locked, marker);
  assert.equal(waiting.state, "ready");
  assert.ok(waiting.answers.every((answer) => answer.mark === "sealed" && answer.at === undefined));
  assert.equal(waiting.good, 0);
  assert.equal(waiting.xp, 0);
  assert.equal(yourMatch([waiting]).state, "ready");

  const told = yourQuiz(match, quiz, { ...locked, status: "settled" }, marker);
  assert.equal(told.state, "settled");
  assert.ok(told.answers.some((answer) => answer.mark === "right" || answer.mark === "wrong"));
  assert.equal(told.good, told.answers.filter((answer) => answer.mark === "right").length);
});

test("the strip follows the quiz that needs the player most", () => {
  const upcoming = football.find((match) => match.status === "scheduled")!;
  const { quizzes } = matchDetailFor(upcoming);
  const full = (index: number): UserPrediction => ({ ...({} as UserPrediction), matchId: upcoming.id, quizId: quizzes[index].id, answers: Object.fromEntries(quizzes[index].questions.map((question) => [question.id, 0])), multipliersByQuestion: {}, status: "locked" });
  const states = (...entries: Array<UserPrediction | undefined>) => yourMatch(quizzes.map((quiz, index) => yourQuiz(upcoming, quiz, entries[index], null))).state;
  assert.equal(states(), "open");
  assert.equal(states(...quizzes.map((_, index) => full(index))), "in");
  assert.equal(states({ ...full(0), answers: {} }), "started");
  assert.equal(yourQuiz(byId("401879213"), quizzes[0], undefined, null).state, "missed");
});

test("the goals in the key moments always add up to the score", () => {
  for (const match of football.filter((entry) => entry.status !== "scheduled")) {
    const moments = keyMoments(match, matchDetailFor(match).scoreboard);
    for (const side of ["home", "away"] as const) {
      const goals = moments.filter((moment) => moment.kind === "goal" && moment.side === side).length;
      assert.equal(goals, Number(match[`${side}Score`] ?? 0), `${match.id} ${side}`);
    }
  }
});

test("each line-up puts eleven players on eleven different spots", () => {
  for (const match of football.filter((entry) => entry.status !== "scheduled")) {
    const { homeLineup, awayLineup } = matchDetailFor(match).scoreboard;
    for (const lineup of [homeLineup, awayLineup]) {
      const spots = lineupSpots(lineup);
      assert.equal(spots.length, lineup.players.length, match.id);
      assert.equal(new Set(spots.map(({ depth, lane }) => `${depth.toFixed(3)} ${lane}`)).size, spots.length, `${match.id} ${lineup.formation}`);
    }
  }
});

const play = (id: string, entries: Array<UserPrediction | undefined> = []) => {
  const match = byId(id);
  const detail = matchDetailFor(match);
  const yours = yourMatch(detail.quizzes.map((quiz, index) => yourQuiz(match, quiz, entries[index], quizMarkerFor(match))));
  return renderToStaticMarkup(<AppRouterContext.Provider value={router}><AuthProvider><PlayTab match={match} detail={detail} yours={yours} onShow={() => {}} /></AuthProvider></AppRouterContext.Provider>);
};

test("a quiz you missed opens its answers once the match is over, and is not on the page before that", () => {
  const over = play("401879213");
  assert.match(over, /aria-label="Match Events: see the answers"/);
  // A score you never called has nothing to show here.
  assert.doesNotMatch(over, /Scoreline/);
  const during = play("401878753");
  assert.doesNotMatch(during, /Scoreline|Match Events/);
  assert.match(during, /aria-label="Leaderboard: full board"/);
});

test("Play keeps its words to a name, a badge and one button a card", () => {
  const states: Array<[string, UserPrediction["status"] | undefined]> = [["epl_liv_mci", undefined], ["epl_liv_mci", "open"], ["401878753", "locked"], ["401879213", undefined], ["401879213", "locked"], ["401879213", "settled"], ["mls_clb_nyc", undefined]];
  for (const [id, status] of states) {
    const entries = matchDetailFor(byId(id)).quizzes.map((quiz) => (status ? { ...({} as UserPrediction), matchId: id, quizId: quiz.id, answers: Object.fromEntries(quiz.questions.map((question) => [question.id, 0])), multipliersByQuestion: {}, status } : undefined));
    const html = play(id, entries);
    for (const card of html.split("<article").slice(1)) {
      const name = /aria-label="([^"]+)"/.exec(card)![1];
      // Who is on the podium, and the sides of a pick, are the content of those two.
      if (name === "Leaderboard") continue;
      const words = text(card.slice(card.indexOf(">") + 1)).split(" ").filter((word) => /[a-z]/i.test(word));
      assert.ok(words.length <= 7, `${id} ${status ?? "not played"}, ${name}: ${words.join(" ")}`);
    }
  }
});

test("results waiting to be revealed show your answers and nothing about how they did", () => {
  const match = byId("401879213");
  const quizzes = matchDetailFor(match).quizzes;
  const waiting = quizzes.map((quiz): UserPrediction => ({ ...({} as UserPrediction), matchId: match.id, quizId: quiz.id, answers: Object.fromEntries(quiz.questions.map((question) => [question.id, 0])), multipliersByQuestion: {}, status: "locked" }));
  const html = play(match.id, waiting);
  assert.match(text(html), /Reveal/);
  assert.doesNotMatch(html, /Final score|data-mark="(right|wrong)"/);
  // Nor does the board beside them give your place away.
  assert.doesNotMatch(text(html), /\d%|\bYou\b/);
});

test("the points on the Best XI's shirts add up to its total", () => {
  let checked = 0;
  for (const match of football.filter((entry) => entry.status === "finished")) {
    const contest = fantasyContestFor(match);
    if (!contest) continue;
    const detail = matchDetailFor(match);
    const yours = yourMatch(detail.quizzes.map((quiz) => yourQuiz(match, quiz, undefined, quizMarkerFor(match))));
    const html = renderToStaticMarkup(<AppRouterContext.Provider value={router}><AuthProvider><PlayTab match={match} detail={detail} yours={yours} fantasy={contest} onShow={() => {}} /></AuthProvider></AppRouterContext.Provider>);
    const cover = html.slice(html.indexOf('aria-label="Best XI"'));
    const shirts = [...cover.matchAll(/<\/svg><b>(-?\d+)<\/b><\/span>/g)].map((found) => Number(found[1]));
    assert.equal(shirts.length, 11, match.id);
    assert.equal(shirts.reduce((sum, points) => sum + points, 0), Number(/>(\d+) pts</.exec(cover)![1]), match.id);
    checked += 1;
  }
  assert.ok(checked > 0);
});

test("a cover never lists the quiz's questions, played or not", () => {
  const states: Array<[string, UserPrediction["status"] | undefined]> = [["epl_liv_mci", undefined], ["epl_liv_mci", "open"], ["401878753", "locked"], ["401879213", undefined], ["401879213", "locked"], ["401879213", "settled"]];
  for (const [id, status] of states) {
    const { quizzes } = matchDetailFor(byId(id));
    const entries = quizzes.map((quiz) => (status ? { ...({} as UserPrediction), matchId: id, quizId: quiz.id, answers: Object.fromEntries(quiz.questions.map((question) => [question.id, 0])), multipliersByQuestion: {}, status } : undefined));
    const shown = text(play(id, entries));
    for (const { answers } of quizzes.map((quiz, index) => yourQuiz(byId(id), quiz, entries[index], null))) {
      for (const { label } of answers) assert.ok(!shown.includes(label), `${id} ${status ?? "not played"} shows "${label}"`);
    }
  }
});

test("a match you can no longer play points to the next one you can", () => {
  for (const match of football.filter((entry) => entry.status !== "scheduled")) {
    const next = nextMatchToPlay(match, sportFixtures, matchDemoAnchor)!;
    assert.equal(next.sport, "football");
    assert.equal(next.status, "scheduled");
    assert.ok(Date.parse(next.kickoff) > Date.parse(matchDemoAnchor), match.id);
    const league = football.some((other) => other.status === "scheduled" && other.leagueId === match.leagueId && Date.parse(other.kickoff) > Date.parse(matchDemoAnchor));
    if (league) assert.equal(next.leagueId, match.leagueId, match.id);
  }
});

test("every football match renders in all three tabs", () => {
  assert.ok(football.length >= 14);
  for (const match of football) {
    const detail = matchDetailFor(match);
    const parts = [
      <AppRouterContext.Provider key="page" value={router}><AuthProvider><FootballMatchPage match={match} detail={detail} /></AuthProvider></AppRouterContext.Provider>,
      <MatchTab key="match" match={match} scoreboard={detail.scoreboard} />,
      <StatsTab key="stats" match={match} scoreboard={detail.scoreboard} />,
    ].map((part) => text(renderToStaticMarkup(part)));
    for (const html of parts) assert.doesNotMatch(html, /NaN|undefined|Infinity|\[object/, match.id);
    for (const label of ["Match", "Play", "Stats", match.home.name, match.away.name]) assert.ok(parts[0].includes(label), `${match.id} ${label}`);
    assert.doesNotMatch(parts.join(" "), /match intel/i, match.id);
  }
});

test("a match still to start shows no figures as if it had been played", () => {
  for (const match of football.filter((entry) => entry.status === "scheduled")) {
    const detail = matchDetailFor(match);
    const stats = text(renderToStaticMarkup(<StatsTab match={match} scoreboard={detail.scoreboard} />));
    assert.match(stats, /Line-ups an hour before kick-off/);
    if (!detail.scoreboard.preview) assert.doesNotMatch(stats, /possession|shots/i, match.id);
    assert.deepEqual(keyMoments(match, detail.scoreboard).filter((moment) => moment.kind === "goal"), [], match.id);
  }
});
