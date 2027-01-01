"use client";

import Image from "next/image";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

import { CheckIcon, ChevronLeftIcon, CloseIcon, StarIcon } from "@statoz/design-system/web";
import type { Sport } from "@/domain/sports";
import { modeLabels } from "@/mocks/games/quiz";
import { publicAsset } from "@/shared/config";

import type { QuizMode, TriviaQuestion } from "../types";
import type { QuizRoom } from "./arena-shell";
import styles from "./knowledge-arena.module.css";

/**
 * The pieces of the one arena every moment of the quiz is played in: the big
 * screen that says things, the keys under it that are pressed, and a trail of
 * coins along the floor.
 */

export type Phase = "start" | "play" | "result";

/** EASY as it reads in a sentence. */
export const pathName = (mode: QuizMode) => modeLabels[mode][0] + modeLabels[mode].slice(1).toLowerCase();

/** `room` puts the same screen and keys in another quiz's own room; the stadium and its lamps are Knowledge Arena's. */
export function Arena({ sport, phase, tone, room, children }: { sport: Sport; phase: Phase; tone: string; room?: QuizRoom; children: ReactNode }) {
  const beams = `url("${publicAsset("/assets/backgrounds/knowledge-arena/beams.svg")}")`;
  return (
    <div className={styles.arena} data-phase={phase} data-room={room} style={{ "--tone": tone, "--beams": beams } as CSSProperties}>
      <div className={styles.ground} aria-hidden>
        <Image src={publicAsset(room ? `/assets/backgrounds/quiz/${room}-${sport}.svg` : `/assets/backgrounds/knowledge-arena/${sport}.svg`)} alt="" fill unoptimized sizes="100vw" />
        {room ? null : <i className={styles.beams} />}
      </div>
      {children}
    </div>
  );
}

export function Top({ title, backLabel, onBack, tool }: { title?: ReactNode; backLabel: string; onBack: () => void; tool?: ReactNode }) {
  return (
    <>
      <button type="button" className={styles.back} aria-label={backLabel} onClick={onBack}>
        <ChevronLeftIcon size={34} aria-hidden />
      </button>
      {tool}
      {title ? <h1 className={styles.title}>{title}</h1> : null}
    </>
  );
}

/** Hangs from the roof on two cables. `verdict` lights its frame for a moment. */
export function BigScreen({ verdict, children }: { verdict?: "hit" | "miss"; children: ReactNode }) {
  return (
    <section className={styles.big} data-verdict={verdict}>
      <i className={styles.cables} aria-hidden />
      {children}
    </section>
  );
}

export function Cta({ title, note, disabled = false, onPress }: { title: string; note?: string; disabled?: boolean; onPress: () => void }) {
  return (
    <button type="button" className={styles.cta} disabled={disabled} onClick={onPress}>
      <span>
        <strong>{title}</strong>
        {note ? <small>{note}</small> : null}
      </span>
      <svg className={styles.chase} width="42" height="20" viewBox="0 0 42 20" fill="none" stroke="currentColor" strokeWidth="3.6" aria-hidden>
        <path d="M4 3l7 7-7 7" />
        <path d="M17 3l7 7-7 7" />
        <path d="M30 3l7 7-7 7" />
      </svg>
    </button>
  );
}

/* ---- A question ----------------------------------------------------------------- */

/** The question on the big screen and its answers under it, being played or looked back at. `clock` hangs on the screen. */
export function QuestionBoard({ question, picked, settled, clock, onPick }: { question: TriviaQuestion; picked: number | null; settled: boolean; clock?: ReactNode; onPick?: (option: number) => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [question.id]);
  return (
    <>
      <BigScreen verdict={settled ? (picked === question.correctIndex ? "hit" : "miss") : undefined}>
        {clock}
        <h2 key={question.id} ref={heading} tabIndex={-1} className={styles.question} data-long={question.prompt.length > 48 || undefined}>
          {question.prompt}
        </h2>
      </BigScreen>
      <div key={question.id} className={styles.keys} role="group" aria-label="Answers">
        {question.options.map((option, index) => {
          const state = settled ? (index === question.correctIndex ? "hit" : index === picked ? "miss" : "rest") : index === picked ? "picked" : picked === null ? undefined : "rest";
          return (
            <button key={index} type="button" className={styles.key} data-state={state} disabled={!onPick || picked !== null} aria-keyshortcuts={String(index + 1)} style={{ "--i": index } as CSSProperties} onClick={() => onPick?.(index)}>
              {option[0].toUpperCase() + option.slice(1)}
              {state === "hit" ? <CheckIcon size={24} aria-label="Right answer" /> : state === "miss" ? <CloseIcon size={24} aria-label="Your answer, wrong" /> : null}
            </button>
          );
        })}
      </div>
    </>
  );
}

/* ---- The trail --------------------------------------------------------------------- */

/** Coins sit on a wave from edge to edge. */
export const waveY = (index: number) => (index % 2 ? 62 : 36);

export function wavePath(stops: readonly { x: number; y: number }[]): string {
  return stops
    .map((point, index) => {
      if (index === 0) return `M${point.x} ${point.y}`;
      const from = stops[index - 1];
      const half = (point.x - from.x) / 2;
      return `C${from.x + half} ${from.y} ${from.x + half} ${point.y} ${point.x} ${point.y}`;
    })
    .join("");
}

/**
 * A coin per question and a star at the end for the result. `wait` fills the
 * line to the next coin while the game holds. Once the set is over the coins
 * open their questions again.
 */
export function QuestionTrail({ total, answers, at, wait, onShow }: { total: number; answers: readonly boolean[]; at: number; wait?: { ms: number; paused: boolean } | null; onShow?: (stop: number) => void }) {
  const stops = Array.from({ length: total + 1 }, (_, index) => ({ x: (index * 1000) / total, y: waveY(index) }));
  return (
    <nav className={styles.trail} aria-label={`Questions, ${answers.length} of ${total} answered`}>
      <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden>
        <path d={wavePath(stops)} />
        <path d={wavePath(stops)} />
        <path d={wavePath(stops.slice(0, onShow ? undefined : at + 1))} />
      </svg>
      {wait ? (
        <svg key={at} className={styles.wait} viewBox="0 0 1000 100" preserveAspectRatio="none" style={{ "--from": `${stops[at].x / 10}%`, "--to": `${stops[at + 1].x / 10}%`, "--ms": `${wait.ms}ms` } as CSSProperties} data-paused={wait.paused || undefined} aria-hidden>
          <path d={wavePath(stops)} />
        </svg>
      ) : null}
      {stops.map((stop, index) => {
        const last = index === total;
        const state = last ? (onShow ? "goal" : "open") : answers[index] === undefined ? "open" : answers[index] ? "hit" : "miss";
        const words = { hit: "right", miss: "wrong", open: "to come", goal: "" }[state];
        return (
          <button
            key={index}
            type="button"
            className={styles.coin}
            style={{ left: `${stop.x / 10}%`, top: `${stop.y}%` }}
            data-state={state}
            aria-current={index === at ? "step" : undefined}
            aria-label={last ? "Your result" : `Question ${index + 1}${index === at && state === "open" ? "" : `, ${words}`}`}
            disabled={!onShow}
            onClick={() => onShow?.(index)}
          >
            <span>{last ? <StarIcon size={18} aria-hidden /> : state === "hit" ? <CheckIcon size={18} aria-hidden /> : state === "miss" ? <CloseIcon size={18} aria-hidden /> : index + 1}</span>
          </button>
        );
      })}
    </nav>
  );
}

export function Confetti() {
  return (
    <span className={styles.confetti} aria-hidden>
      {Array.from({ length: 22 }, (_, index) => (
        <i key={index} style={{ "--at": index } as CSSProperties} />
      ))}
    </span>
  );
}
