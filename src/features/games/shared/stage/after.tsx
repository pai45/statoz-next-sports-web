"use client";

import { useState, type ReactNode } from "react";

import { BrandIcon } from "@statoz/design-system/web";
import type { Sport } from "@/domain/sports";
import { useAuthSession, useRequireAuth } from "@/features/auth";
import { DuelRow } from "@/features/duels/components/duel-row";
import { currentStreak, useStreakSnapshot } from "@/features/streaks";
import { gameRegistry } from "@/mocks/games";

import { shareResult, type ShareOutcome } from "../../daily/share";
import { useDailyBoard } from "../../daily/daily-status";
import { useDailyCountdown, useDayKey } from "../../daily/use-countdown";
import { quizTitle, quizzesFor } from "../../hub/rows";
import type { GameId } from "../../types";
import { nextQuiz } from "./next-quiz";
import { Cta, Quiet, Ways } from "./stage";
import styles from "./stage.module.css";

/**
 * Under a result: the next game of the day, which is the way on, then the
 * friends to duel with the score, everything else in quiet words, and when this one comes round again. A guest
 * has a streak to lose, so that comes first.
 */
export function After({ sport, game, share, again, children }: {
  sport: Sport;
  game: GameId;
  /** What the share sheet or the clipboard gets. */
  share: string;
  /** "Next grid in", before the clock. Leave it out for a day that has passed. */
  again?: string;
  /** What this game has besides: another mode, its past days. */
  children?: ReactNode;
}) {
  const [shared, setShared] = useState<ShareOutcome | null>(null);
  const session = useAuthSession();
  const requireAuth = useRequireAuth();
  const guest = session.status === "guest";
  const board = useDailyBoard(useDayKey());
  const next = nextQuiz(quizzesFor(sport).filter((id) => !guest || gameRegistry[id].guestPlayable), game, (id) => board.statusOf(id).state);
  const { done, total } = board.progressFor(sport);
  const streak = currentStreak(useStreakSnapshot(), "overall");

  return (
    <div className={styles.after}>
      {guest && streak > 0 ? (
        <button type="button" className={styles.keep} onClick={() => requireAuth({ intent: "keep your streak", streak: true })}>
          <BrandIcon name="streak" size={34} alt="" />
          <span>Keep your {streak}-day streak</span>
          <b>Log in</b>
        </button>
      ) : null}
      {next ? <Cta title={<>Next: {quizTitle(next)}</>} note={done >= total ? `All ${total} done today` : `${done} of ${total} done today`} href={gameRegistry[next].href} /> : null}
      <Ways>
        {again ? <DuelRow game={game} /> : null}
        {children}
        <Quiet onPress={async () => setShared(await shareResult(share))}>{shared === "copied" ? "Copied" : shared === "shared" ? "Shared" : "Share"}</Quiet>
        <Quiet href={`/quiz/${sport}`}>All games</Quiet>
      </Ways>
      {again && !guest ? <Again>{again}</Again> : null}
    </div>
  );
}

function Again({ children }: { children: ReactNode }) {
  const { countdown } = useDailyCountdown();
  return (
    <p className={styles.again}>
      {countdown ? (
        <>
          {children} <b>{countdown}</b>
        </>
      ) : null}
    </p>
  );
}
