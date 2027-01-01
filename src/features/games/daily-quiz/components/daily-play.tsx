"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { useFullScreenMoment, usePrefersReducedMotion } from "@/shared/hooks";

import arena from "../../quiz/components/knowledge-arena.module.css";
import { BigScreen, Cta, QuestionBoard, QuestionTrail, Top } from "../../quiz/components/stage";
import { holdMs, revealMs } from "../../quiz/state/run";
import { useStageTimer } from "../../quiz/state/use-stage-timer";
import type { TriviaQuestion } from "../../quiz/types";
import { buzz } from "../../shared/stage/effects";
import { secondsPerQuestion } from "../constants";
import { answerXp } from "../engine/pick";
import type { DailyQuizAnswer } from "../state/daily-quiz-store";
import { ClockVerdict, ShotClock } from "./shot-clock";
import styles from "./daily-quiz.module.css";

/** Taps this soon after the verdict are the end of the tap that answered. */
const settleMs = 350;
/** One beat of the 3, 2, 1. */
const beatMs = 600;

/**
 * Counted in, then a question at a time against the clock. The tap is the
 * answer and is saved at once; the verdict shows on the keys, and the next
 * question comes by itself. A tap anywhere goes on sooner.
 *
 * The Daily Quiz and a Quiz Duel are both played here.
 */
export function DailyPlay({ name, title, paid = true, questions, previous, onAnswer, onLeave, onDone }: {
  name: string;
  /** Along the top, from the answers told so far. The name, when left out. */
  title?: (answers: readonly boolean[]) => ReactNode;
  /** Right answers earn XP, and quick ones a bonus. */
  paid?: boolean;
  questions: TriviaQuestion[];
  /** Answers already in, when the day was left half played. */
  previous: boolean[];
  /** Saves an answer, the moment it is given. */
  onAnswer: (answer: DailyQuizAnswer, index: number) => void;
  onLeave: () => void;
  onDone: () => void;
}) {
  useFullScreenMoment();
  const reduced = usePrefersReducedMotion();
  const [index, setIndex] = useState(previous.length);
  const [phase, setPhase] = useState<"counting" | "asking" | "locked" | "told">("counting");
  const [beat, setBeat] = useState(3);
  const [seconds, setSeconds] = useState(secondsPerQuestion);
  const [given, setGiven] = useState<DailyQuizAnswer | null>(null);
  const [answers, setAnswers] = useState(previous);
  const [leaving, setLeaving] = useState(false);
  /** On the way out: nothing moves on while the next page comes. */
  const [left, setLeft] = useState(false);
  const [hidden, setHidden] = useState(false);
  const startedAt = useRef(0);
  const settledAt = useRef(0);
  const answered = useRef(-1);
  const moved = useRef(-1);

  const question = questions[index];
  const last = index === questions.length - 1;
  const asking = phase === "asking";
  const told = phase === "told";
  const hold = given?.correct ? holdMs.right : holdMs.wrong;

  function answer(picked: number | null) {
    if (!asking || answered.current === index) return;
    answered.current = index;
    const elapsed = performance.now() - startedAt.current;
    const took = Math.min(secondsPerQuestion, Math.ceil(elapsed / 1000));
    const correct = picked === question.correctIndex;
    const next = { picked, correct, seconds: took, xp: paid ? answerXp(question, correct, took) : 0 };
    onAnswer(next, index);
    setGiven(next);
    setLeaving(false);
    setPhase("locked");
  }

  function tell() {
    if (!given) return;
    settledAt.current = performance.now();
    buzz(given.correct ? "hit" : "miss");
    setAnswers([...answers, given.correct]);
    setPhase("told");
  }

  function goOn() {
    if (moved.current === index) return;
    moved.current = index;
    if (last) {
      onDone();
      return;
    }
    setGiven(null);
    setSeconds(secondsPerQuestion);
    setIndex(index + 1);
    setPhase("asking");
  }

  // The clock is the rule, so it runs on in another tab; only the beats between questions wait.
  const timeUp = useRef(() => {});
  useEffect(() => {
    timeUp.current = () => answer(null);
  });
  useEffect(() => {
    if (!asking) return;
    startedAt.current = performance.now();
    const id = window.setInterval(() => {
      const left = secondsPerQuestion * 1000 - (performance.now() - startedAt.current);
      setSeconds(Math.max(0, Math.ceil(left / 1000)));
      if (left <= 0) timeUp.current();
    }, 100);
    return () => window.clearInterval(id);
  }, [asking, index]);

  const wait = { counting: beatMs, asking: null, locked: reduced || given?.picked === null ? 0 : revealMs, told: hold }[phase];
  useStageTimer(`${index}:${phase}:${beat}`, wait, hidden || left, () => {
    if (told) goOn();
    else if (phase === "locked") tell();
    else if (beat > 1) setBeat(beat - 1);
    else setPhase("asking");
  });

  useEffect(() => {
    const sync = () => setHidden(document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  const leave = () => {
    // An open question counts as a miss, or a peek and a fresh clock would be free.
    answer(null);
    setLeft(true);
    onLeave();
  };
  const clock = told && given ? <ClockVerdict answer={given} /> : <ShotClock key={index} seconds={seconds} stopped={!asking} bonus={paid} />;

  return (
    <div
      className={arena.game}
      onKeyDown={(event) => {
        if (leaving || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || !/^[1-9]$/.test(event.key)) return;
        if (Number(event.key) <= question.options.length) answer(Number(event.key) - 1);
      }}
    >
      <Top title={title?.(answers) ?? name} backLabel={leaving ? "Leave, and miss this question" : `Leave ${name}`} onBack={() => (asking && !leaving ? setLeaving(true) : leave())} />
      {phase === "counting" ? (
        <>
          <BigScreen>
            <p key={beat} className={styles.beat} aria-hidden>
              {beat}
            </p>
            <p className="sr-only" role="status">
              Get ready
            </p>
          </BigScreen>
          <div className={arena.after} />
        </>
      ) : leaving ? (
        <>
          <BigScreen>
            {clock}
            <h2 className={arena.question}>Leave now?</h2>
            <p className={arena.line}>This question counts as a miss</p>
          </BigScreen>
          <div className={arena.after}>
            <Cta title="Keep playing" onPress={() => setLeaving(false)} />
            <div className={arena.ways}>
              <button type="button" className={arena.quiet} onClick={leave}>
                Leave
              </button>
            </div>
          </div>
        </>
      ) : (
        <QuestionBoard question={question} picked={given?.picked ?? null} settled={told} clock={clock} onPick={asking ? answer : undefined} />
      )}
      {told ? (
        <button
          key={index}
          type="button"
          autoFocus
          className={arena.skip}
          aria-label={`${given?.correct ? (paid ? `Right, ${given.xp} XP.` : "Right.") : `${given?.picked === null ? "Time’s up" : "Wrong"}, it’s ${question.options[question.correctIndex]}.`} ${last ? "See your result" : "Next question"}`}
          onClick={() => {
            if (performance.now() - settledAt.current > settleMs) goOn();
          }}
        />
      ) : null}
      <QuestionTrail total={questions.length} answers={answers} at={index} wait={told ? { ms: hold, paused: hidden } : null} />
    </div>
  );
}
