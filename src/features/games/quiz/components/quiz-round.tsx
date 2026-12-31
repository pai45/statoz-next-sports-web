"use client";

import Image from "next/image";
import { CheckIcon, CloseIcon, TimerIcon } from "@statoz/design-system/web";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { Sport } from "@/domain/sports";
import { publicAsset } from "@/shared/config";
import type { TriviaQuestion } from "../types";
import { ArenaBackdrop, arenaTheme, type QuizRoom } from "./arena-shell";
import arena from "./arena.module.css";
import styles from "./quiz-round.module.css";

export function RoundFrame({ sport, room, title, subtitle, onExit, metrics, children, live = false, exitLabel = "Exit quiz" }: {
  sport: Sport;
  room?: QuizRoom;
  title: string;
  subtitle?: string;
  onExit: () => void;
  exitLabel?: string;
  metrics?: ReactNode;
  children: ReactNode;
  live?: boolean;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!live) heading.current?.focus({ preventScroll: true });
  }, [title, live]);

  return (
    <section className={`${arena.arena} ${styles.frame}`} style={arenaTheme(sport)} data-quiz-round={live || undefined}>
      <ArenaBackdrop sport={sport} room={room} />
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <button type="button" className={styles.exit} aria-label={exitLabel} onClick={onExit}><CloseIcon size={20} aria-hidden /></button>
          <div className={styles.identity}>
            {subtitle && <p>{subtitle}</p>}
            <h1 ref={heading} tabIndex={-1}>{title}</h1>
          </div>
          {metrics && <dl className={styles.metrics}>{metrics}</dl>}
        </div>
      </header>
      {children}
    </section>
  );
}

export function RoundMetric({ label, children, tone }: { label: string; children: ReactNode; tone?: "gold" }) {
  return <div data-tone={tone}><dt>{label}</dt><dd>{children}</dd></div>;
}

export function RoundProgress({ answers, total, current }: { answers: readonly boolean[]; total: number; current?: number }) {
  return (
    <ol className={styles.progress} role="list" aria-label="Quiz progress">
      {Array.from({ length: total }, (_, index) => {
        const state = answers[index] == null ? index === current ? "current" : "pending" : answers[index] ? "correct" : "incorrect";
        return <li key={index} data-state={state} aria-current={index === current ? "step" : undefined}>
          <span className="sr-only">Question {index + 1}: {state}</span>
          {state === "correct" && <CheckIcon size={12} aria-hidden />}
          {state === "incorrect" && <CloseIcon size={12} aria-hidden />}
        </li>;
      })}
    </ol>
  );
}

export function RoundStage({ sport, question, index, total, answers, selected, phase, onSelect, timer, status, action }: {
  sport: Sport;
  question: TriviaQuestion;
  index: number;
  total: number;
  answers: readonly boolean[];
  selected: number | null;
  phase: "picking" | "revealing" | "resolved" | "finished";
  onSelect: (position: number) => void;
  timer?: ReactNode;
  status: ReactNode;
  action?: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "nearest" });
  }, [question.id]);
  const resolved = phase === "resolved" || phase === "finished";
  const canChoose = phase === "picking";

  return (
    <div className={styles.board} onKeyDown={event => {
      if (!canChoose || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || !/^[1-9]$/.test(event.key)) return;
      const position = Number(event.key) - 1;
      if (position >= question.options.length) return;
      event.preventDefault();
      onSelect(position);
      if (action) event.currentTarget.querySelectorAll<HTMLButtonElement>(`.${styles.answer}`)[position]?.focus();
    }}>
      <div className={styles.track}>
        <span>Question <strong>{index + 1}</strong> / {total}</span>
        <RoundProgress answers={answers} total={total} current={index} />
      </div>
      {timer}
      <div className={styles.stage} data-phase={phase} key={question.id}>
        <div className={styles.promptPanel}>
          <div className={styles.promptArt} aria-hidden="true">
            <Image src={publicAsset(`/assets/backgrounds/hub/${sport}-wide.svg`)} alt="" fill unoptimized sizes="(min-width: 800px) 480px, 100vw" />
          </div>
          <h2 ref={heading} tabIndex={-1}>{question.prompt}</h2>
        </div>
        <div className={styles.answers} role="group" aria-label="Answer choices">
          {question.options.map((option, position) => {
            const picked = selected === position;
            const correct = resolved && position === question.correctIndex;
            const incorrect = resolved && picked && !correct;
            return (
              <button
                key={position}
                type="button"
                className={styles.answer}
                disabled={!canChoose}
                aria-pressed={picked}
                aria-keyshortcuts={position < 9 ? String(position + 1) : undefined}
                data-verdict={correct ? "correct" : incorrect ? "incorrect" : undefined}
                onClick={() => onSelect(position)}
              >
                <span className={styles.answerNumber} aria-hidden="true">{position + 1}</span>
                <span className={styles.answerText}>{option}</span>
                {correct && <span className={styles.answerMark}><CheckIcon size={16} aria-hidden /><span className="sr-only">Correct answer</span></span>}
                {incorrect && <span className={styles.answerMark}><CloseIcon size={16} aria-hidden /><span className="sr-only">Incorrect answer</span></span>}
              </button>
            );
          })}
        </div>
        <div className={styles.dock}>
          <div className={styles.feedback} role="status" aria-atomic="true">{status}</div>
          {action}
        </div>
      </div>
    </div>
  );
}

export function RoundTimer({ seconds, fraction, urgent, stopped }: { seconds: number; fraction: number; urgent: boolean; stopped: boolean }) {
  return <div className={styles.timer} data-urgent={urgent} role="timer" aria-live="off" aria-label={stopped ? "Timer stopped" : `${seconds} seconds left`}>
    <TimerIcon size={17} aria-hidden />
    <div className={styles.timerRail} aria-hidden><span style={{ "--quiz-time": fraction } as CSSProperties} /></div>
    <strong aria-hidden>{seconds}s</strong>
  </div>;
}

export function RoundVerdict({ kind, children }: { kind: "correct" | "incorrect" | "timeout"; children?: ReactNode }) {
  const Icon = kind === "correct" ? CheckIcon : CloseIcon;
  return <div className={styles.verdict} data-verdict={kind}>
    <span aria-hidden className={styles.verdictIcon}><Icon size={20} /></span>
    <div><strong>{kind === "correct" ? "Correct" : kind === "timeout" ? "Time’s up" : "Incorrect"}</strong>{children && <p>{children}</p>}</div>
  </div>;
}

export function RoundScore({ correct, answers, children }: { correct: number; answers: readonly boolean[]; children?: ReactNode }) {
  return <div className={styles.scoreCard} data-perfect={correct === answers.length && answers.length > 0}>
    <p className={styles.total} aria-label={`${correct} of ${answers.length} correct`}>{correct}<small> / {answers.length}</small></p>
    <p className={styles.scoreCaption}>Correct answers</p>
    <RoundProgress answers={answers} total={answers.length} />
    {children}
  </div>;
}
