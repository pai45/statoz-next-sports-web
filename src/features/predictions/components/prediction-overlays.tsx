"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";

import { ArrowRightIcon, CheckIcon, LockIcon, TrophyIcon } from "@statoz/design-system/web";
import { Button } from "@/design-system/components/actions/button/button";
import type { SportMatch } from "@/domain/matches";
import {
  predictionCardVerdicts,
  predictionMultiplierById,
  type PredictionQuiz,
  type PredictionVerdict,
  type SettlementQuestionResult,
  type UserPrediction,
} from "@/domain/predictions";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { useFullScreenMoment, usePrefersReducedMotion } from "@/shared/hooks";

import type { SettlementOutcome } from "../state/prediction-store";
import styles from "./prediction-overlays.module.css";

const flipMs = 320;
const lockLeadMs = 180;
const lockHoldMs = 1250;
/*
 * The results reveal is read, not glanced at: each card carries the question,
 * the pick and the official answer. A slower turn and a long hold give the
 * player time to take every verdict in; "Skip to summary" stays for anyone
 * who wants to move faster.
 */
const verdictLeadMs = 450;
const verdictFlipMs = 700;
const verdictHoldMs = 3200;

type MomentProps = {
  restoreFocus: RefObject<HTMLParagraphElement | null>;
  onDone: () => void;
};

function MomentDialog({
  title,
  variant,
  restoreFocus,
  actionLabel,
  onAction,
  onEscape,
  children,
}: {
  title: string;
  variant: "lock" | "reveal" | "summary";
  restoreFocus: MomentProps["restoreFocus"];
  actionLabel: string;
  onAction: () => void;
  onEscape: () => void;
  children: ReactNode;
}) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useFullScreenMoment();

  useLayoutEffect(() => {
    const node = dialog.current;
    const review = restoreFocus.current;
    if (!node) return;
    node.showModal();
    return () => {
      node.close();
      if (review?.isConnected) review.focus({ preventScroll: true });
    };
  }, [restoreFocus]);

  useLayoutEffect(() => {
    heading.current?.focus();
  }, [variant]);

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby={titleId}
      data-variant={variant}
      onCancel={(event) => {
        event.preventDefault();
        onEscape();
      }}
    >
      <div className={styles.body}>
        <h2 id={titleId} ref={heading} tabIndex={-1} className={styles.title}>{title}</h2>
        {children}
      </div>
      <footer className={styles.footer}>
        <Button onClick={onAction} trailingIcon={<ArrowRightIcon size={16} />}>
          {actionLabel}
        </Button>
      </footer>
    </dialog>
  );
}

function Fixture({ match }: { match: SportMatch }) {
  if (match.sport === "motorsport") return <p className={styles.fixture}>{match.home.name}</p>;

  return (
    <div className={styles.fixture}>
      <span aria-hidden="true"><TeamBadge team={match.home} size={32} /></span>
      <span>{match.home.shortName} vs {match.away.shortName}</span>
      <span aria-hidden="true"><TeamBadge team={match.away} size={32} /></span>
    </div>
  );
}

function FlipCard({
  leadMs,
  durationMs = flipMs,
  revealed,
  tone,
  before,
  after,
}: {
  leadMs: number;
  durationMs?: number;
  revealed: boolean;
  tone: "seal" | "correct" | "wrong" | "neutral";
  before: ReactNode;
  after: ReactNode;
}) {
  return (
    <div
      className={styles.cardStage}
      data-tone={tone}
      data-revealed={revealed}
      style={{ "--flip-lead": `${leadMs}ms`, "--flip-duration": `${durationMs}ms` } as CSSProperties}
    >
      <div className={styles.card}>
        <div className={`${styles.face} ${styles.cardBack}`} aria-hidden={revealed}>{before}</div>
        <div className={`${styles.face} ${styles.cardFront}`} aria-hidden={!revealed}>{after}</div>
      </div>
    </div>
  );
}

export function PredictionLockedOverlay({
  match,
  potentialXp,
  count,
  automatic,
  restoreFocus,
  onDone,
}: MomentProps & {
  match: SportMatch;
  potentialXp: number;
  count: number;
  automatic: boolean;
}) {
  const reduced = usePrefersReducedMotion();
  const [sealed, setSealed] = useState(false);
  const done = useRef(onDone);

  useLayoutEffect(() => {
    done.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const stamp = window.setTimeout(() => setSealed(true), lockLeadMs + flipMs / 2);
    const finish = window.setTimeout(() => done.current(), lockHoldMs);
    return () => {
      window.clearTimeout(stamp);
      window.clearTimeout(finish);
    };
  }, []);

  return (
    <MomentDialog
      title={automatic ? "Kickoff lock activated" : "Prediction locked"}
      variant="lock"
      restoreFocus={restoreFocus}
      actionLabel="Continue"
      onAction={onDone}
      onEscape={onDone}
    >
      <FlipCard
        leadMs={lockLeadMs}
        revealed={reduced || sealed}
        tone="seal"
        before={
          <div className={styles.cardCenter}>
            <LockIcon size={36} aria-hidden="true" />
            <Fixture match={match} />
          </div>
        }
        after={
          <div className={styles.cardCenter}>
            <span className={styles.sealMark}><CheckIcon size={38} aria-hidden="true" /></span>
            <p className={styles.sealCount}>{count} {count === 1 ? "answer" : "answers"} sealed</p>
            <p className={styles.xp}>Up to {potentialXp} XP</p>
          </div>
        }
      />
    </MomentDialog>
  );
}

export function SettlementRevealOverlay({
  match,
  quiz,
  prediction,
  outcome,
  isContest,
  restoreFocus,
  onDone,
}: MomentProps & {
  match: SportMatch;
  quiz: PredictionQuiz;
  prediction: UserPrediction;
  outcome: SettlementOutcome;
  isContest: boolean;
}) {
  const reduced = usePrefersReducedMotion();
  const { results } = outcome;
  const [index, setIndex] = useState(reduced ? results.length : 0);
  const [revealedCount, setRevealedCount] = useState(0);
  if (reduced && index < results.length) setIndex(results.length);

  const result = results[index];
  const question = quiz.questions[index];
  const onSummary = !result || !question;

  useEffect(() => {
    if (onSummary) return;
    const showFace = window.setTimeout(() => setRevealedCount(index + 1), verdictLeadMs + verdictFlipMs / 2);
    const nextCard = window.setTimeout(() => setIndex(index + 1), verdictLeadMs + verdictFlipMs + verdictHoldMs);
    return () => {
      window.clearTimeout(showFace);
      window.clearTimeout(nextCard);
    };
  }, [index, onSummary]);

  const toSummary = () => setIndex(results.length);
  const perfect = results.length > 0 && outcome.correctCount === results.length;
  const verdict = predictionCardVerdicts(quiz, prediction)[index];
  const revealedXp = results.slice(0, revealedCount).reduce((sum, entry) => sum + entry.earnedXp, 0);

  return (
    <MomentDialog
      title={onSummary ? (perfect ? "Perfect quiz" : "Prediction settled") : "Results are in"}
      variant={onSummary ? "summary" : "reveal"}
      restoreFocus={restoreFocus}
      actionLabel={onSummary ? "Continue" : "Skip to summary"}
      onAction={onSummary ? onDone : toSummary}
      onEscape={onSummary ? onDone : toSummary}
    >
      {onSummary ? (
        <SettlementSummary outcome={outcome} isContest={isContest} celebrated={perfect || outcome.prizeOz > 0} />
      ) : (
        <>
          <Fixture match={match} />
          <div className={styles.progress}>
            <p role="status" className={styles.progressText}>
              <span>{revealedCount} / {results.length} revealed</span>
              <strong className={styles.xp}>+{revealedXp} XP</strong>
            </p>
            <div className={styles.progressTrack} aria-hidden="true">
              <span style={{ transform: `scaleX(${revealedCount / results.length})` }} />
            </div>
          </div>
          <FlipCard
            key={question.id}
            leadMs={verdictLeadMs}
            durationMs={verdictFlipMs}
            revealed={revealedCount > index}
            tone={verdict === "correct" || verdict === "wrong" ? verdict : "neutral"}
            before={
              <div className={styles.cardCenter}>
                <LockIcon size={32} aria-hidden="true" />
                <p className={styles.cardNumber}>Question {index + 1} of {results.length}</p>
              </div>
            }
            after={<VerdictFace index={index} result={result} verdict={verdict} />}
          />
        </>
      )}
    </MomentDialog>
  );
}

const verdictLabels: Record<PredictionVerdict, string> = {
  correct: "Correct",
  wrong: "Missed",
  void: "Void",
  unanswered: "Unanswered",
  pending: "Pending",
};

function VerdictFace({
  index,
  result,
  verdict,
}: {
  index: number;
  result: SettlementQuestionResult;
  verdict: PredictionVerdict;
}) {
  const boost = predictionMultiplierById(result.multiplier);

  return (
    <>
      <div className={styles.verdictHeader}>
        <p className={styles.cardNumber}>Question {index + 1}</p>
        <strong className={styles.verdict}>{verdictLabels[verdict]}</strong>
      </div>
      <p className={styles.question}>{result.text}</p>
      <dl className={styles.answers}>
        <div><dt>Your pick</dt><dd>{verdict === "unanswered" ? "No pick" : result.pickedLabel}</dd></div>
        <div><dt>Official answer</dt><dd>{verdict === "void" ? "Voided" : result.correctLabel}</dd></div>
      </dl>
      <div className={styles.verdictFooter}>
        <span className={styles.xp}>+{result.earnedXp} XP</span>
        {boost ? <span>{boost.label} boost</span> : null}
      </div>
    </>
  );
}

function SettlementSummary({
  outcome,
  isContest,
  celebrated,
}: {
  outcome: SettlementOutcome;
  isContest: boolean;
  celebrated: boolean;
}) {
  return (
    <section className={styles.summary} data-celebrated={celebrated} aria-label="Quiz totals">
      <dl className={styles.totals}>
        <div><dt>XP earned</dt><dd className={styles.xp}>+{outcome.xp}</dd></div>
        <div><dt>Correct</dt><dd>{outcome.correctCount}/{outcome.results.length}</dd></div>
        <div>
          <dt>{isContest ? "Rank" : "Field"}</dt>
          <dd>{isContest ? `#${outcome.rank} of ${outcome.fieldSize}` : outcome.fieldSize}</dd>
        </div>
      </dl>
      {isContest ? (
        <p className={styles.prize}>
          {outcome.prizeOz > 0 ? (
            <><TrophyIcon size={18} aria-hidden="true" /> +{outcome.prizeOz} Oz credited</>
          ) : "Off the podium · No prize"}
        </p>
      ) : null}
      {outcome.beatenShare != null ? (
        <p className={styles.comparison}>You beat {Math.round(outcome.beatenShare * 100)}% of predictors</p>
      ) : null}
    </section>
  );
}
