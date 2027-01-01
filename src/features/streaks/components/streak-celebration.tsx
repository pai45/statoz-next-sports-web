"use client";

import { useEffect, useRef } from "react";

import { Confetti, Cta, Quiet, Ways } from "@/features/games/shared/stage/stage";
import stage from "@/features/games/shared/stage/stage.module.css";

import { rewardName, rewardStanding, rewardStops } from "../road";
import { localDateFromKey, localDateKey, useStreakSnapshot } from "../state/streak-store";
import type { StreakCelebration as Celebration } from "../types";
import { RewardArt } from "./reward-art";
import { Week } from "./streak-days";
import { Count, Torch } from "./torch";
import { useClaim } from "./use-claim";
import styles from "./streak-celebration.module.css";

/**
 * The day's first game feeds the torch: it flares, the number turns over and
 * today's coin is struck onto the chain. A reward that this day reached is
 * handed over here and now.
 */
export function StreakCelebration({ celebration, onDismiss }: { celebration: Celebration; onDismiss: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const act = useRef<HTMLDivElement>(null);
  const snapshot = useStreakSnapshot();
  const { claimed, claim, reveal } = useClaim({ actionLabel: "Continue", onRevealed: onDismiss });
  const { date, streak, milestone } = celebration;
  const next = rewardStops(snapshot, streak).find(({ state }) => state === "next");
  const waiting = milestone && claimed !== milestone.days;

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    node.showModal();
    act.current?.querySelector<HTMLElement>("button, a")?.focus();
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      node.close();
      document.body.style.overflow = oldOverflow;
      if (previous?.isConnected && previous !== document.body && !previous.matches(":disabled")) {
        previous.focus({ preventScroll: true });
      } else {
        const heading = document.querySelector<HTMLElement>("main h1, h1");
        if (heading && !heading.hasAttribute("tabindex")) heading.tabIndex = -1;
        heading?.focus({ preventScroll: true });
      }
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-label={`${streak}-day streak`}
      onCancel={(event) => {
        event.preventDefault();
        onDismiss();
      }}
    >
      <div className={`${stage.stage} ${styles.moment}`} onClick={(event) => (event.target === event.currentTarget ? onDismiss() : undefined)}>
        <Torch
          fire="lit"
          moment={milestone ? "milestone" : "daily"}
          heading={
            <Count days={streak}>
              <span className="sr-only">{streak}</span>
              <span className={styles.turn} aria-hidden>
                {streak > 1 ? <i>{streak - 1}</i> : null}
                <b>{streak}</b>
              </span>
            </Count>
          }
        >
          <Week activeDays={snapshot.activeDays.overall} reference={localDateFromKey(date) ?? new Date()} stamp={date} />
          <p className="sr-only" role="status">{date === localDateKey() ? "Today is done" : "That day is done"}</p>
        </Torch>
        {milestone ? (
          <div className={styles.prize} data-taken={!waiting || undefined}>
            <RewardArt milestone={milestone} />
            <p role="status">
              <b>{rewardName(milestone)}</b>
              <span>{waiting ? `Your ${milestone.days}-day reward` : "Claimed"}</span>
            </p>
          </div>
        ) : next ? (
          <p className={styles.next}><b>{rewardName(next.milestone)}</b> {rewardStanding(next, streak)}</p>
        ) : null}
        <div ref={act} className={styles.act} data-gold={waiting ? true : undefined}>
          {waiting ? <Cta key="claim" title="Claim" onPress={() => claim(milestone.days)} /> : <Cta key="on" title="Continue" onPress={onDismiss} />}
          {milestone ? <Ways gone={!waiting}><Quiet onPress={onDismiss}>Later</Quiet></Ways> : null}
        </div>
        {claimed ? <Confetti /> : null}
      </div>
      {reveal}
    </dialog>
  );
}
