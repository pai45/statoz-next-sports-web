"use client";

import { useMemo } from "react";

import { useDailyRecords } from "../daily/daily-status";
import { todayKey } from "../daily/day";
import { useDuels } from "../duel/state/duel-store";
import { quizHistory, type QuizPlay } from "./quiz-history";

/** Empty until the browser's own records are read, as the prerendered page is. */
export function useQuizHistory(): QuizPlay[] {
  const records = useDailyRecords();
  const duels = useDuels();
  return useMemo(() => quizHistory(records, duels, todayKey()), [records, duels]);
}
