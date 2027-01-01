"use client";

import { useEffect, useState } from "react";

import { usePendingStreakCelebration } from "@/features/streaks/state/streak-store";
import { useFullScreenMomentActive } from "@/shared/hooks";

import type { MedalStanding } from "../data/medals";
import { usePlayed } from "../state/medals";
import { usePlayerProgress } from "../state/player-progress";
import { saveMedalsSeen, useProfileIdentity } from "../state/profile-identity";
import { useXpDays } from "../state/xp-days";
import { MedalWon } from "./medal-won";

/** Celebrates a medal on whatever page you are, after a new level and once nothing else is open. */
export function MedalWatch() {
  const { medals } = usePlayed(), { medalsSeen: seen } = useProfileIdentity(), { level } = usePlayerProgress(), { level: levelSeen } = useXpDays();
  const busy = useFullScreenMomentActive(), streak = usePendingStreakCelebration() !== null, levelling = levelSeen !== null && level > levelSeen;
  const [shown, setShown] = useState<MedalStanding[] | null>(null);

  useEffect(() => {
    const now = Object.fromEntries(medals.map(({ id, tier }) => [id, tier]));
    // The first look only takes note: what was won before there were medals is in the cabinet.
    if (!seen) { saveMedalsSeen(now); return; }
    const won = medals.filter(({ id, tier }) => tier > (seen[id] ?? 0)).sort((a, b) => b.tier - a.tier);
    if (!won.length || shown || busy || streak || levelling) return;
    const timer = window.setInterval(() => {
      // They are in the middle of something, such as opening their results.
      if (document.querySelector("dialog[open]")) return;
      window.clearInterval(timer);
      saveMedalsSeen({ ...seen, ...now });
      setShown(won);
    }, 700);
    return () => window.clearInterval(timer);
  }, [medals, seen, shown, busy, streak, levelling]);

  return shown ? <MedalWon medal={shown[0]} others={shown.slice(1)} onDone={() => setShown(null)} /> : null;
}
