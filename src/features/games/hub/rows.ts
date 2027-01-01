import type { AccentName } from "@statoz/design-system/web";
import { sportOrder, type Sport } from "@/domain/sports";
import { dailyGamesFor, gameRegistry, quizPathsGameFor } from "@/mocks/games";

import type { DailyCardStatus } from "../daily/daily-status";
import type { GameFormat, GameId } from "../types";

/** One row of podiums under its name in lights. */
export type HubRow = {
  title: string;
  accent: AccentName;
  games: GameId[];
  /** What the row's title leaves unsaid about each game: its sport, its own name, or both. */
  names: "sport" | "game" | "both";
};

const rows: (Omit<HubRow, "games"> & { formats: GameFormat[] })[] = [
  { title: "Daily Quiz", accent: "cyan", names: "sport", formats: ["daily-quiz"] },
  { title: "Who Are Ya?", accent: "orange", names: "sport", formats: ["who-are-ya"] },
  { title: "Higher or Lower", accent: "lime", names: "sport", formats: ["higher-lower"] },
  { title: "Guess the Player", accent: "game-guess-player", names: "sport", formats: ["guess-player"] },
  { title: "Football Puzzles", accent: "gold", names: "game", formats: ["connections", "grid", "bingo"] },
  { title: "Knowledge Arena", accent: "game-football-quiz", names: "sport", formats: ["quiz-paths"] },
];

/** A sport's quizzes: today's games, then its Knowledge Arena. */
export function quizzesFor(sport: Sport): GameId[] {
  return [...dailyGamesFor(sport), quizPathsGameFor(sport)].filter((game) => game !== null);
}

/**
 * Every sport's quizzes, a row for each kind. A game left half played moves up
 * to Keep Playing, right after the first row. A row with nothing left in it goes.
 */
export function trendingRows(statusOf: (game: GameId) => DailyCardStatus): HubRow[] {
  const all = sportOrder.flatMap(quizzesFor);
  const started = all.filter((game) => statusOf(game).state === "in-progress");
  const [first, ...rest] = rows.map(({ formats, ...row }): HubRow => ({
    ...row,
    games: formats.flatMap((format) => all.filter((game) => gameRegistry[game].format === format && !started.includes(game))),
  }));
  return [first, { title: "Keep Playing", accent: "gold", names: "both", games: started } satisfies HubRow, ...rest].filter((row) => row.games.length > 0);
}

/** A game's own name. Its sport is already said by the tab, the row or the line below. */
export function quizName(game: GameId): string {
  const { format, title } = gameRegistry[game];
  return format === "quiz-paths" ? "Knowledge Arena" : title.replace(/^FOOTBALL /, "");
}

/** The same name as it is read in a sentence or on a button: the registry shouts. */
export const quizTitle = (game: GameId): string => quizName(game).toLowerCase().replace(/(^|\s)(?!or\b|the\b)\p{L}/gu, (letter) => letter.toUpperCase());

/** "3/5 ANSWERED" as 3 of 5. Null where a result has no count, such as a missed player. */
export function tallyOf(status: DailyCardStatus): { count: number; of: number } | null {
  const [, count, of] = (status.state !== "new" && /(\d+)\/(\d+)/.exec(status.label)) || [];
  return of ? { count: Number(count), of: Number(of) } : null;
}
