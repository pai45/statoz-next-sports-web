import { dailyNumberFor } from "../../daily/day";
import { sportEmojiFor } from "../../daily/share";
import type { GuessPlayerDayRecord, GuessPlayerPuzzle } from "../types";
import { effectiveWon } from "./archive";

/** The result without the answer: a row per clue, then whether the guess on it was right. */
export function buildShareText(record: GuessPlayerDayRecord, puzzle: GuessPlayerPuzzle): string {
  const won = effectiveWon(record);
  const guesses = Math.min(6, Math.max(0, record.guessedPlayerIds.length));
  const revealed = Math.min(6, Math.max(1, record.revealedClueCount));
  const rows = Array.from({ length: 6 }, (_, index) => {
    const guess = index >= guesses ? "⬛" : won && index === guesses - 1 ? "🟩" : "🟥";
    return `${index < revealed ? "🟪" : "⬛"}${guess}`;
  }).join("\n");
  return `StatOz Guess the Player ${sportEmojiFor(puzzle.sport)} #${dailyNumberFor(record.dayKey)} ${won ? `${guesses}/6` : "X/6"}\n${rows}`;
}
