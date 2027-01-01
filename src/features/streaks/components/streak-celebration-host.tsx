"use client";

import { useEffect, useState, type ComponentType } from "react";

import { useAuthSession } from "@/features/auth/state/auth-session";
import { holdFullScreenMoment, useFullScreenMomentActive } from "@/shared/hooks";

import { presentStreakCelebration, usePendingStreakCelebration } from "../state/streak-store";
import type { StreakCelebration } from "../types";

type Moment = ComponentType<{ celebration: StreakCelebration; onDismiss: () => void }>;

export function StreakCelebrationHost() {
  const { status, email } = useAuthSession();
  const pending = usePendingStreakCelebration();
  const momentActive = useFullScreenMomentActive();
  if (status !== "authenticated") return null;
  return <SignedInCelebration key={email} pending={pending} momentActive={momentActive} />;
}

/** This stands on every page, so the celebration itself is only fetched when there is one. */
function SignedInCelebration({ pending, momentActive }: { pending: StreakCelebration | null; momentActive: boolean }) {
  const [shown, setShown] = useState<{ celebration: StreakCelebration; Moment: Moment } | null>(null);

  useEffect(() => {
    if (!pending || shown || momentActive) return;
    let active = true;
    // Let the activity commit its own result and claim the screen first.
    const timer = window.setTimeout(async () => {
      // Offline, the day still counts; only its celebration is missed.
      const loaded = await import("./streak-celebration").catch(() => null);
      if (!loaded || !active) return;
      presentStreakCelebration(pending, () => {
        if (!active) return false;
        setShown({ celebration: pending, Moment: loaded.StreakCelebration });
        return true;
      });
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [pending, shown, momentActive]);

  // Another moment, such as a new level, waits for this one.
  useEffect(() => (shown ? holdFullScreenMoment() : undefined), [shown]);

  return shown ? <shown.Moment celebration={shown.celebration} onDismiss={() => setShown(null)} /> : null;
}
