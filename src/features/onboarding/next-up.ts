import { sportOrder, type Sport } from "@/domain/sports";
import type { DailyCardStatus } from "@/features/games/daily/daily-status";
import { quizTitle, quizzesFor, tallyOf } from "@/features/games/hub/rows";
import { nextQuiz } from "@/features/games/shared/stage/next-quiz";
import type { GameId } from "@/features/games/types";
import { dailyGamesFor, gameForHref, gameRegistry, sportForGame } from "@/mocks/games";

type StatusOf = (game: GameId) => DailyCardStatus;
export type NextUp = { label: string; href: string };

/** The pages somebody can have come from, and what the button back to them says. */
const places: readonly (readonly [RegExp, string])[] = [
  [/^\/shop/, "Open the Shop"],
  [/^\/picks/, "Back to your pick"],
  [/^\/matches\/[^/]+\/fantasy/, "Pick your team"],
  [/^\/matches/, "Back to the match"],
  [/^\/challenge/, "Challenge a friend"],
  [/^\/leaderboard/, "See the Leaderboard"],
  [/^\/streaks/, "See your streak"],
  [/^\/friends/, "Find your friends"],
  [/^\/profile/, "See your profile"],
];

const pathOf = (returnTo: string) => returnTo.split(/[?#]/)[0].replace(/(.)\/$/, "$1");

/**
 * Where a new player goes from the coins. To what they were about to do, if
 * that is still there to do: a quiz that is done leads to the next one, and
 * somebody who only pressed Log in gets today's Daily Quiz.
 */
export function nextUp(returnTo: string, sport: Sport, statusOf: StatusOf): NextUp {
  const state = (game: GameId) => statusOf(game).state;
  const path = pathOf(returnTo), from = gameForHref(path)?.game;
  const play = (game: GameId) => ({ label: `Play ${gameRegistry[game].format === "daily-quiz" ? "the " : ""}${quizTitle(game)}`, href: gameRegistry[game].href });

  if (from && state(from) !== "done") return { ...play(from), href: returnTo };
  if (from || path === "/" || path.startsWith("/quiz")) {
    const on = (from && sportForGame(from)) ?? sportOrder.find((name) => path === `/quiz/${name}`) ?? sport, quizzes = quizzesFor(on);
    const daily = dailyGamesFor(on)[0];
    if (!from && daily && state(daily) !== "done") return play(daily);
    const next = nextQuiz(quizzes, from ?? daily ?? quizzes[0], state);
    if (next) return { label: `Next: ${quizTitle(next)}`, href: gameRegistry[next].href };
  }
  return { label: places.find(([page]) => page.test(path))?.[1] ?? "Let's go", href: returnTo };
}

/** The quiz they played as a guest, which has moved in with them: its name and how far it got. */
export function playedQuiz(returnTo: string, statusOf: StatusOf): { name: string; tally: string } | null {
  const game = gameForHref(pathOf(returnTo))?.game;
  const tally = game && tallyOf(statusOf(game));
  return game && tally ? { name: quizTitle(game), tally: `${tally.count}/${tally.of}` } : null;
}
