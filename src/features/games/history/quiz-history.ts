import { sportOrder, type Sport } from "@/domain/sports";
import { dailyGamesFor, gameRegistry } from "@/mocks/games";

import { dailyDaysOf, dailyStatusOn, type DailyRecords } from "../daily/daily-status";
import { dayKeyFor } from "../daily/day";
import { duelLength, rightIn } from "../duel/engine/duel";
import { duelResult, isDuelDone, type Duel } from "../duel/state/duel-store";
import type { GameId } from "../types";

/** One finished quiz, as the history tells it. */
export type QuizPlay = {
  id: string;
  sport: Sport;
  /** The daily game it was, or a duel. */
  game: GameId | "duel";
  name: string;
  /** Who a duel was against. */
  opponent?: string;
  dayKey: string;
  score: string;
  /** Solved, won or all right; missed or lost. Anything between is neither. */
  tone?: "hit" | "miss";
  /** Where the result can still be looked at. */
  href?: string;
};

const calm = (label: string) => label[0] + label.slice(1).toLowerCase();
/** `WHO ARE YA?` as it is written in a sentence. */
const named = (title: string) => title.toLowerCase().replace(/(^|\s)(?!or\b|the\b)[a-z]/g, (letter) => letter.toUpperCase());

/**
 * Every quiz finished in this browser, newest day first. It reads the quizzes'
 * own records, so nothing is in it that was not played. Arcade games are not
 * quizzes, and a quiz left half way is not history yet.
 */
export function quizHistory(records: DailyRecords, duels: readonly Duel[], today: string): QuizPlay[] {
  const dailies = sportOrder.flatMap((sport) => dailyGamesFor(sport).flatMap((game) => dailyDaysOf(records, game).flatMap((dayKey): QuizPlay[] => {
    const status = dailyStatusOn(records, game, dayKey);
    if (status.state !== "done") return [];
    return [{
      id: `${game}:${dayKey}`, sport, game, dayKey,
      name: named(gameRegistry[game].title),
      score: calm(status.label),
      tone: status.won ? "hit" : status.label === "MISSED" ? "miss" : undefined,
      // A game keeps its board for the day, so only today's opens on its result.
      href: dayKey === today ? gameRegistry[game].href : undefined,
    }];
  })));
  const against = [...duels].reverse().filter(isDuelDone).map((duel): QuizPlay => {
    const result = duelResult(duel), mine = rightIn(duel.mine);
    return {
      id: duel.id, sport: duel.sport, game: "duel", dayKey: dayKeyFor(new Date(duel.startedAt)),
      name: "Five Questions",
      opponent: duel.opponent || undefined,
      score: result ? `${mine}–${rightIn(duel.theirs)}` : `${mine}/${duelLength}`,
      tone: result === "won" ? "hit" : result === "lost" ? "miss" : undefined,
      href: `/challenge?duel=${encodeURIComponent(duel.id)}`,
    };
  });
  // Sorting is stable: within a day the duels come newest first, then the day's games in the order of the Quiz tab.
  return [...against, ...dailies].sort((a, b) => b.dayKey.localeCompare(a.dayKey));
}
