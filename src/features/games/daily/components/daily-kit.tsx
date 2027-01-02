"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, type ReactNode } from "react";

import type { Sport } from "@/domain/sports";

import arena from "../../quiz/components/arena.module.css";
import { RoundFrame } from "../../quiz/components/quiz-round";
import round from "../../quiz/components/quiz-round.module.css";
import { dailyNumberFor } from "../day";
import { sportNames } from "../share";

/** Leaves a daily: back to where it was opened from, else the sport's hub. */
export function useDailyLeave(sport: Sport): () => void {
  const router = useRouter();
  return useCallback(() => {
    if (window.history.length > 1) router.back();
    else router.push(`/quiz/${sport}`);
  }, [router, sport]);
}

/** A plain page for a day that cannot be played. The quizzes themselves play on the shared stage. */
export function DailyFrame({ sport, title, dayKey, children }: { sport: Sport; title: string; dayKey: string | null; children: ReactNode }) {
  const leave = useDailyLeave(sport);
  return (
    <RoundFrame sport={sport} title={title} subtitle={dayKey ? `${sportNames[sport]} · #${dailyNumberFor(dayKey)}` : sportNames[sport]} onExit={leave} exitLabel={`Leave ${title}`}>
      {children}
    </RoundFrame>
  );
}

/** A centred status line inside the frame, for loading and unavailable states. */
export function DailyNotice({ sport, children }: { sport: Sport; children: ReactNode }) {
  return (
    <div className={round.intro}>
      <p role="status">{children}</p>
      <Link href={`/quiz/${sport}`} className={arena.secondary}>
        Back to today’s games
      </Link>
    </div>
  );
}
