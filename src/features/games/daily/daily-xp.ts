import { gameRegistry, sportForGame } from "@/mocks/games";

import { maxMistakes } from "../connections/constants";
import { connectionsDayFor, connectionsXp } from "../connections/state/connections-store";
import { dailyQuizMix, speedBonusXp } from "../daily-quiz/constants";
import { dailyQuizDayFor } from "../daily-quiz/state/daily-quiz-store";
import { gridDayFor, gridXp } from "../grid/state/grid-store";
import { maxAttempts } from "../guess-player/constants";
import { archiveFor } from "../guess-player/state/guess-player-store";
import { dailyRounds, higherLowerXp } from "../higher-lower/constants";
import { higherLowerDayFor } from "../higher-lower/state/higher-lower-store";
import { modeRewards } from "../quiz/constants";
import type { GameId } from "../types";
import { isWhoAreYaSport, whoAreYaXp } from "../who-are-ya/constants";
import { whoAreYaDayFor } from "../who-are-ya/state/who-are-ya-store";
import type { DailyRecords } from "./daily-status";

/** What a daily quiz paid on one day, by the rule its own total is added up with. */
export function dailyXpOn(records: DailyRecords, game: GameId, dayKey: string): number {
  const sport = sportForGame(game);
  if (!sport) return 0;
  switch (gameRegistry[game].format) {
    case "daily-quiz":
      return dailyQuizDayFor(records.quiz, sport, dayKey)?.answers.reduce((sum, { xp }) => sum + xp, 0) ?? 0;
    case "guess-player":
      return sport === "football" || sport === "cricket" || sport === "basketball" ? archiveFor(records.guess, sport).resultsByDay[dayKey]?.xpEarned ?? 0 : 0;
    case "who-are-ya": {
      const day = isWhoAreYaSport(sport) ? whoAreYaDayFor(records.whoAreYa, sport, dayKey) : undefined;
      return day && day.status !== "playing" ? whoAreYaXp(day.status === "won", day.guessIds.length) : 0;
    }
    case "higher-lower": {
      const calls = higherLowerDayFor(records.higherLower, sport, dayKey)?.calls ?? [];
      return higherLowerXp(calls.filter(Boolean).length, calls.length >= dailyRounds ? dailyRounds : 0);
    }
    case "connections": {
      const day = connectionsDayFor(records.connections, dayKey);
      return day ? connectionsXp(day) : 0;
    }
    case "grid":
      return gridXp(Object.keys(gridDayFor(records.grid, dayKey)?.cells ?? {}).length);
    default:
      return 0;
  }
}

/** The most a quiz can pay in a day. */
export function mostXp(game: GameId): number {
  switch (gameRegistry[game].format) {
    case "daily-quiz":
      return dailyQuizMix.reduce((sum, { mode, count }) => sum + count * (modeRewards[mode] + speedBonusXp), 0);
    case "guess-player":
      return 20 + maxAttempts * 5;
    case "who-are-ya":
      return whoAreYaXp(true, 1);
    case "higher-lower":
      return higherLowerXp(dailyRounds, dailyRounds);
    case "connections":
      return 8 + maxMistakes;
    case "grid":
      return gridXp(9);
    default:
      return 0;
  }
}
