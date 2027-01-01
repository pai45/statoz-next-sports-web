"use client";

import { useState } from "react";

import { FlagIcon, LockIcon, ScheduleIcon } from "@statoz/design-system/web";
import type { SportMatch } from "@/domain/matches";
import { isContestQuiz, type PredictionQuiz } from "@/domain/predictions";
import { useEconomy } from "@/features/economy";
import editorial from "@/features/matches/components/editorial-discovery.module.css";
import { useEditorialSingleColumn } from "@/features/matches/editorial-layout";
import { matchDemoAnchor } from "@/mocks/matches";
import { useDemoNow } from "@/shared/hooks";

import { lockCountdown } from "../lock-countdown";
import { predictionFor, usePredictions } from "../state/prediction-store";
import { useOpenQuiz } from "../state/use-open-quiz";
import { QuizHubCard } from "./quiz-hub-card";
import styles from "./predictions.module.css";

/**
 * The PREDICT tab.
 *
 * The tab owns the quiz-set hub. Opening a quiz pushes the dedicated fullscreen
 * route, matching the app while keeping each quiz directly addressable on web.
 */

export function MatchPredictTab({
  match,
  quizzes,
}: {
  match: SportMatch;
  quizzes: PredictionQuiz[];
}) {
  const [notice, setNotice] = useState<string | null>(null);

  if (quizzes.length === 0) {
    return (
      <div className={styles.empty}>
        <LockIcon size={28} aria-hidden="true" />
        <h2>Quiz not live yet</h2>
        <p>Prediction questions will appear here when this match opens.</p>
      </div>
    );
  }

  return (
    <QuizHub
      match={match}
      quizzes={quizzes}
      notice={notice}
      onNotice={setNotice}
    />
  );
}

/* ---- The hub --------------------------------------------------------------- */

function QuizHub({
  match,
  quizzes,
  notice,
  onNotice,
}: {
  match: SportMatch;
  quizzes: PredictionQuiz[];
  notice: string | null;
  onNotice: (message: string | null) => void;
}) {
  const singleColumn=useEditorialSingleColumn();
  const predictions = usePredictions();
  const economy = useEconomy();
  const open = useOpenQuiz(match, onNotice);
  const now = useDemoNow(matchDemoAnchor);
  const untilLockMs = Math.max(0, Date.parse(match.kickoff) - (now ?? Date.parse(matchDemoAnchor)));

  return (
    <div className={styles.hub}>
      <LockLine match={match} untilLockMs={untilLockMs} hydrated={now != null} />
      {notice ? <p role="status" className={styles.reviewNotice}>{notice}</p> : null}
      <div data-single={singleColumn||undefined} className={`${styles.hubList} ${match.status === "finished" && match.sport !== "tennis" && quizzes.every(q => {const p=predictionFor(predictions,match.id,q.id);return p!=null && p.status!=="settled";}) ? editorial.pairedReveals : ""} px-5 pt-4 pb-16`}>
        {quizzes.map((quiz, index) => (
          <QuizHubCard
            key={quiz.id}
            match={match}
            quiz={quiz}
            index={index + 1}
            prediction={predictionFor(predictions, match.id, quiz.id)}
            coins={isContestQuiz(quiz) ? economy.coins : undefined}
            now={now ?? undefined}
            onOpen={() => open(quiz.id)}
            onBlocked={onNotice}
          />
        ))}
      </div>
    </div>
  );
}

/* ---- The hub's lock clock --------------------------------------------------- */

function LockLine({
  match,
  untilLockMs,
  hydrated,
}: {
  match: SportMatch;
  untilLockMs: number;
  hydrated: boolean;
}) {
  // Until the clock hydrates a scheduled match reads as upcoming, never locked.
  const upcoming = match.status === "scheduled" && (!hydrated || untilLockMs > 0);
  const [Icon, text, color] = upcoming
    ? [ScheduleIcon, `QUIZ LOCKS IN ${lockCountdown(hydrated ? untilLockMs : null).toUpperCase()}`, "var(--ds-color-accent-gold)"] as const
    : match.status === "finished"
      ? [FlagIcon, "MATCH ENDED", "var(--ds-color-text-muted)"] as const
      : [LockIcon, "PREDICTIONS LOCKED", "var(--ds-color-danger)"] as const;

  return (
    <span className={styles.lockLine} style={{ color }}>
      <Icon size={13} aria-hidden="true" />
      <span className={styles.tabular}>{text}</span>
    </span>
  );
}
