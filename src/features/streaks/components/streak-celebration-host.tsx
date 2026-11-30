"use client";

import { useEffect, useRef, useState } from "react";

import { CheckIcon, MedalIcon, accentVar } from "@statoz/design-system/web";
import { Button } from "@/design-system/components/actions/button/button";
import { useAuthSession } from "@/features/auth";
import { useFullScreenMomentActive } from "@/shared/hooks";

import {
  localDateFromKey,
  localDateKey,
  presentStreakCelebration,
  usePendingStreakCelebration,
  useStreakSnapshot,
} from "../state/streak-store";
import type { StreakCelebration } from "../types";
import { StreakFlame } from "./streak-flame";
import { StreakWeek } from "./streak-week";
import styles from "./streak-celebration.module.css";

export function StreakCelebrationHost() {
  const { status, email } = useAuthSession();
  const pending = usePendingStreakCelebration();
  const momentActive = useFullScreenMomentActive();
  if (status !== "authenticated") return null;
  return <SignedInCelebration key={email} pending={pending} momentActive={momentActive} />;
}

function SignedInCelebration({ pending, momentActive }: {
  pending: StreakCelebration | null;
  momentActive: boolean;
}) {
  const [celebration, setCelebration] = useState<StreakCelebration | null>(null);

  useEffect(() => {
    if (!pending || celebration || momentActive) return;
    let active = true;
    // Let the activity commit its own result and claim the screen first.
    const timer = window.setTimeout(() => {
      presentStreakCelebration(pending, () => {
        if (!active) return false;
        setCelebration(pending);
        return true;
      });
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [pending, celebration, momentActive]);

  if (!celebration) return null;
  return <CelebrationDialog celebration={celebration} onDismiss={() => setCelebration(null)} />;
}

function CelebrationDialog({ celebration, onDismiss }: {
  celebration: StreakCelebration;
  onDismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const snapshot = useStreakSnapshot();
  const { date, streak, milestone } = celebration;
  const reference = localDateFromKey(date) ?? new Date();

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    node.showModal();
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
      aria-labelledby="streak-celebration-title"
      aria-describedby="streak-celebration-status"
      onCancel={(event) => {
        event.preventDefault();
        onDismiss();
      }}
    >
      <div className={styles.panel} data-milestone={Boolean(milestone) || undefined}>
        <div className={styles.flame}>
          <span className={styles.burst} aria-hidden="true" />
          <StreakFlame size={146} moment={milestone ? "milestone" : "daily"} />
        </div>
        <h2 id="streak-celebration-title" className={styles.heading}>
          <span className="sr-only">{streak}-day streak</span>
          <span className={styles.count} aria-hidden="true">
            {streak > 1 ? <span className={styles.previous}>{streak - 1}</span> : null}
            <span className={styles.earned}>{streak}</span>
          </span>
          <span aria-hidden="true">day streak</span>
        </h2>
        <p id="streak-celebration-status" className={styles.status}>
          <CheckIcon size={16} aria-hidden="true" />
          {date === localDateKey() ? "Today complete" : "Day complete"}
        </p>

        <StreakWeek activeDays={snapshot.activeDays.overall} reference={reference} revealDay={date} />

        {milestone ? (
          <p className={styles.reward}>
            <MedalIcon size={19} aria-hidden="true" />
            <span>{milestone.days}-day reward unlocked <span aria-hidden="true">·</span> {milestone.rewardLabel}</span>
          </p>
        ) : null}

        <div className={styles.action}>
          <Button onClick={onDismiss} size="lg" accent={accentVar("gold")} fullWidth>
            Continue
          </Button>
        </div>
      </div>
    </dialog>
  );
}
