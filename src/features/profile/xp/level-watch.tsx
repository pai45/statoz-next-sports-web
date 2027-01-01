"use client";

import { useEffect, useState } from "react";

import { usePendingStreakCelebration } from "@/features/streaks/state/streak-store";
import { useFullScreenMomentActive } from "@/shared/hooks";

import { usePlayerProgress } from "../state/player-progress";
import { markLevelSeen, useKeepXpDays, useXpDays, useXpGains } from "../state/xp-days";
import { LevelUp } from "./level-up";

/** Writes down the day of every XP, and celebrates a new level on whatever page you are, once nothing else has the screen. */
export function LevelWatch() {
  const { level } = usePlayerProgress();
  useKeepXpDays(useXpGains(), true);
  const { level: seen } = useXpDays();
  const taken = useFullScreenMomentActive();
  const streak = usePendingStreakCelebration() !== null;
  const [shown, setShown] = useState<{ from: number; to: number } | null>(null);

  useEffect(() => {
    // The first look only takes note, and so does one after a fresh start.
    if (seen === null || level < seen) markLevelSeen(level);
    if (seen === null || level <= seen || shown || taken || streak) return;
    const timer = window.setTimeout(() => {
      setShown({ from: seen, to: level });
      markLevelSeen(level);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [level, seen, shown, taken, streak]);

  return shown ? <LevelUp {...shown} onDone={() => setShown(null)} /> : null;
}
