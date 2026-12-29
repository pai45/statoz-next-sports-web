"use client";

import type { CSSProperties } from "react";

import { BlockIcon, CheckIcon, CloseIcon } from "@statoz/design-system/web";
import type { PredictionVerdict, SettlementQuestionResult } from "@/domain/predictions";

import { BoostBadge } from "./quiz-flow";
import styles from "./prediction-overlays.module.css";

/** The moments of the quiz: a verdict landing, the score dial, and confetti. */

/** How long an answer stands alone before its result shows, and how long that stays. */
export const suspenseMs = 900;
export const verdictHoldMs = 1900;

export function VerdictLine({ result, verdict }: { result: SettlementQuestionResult; verdict: PredictionVerdict | null }) {
  const Icon = verdict === "correct" ? CheckIcon : verdict === "void" ? BlockIcon : CloseIcon;
  return (
    <div className={styles.verdict} data-verdict={verdict ?? undefined} role="status">
      {verdict ? (
        <>
          <i aria-hidden="true"><Icon size={20} /></i>
          <strong>{verdict === "correct" ? "Right" : verdict === "unanswered" ? "No answer" : "Missed"}</strong>
          {result.multiplier ? <BoostBadge multiplier={result.multiplier} /> : null}
          <b>+{result.earnedXp} XP</b>
        </>
      ) : null}
    </div>
  );
}

const arc = "M49.29 190.71A100 100 0 1 1 190.71 190.71";

/** The score in the games' dial: open at the bottom, filled as far as you got. */
export function ScoreDial({ correct, of }: { correct: number; of: number }) {
  return (
    <p className={styles.dial} data-full={correct === of || undefined}>
      <svg viewBox="0 0 240 240" aria-hidden="true">
        <path d={arc} />
        {correct > 0 ? <path d={arc} pathLength={100} strokeDasharray={`${(correct / of) * 100} 200`} /> : null}
      </svg>
      <span aria-hidden="true"><b>{correct}</b>/{of}</span>
      <small aria-hidden="true">right</small>
      <span className="sr-only">{correct} of {of} right</span>
    </p>
  );
}

export function Confetti() {
  return (
    <span className={styles.confetti} aria-hidden="true">
      {Array.from({ length: 22 }, (_, index) => <i key={index} style={{ "--at": index } as CSSProperties} />)}
    </span>
  );
}
