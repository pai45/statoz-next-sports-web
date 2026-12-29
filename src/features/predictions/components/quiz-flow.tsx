"use client";

import Link from "next/link";
import type { CSSProperties, ReactNode, Ref } from "react";

import {
  BlockIcon,
  BoltIcon,
  CheckIcon,
  CloseIcon,
  FlagIcon,
  LockIcon,
  PlusIcon,
  ScheduleIcon,
  TrophyIcon,
} from "@statoz/design-system/web";
import type { SportMatch, SportTeam } from "@/domain/matches";
import {
  ScoreAnswer,
  answerLabel,
  isScoreQuestion,
  predictionMultipliers,
  settledAnswerFor,
  voteShare,
  votesFor,
  type PredictionMultiplierId,
  type PredictionVerdict,
  type PredictionVoteBreakdown,
  type QuizQuestion,
} from "@/domain/predictions";
import { TeamBadge } from "@/features/matches/components/team-badge";

import { lockCountdown } from "../lock-countdown";
import styles from "./predictions.module.css";

/**
 * The pieces of the quiz screen: a trail with a coin per question and the card
 * at its end, and one plate that shows whichever coin is chosen.
 */

/* ---- The hub's lock clock --------------------------------------------------- */

export function LockLine({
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

/* ---- The trail -------------------------------------------------------------- */

export type CoinState = "open" | "answered" | PredictionVerdict;

const coinWords: Record<CoinState, string> = {
  open: "not answered",
  answered: "answered",
  pending: "answered",
  correct: "right",
  wrong: "missed",
  void: "not scored",
  unanswered: "no answer",
};

/** Coins sit on a wave from edge to edge, drawn in a 1000 x 100 box stretched to fit. */
const stopFor = (index: number, count: number) => ({
  x: (index * 1000) / (count - 1),
  y: index === count - 1 ? 50 : index % 2 ? 68 : 32,
});

/** The wait before the next stop: the line to it fills while it lasts. */
export type TrailMove = {
  to: number;
  ms: number;
  /** A new key starts the line again. */
  key: number;
};

export function Trail({
  coins,
  at,
  reached,
  move,
  card,
  onChoose,
}: {
  coins: CoinState[];
  at: number;
  /** How many stops the line already joins. */
  reached: number;
  move: TrailMove | null;
  /** The last coin: the player's card. */
  card: { ready: boolean; tone?: "in" | "gold" };
  onChoose: (stop: number) => void;
}) {
  const count = coins.length + 1;
  const stops = Array.from({ length: count }, (_, index) => stopFor(index, count));
  const path = (points: typeof stops) => points
    .map((point, index) => {
      if (index === 0) return `M${point.x} ${point.y}`;
      const from = points[index - 1];
      const half = (point.x - from.x) / 2;
      return `C${from.x + half} ${from.y} ${from.x + half} ${point.y} ${point.x} ${point.y}`;
    })
    .join("");
  const place = (index: number): CSSProperties => ({ left: `${stops[index].x / 10}%`, top: `${stops[index].y}%` });

  return (
    <nav className={styles.trail} aria-label="Questions">
      <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
        <path d={path(stops)} />
        <path d={path(stops)} />
        <path d={path(stops.slice(0, reached))} />
      </svg>
      {move ? (
        <svg
          key={`${at}:${move.key}`}
          className={styles.trailMove}
          data-back={move.to < at || undefined}
          style={{ "--from": `${stops[at].x / 10}%`, "--to": `${stops[move.to].x / 10}%`, "--ms": `${move.ms}ms` } as CSSProperties}
          viewBox="0 0 1000 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d={path(stops)} />
        </svg>
      ) : null}
      {coins.map((state, index) => (
        <button
          key={index}
          type="button"
          className={styles.coin}
          style={place(index)}
          data-state={state}
          aria-current={at === index ? "step" : undefined}
          aria-label={`Question ${index + 1}, ${coinWords[state]}`}
          onClick={() => onChoose(index)}
        >
          <span>{state === "correct" ? <CheckIcon size={22} aria-hidden="true" />
            : state === "wrong" || state === "unanswered" ? <CloseIcon size={22} aria-hidden="true" />
              : state === "void" ? <BlockIcon size={18} aria-hidden="true" /> : index + 1}</span>
        </button>
      ))}
      <button
        type="button"
        className={styles.coin}
        style={place(count - 1)}
        data-card
        data-state={card.ready ? card.tone ?? "answered" : "locked"}
        aria-current={at === coins.length ? "step" : undefined}
        aria-label={card.ready ? "Your card" : "Your card, answer every question first"}
        disabled={!card.ready}
        onClick={() => onChoose(coins.length)}
      >
        <span>{card.ready ? <TrophyIcon size={24} aria-hidden="true" /> : <LockIcon size={20} aria-hidden="true" />}</span>
      </button>
    </nav>
  );
}

/* ---- The plate -------------------------------------------------------------- */

export function Panel({
  eyebrow,
  aside,
  title,
  display = false,
  note,
  headingRef,
  children,
  footer,
}: {
  eyebrow: ReactNode;
  aside?: ReactNode;
  title: string;
  /** Set in the display face: for the card, not for a question. */
  display?: boolean;
  note?: ReactNode;
  headingRef: Ref<HTMLHeadingElement>;
  children?: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <section className={styles.panel}>
      <header className={styles.panelHead}>
        <p className={styles.eyebrow}><span>{eyebrow}</span>{aside}</p>
        <h2 ref={headingRef} tabIndex={-1} data-display={display || undefined}>{title}</h2>
        {note ? <p className={styles.note}>{note}</p> : null}
      </header>
      <div className={styles.panelBody}>{children}</div>
      {footer ? <footer className={styles.panelFoot}>{footer}</footer> : null}
    </section>
  );
}

/** The one main button of a plate. */
export function Cta({ title, note, href, onPress }: { title: string; note?: ReactNode; href?: string; onPress?: () => void }) {
  const face = (
    <>
      <span><strong>{title}</strong>{note ? <small>{note}</small> : null}</span>
      <svg className={styles.chase} width="42" height="20" viewBox="0 0 42 20" fill="none" stroke="currentColor" strokeWidth="3.6" aria-hidden="true">
        <path d="M4 3l7 7-7 7" /><path d="M17 3l7 7-7 7" /><path d="M30 3l7 7-7 7" />
      </svg>
    </>
  );
  return href
    ? <Link className={styles.cta} href={href}>{face}</Link>
    : <button type="button" className={styles.cta} onClick={onPress}>{face}</button>;
}

export function XpTag({ xp }: { xp: number }) {
  return (
    <span className={styles.xpTag}>
      <BoltIcon size={14} aria-hidden="true" />
      <b key={xp}>{xp}</b> XP
    </span>
  );
}

export const boostAccents: Record<PredictionMultiplierId, string> = {
  x2: "var(--ds-color-accent-gold)",
  x15: "var(--ds-color-accent-cyan)",
};

export function BoostBadge({ multiplier }: { multiplier: PredictionMultiplierId }) {
  return (
    <span className={styles.boostBadge} style={{ "--boost": boostAccents[multiplier] } as CSSProperties}>
      {predictionMultipliers.find((entry) => entry.id === multiplier)?.label}
    </span>
  );
}

/** The side an option names, so a team answer can wear its crest. */
export function teamForOption(match: SportMatch, option: string): SportTeam | undefined {
  if (match.sport === "motorsport") return undefined;
  return [match.home, match.away].find((team) => team.name === option || team.shortName === option);
}

/* ---- Answering -------------------------------------------------------------- */

/** Tapping an answer is the whole move: the screen goes on by itself. */
export function AnswerButtons({
  match,
  question,
  selected,
  onAnswer,
}: {
  match: SportMatch;
  question: QuizQuestion;
  selected: number | undefined;
  onAnswer: (option: number) => void;
}) {
  return (
    <div className={styles.answers} role="group" aria-label="Answers" data-dense={question.options.length > 4 || undefined}>
      {question.options.map((option, index) => {
        const team = teamForOption(match, option);
        return (
          <button
            key={option}
            type="button"
            className={styles.answer}
            aria-pressed={selected === index}
            aria-keyshortcuts={String(index + 1)}
            onClick={() => onAnswer(index)}
          >
            {team ? <span className={styles.answerCrest} aria-hidden="true"><TeamBadge team={team} size={34} /></span>
              : <span className={styles.answerNumber} aria-hidden="true">{index + 1}</span>}
            <span className={styles.answerText}>{option}</span>
            {selected === index ? <CheckIcon size={20} aria-hidden="true" /> : null}
          </button>
        );
      })}
    </div>
  );
}

const maxGoals = 15;

export function ScorePicker({
  match,
  score,
  onChange,
}: {
  match: SportMatch;
  score: { home: number; away: number };
  onChange: (answer: number) => void;
}) {
  return (
    <div className={styles.scorePicker}>
      <ScoreSide team={match.home} score={score.home} onChange={(home) => onChange(ScoreAnswer.encode(home, score.away))} />
      <i aria-hidden="true">–</i>
      <ScoreSide team={match.away} score={score.away} onChange={(away) => onChange(ScoreAnswer.encode(score.home, away))} />
    </div>
  );
}

function ScoreSide({ team, score, onChange }: { team: SportTeam; score: number; onChange: (value: number) => void }) {
  return (
    <div className={styles.scoreSide} role="group" aria-label={`${team.name} goals`}>
      <span className={styles.scoreTeam} aria-hidden="true"><TeamBadge team={team} size={30} />{team.shortName}</span>
      <output><b key={score}>{score}</b></output>
      <span className={styles.scoreSteps}>
        <button type="button" disabled={score <= 0} aria-label={`Remove a goal from ${team.name}`} onClick={() => onChange(score - 1)}><i aria-hidden="true" /></button>
        <button type="button" disabled={score >= maxGoals} aria-label={`Add a goal for ${team.name}`} onClick={() => onChange(score + 1)}><PlusIcon size={22} aria-hidden="true" /></button>
      </span>
    </div>
  );
}

/* ---- Reading ---------------------------------------------------------------- */

/**
 * The same answers once they cannot change: yours marked, how the other players
 * went, and the right one as soon as it is known. While `suspense` lasts only
 * the player's own answer shows.
 */
export function AnswerBoard({
  match,
  question,
  selected,
  votes,
  suspense = false,
  crowd = true,
}: {
  match: SportMatch;
  question: QuizQuestion;
  selected: number | undefined;
  votes: PredictionVoteBreakdown | undefined;
  suspense?: boolean;
  /** How the other players went. Left out of the reveal, which has one thing to say. */
  crowd?: boolean;
}) {
  const correct = suspense ? null : settledAnswerFor(question);
  return (
    <ul className={styles.answers} data-board>
      {shownAnswers(question, votes, selected, correct, crowd).map((answer) => {
        const label = answerLabel(question, answer);
        const team = isScoreQuestion(question) ? undefined : teamForOption(match, label);
        const percent = Math.round(voteShare(votes, answer) * 100);
        const mine = answer === selected;
        const verdict = correct == null ? undefined : answer === correct ? "correct" : mine ? "wrong" : undefined;
        return (
          <li key={answer} className={styles.answer} data-mine={mine || undefined} data-verdict={verdict} style={{ "--share": crowd ? `${percent}%` : "0%" } as CSSProperties}>
            {team ? <span className={styles.answerCrest} aria-hidden="true"><TeamBadge team={team} size={30} /></span> : null}
            <span className={styles.answerText}>{label}</span>
            {mine ? <small>You</small> : null}
            {verdict === "correct" ? <><CheckIcon size={20} aria-hidden="true" /><span className="sr-only">Right answer</span></> : verdict === "wrong" ? <><CloseIcon size={20} aria-hidden="true" /><span className="sr-only">Missed</span></> : null}
            {crowd ? <b>{percent}%</b> : null}
          </li>
        );
      })}
      {suspense && isScoreQuestion(question) ? <li className={styles.answer}><span className={styles.answerText}>?</span></li> : null}
    </ul>
  );
}

/**
 * A choice shows every option. A scoreline has no list of its own, so it shows
 * the ones most players went for, always with the player's and the real one; in
 * the reveal it shows only those two.
 */
function shownAnswers(
  question: QuizQuestion,
  votes: PredictionVoteBreakdown | undefined,
  selected: number | undefined,
  correct: number | null,
  crowd: boolean,
): number[] {
  if (!isScoreQuestion(question)) return question.options.map((_, index) => index);
  const shown = new Set<number>();
  if (selected != null) shown.add(selected);
  if (correct != null) shown.add(correct);
  if (!crowd) return [...shown];
  const byVotes = (a: number, b: number) => votesFor(votes, b) - votesFor(votes, a) || a - b;
  for (const answer of Object.keys(votes?.totals ?? {}).map(Number).sort(byVotes)) {
    if (shown.size >= 5) break;
    shown.add(answer);
  }
  return [...shown].sort(byVotes);
}
