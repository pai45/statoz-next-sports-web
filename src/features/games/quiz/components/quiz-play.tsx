"use client";

import { useEffect, useReducer, useRef, useState } from "react";

import { usePrefersReducedMotion } from "@/shared/hooks";

import { modeRewards } from "../constants";
import { holdMs, initialRun, revealMs, runReducer } from "../state/run";
import { useStageTimer } from "../state/use-stage-timer";
import type { AnswerResult, QuizMode, TriviaQuestion } from "../types";
import { BigScreen, Cta, pathName, QuestionBoard, QuestionTrail, Top } from "./stage";
import styles from "./knowledge-arena.module.css";

/** Taps this soon after the verdict are the end of the tap that answered. */
const settleMs = 350;

/**
 * Ten questions, one tap each: the tap is the answer, the verdict shows on the
 * keys, and the next question comes by itself once the line reaches its coin.
 * A tap anywhere goes on at once.
 */
export function QuizPlay({ mode, setNumber, questions, paid, onExit, onFinish }: {
  mode: QuizMode;
  setNumber: number;
  questions: TriviaQuestion[];
  /** Oz spent on this run. */
  paid: number;
  onExit: () => void;
  onFinish: (results: AnswerResult[]) => void;
}) {
  const [run, dispatch] = useReducer(runReducer, initialRun);
  const [leaving, setLeaving] = useState(false);
  const [hidden, setHidden] = useState(false);
  const reduced = usePrefersReducedMotion();
  const finished = useRef(false);
  const settledAt = useRef(0);
  const question = questions[run.index];
  const settled = run.phase === "resolved" || run.phase === "finished";
  const correct = settled && run.picked === question.correctIndex;
  const hold = correct ? holdMs.right : holdMs.wrong;
  const paused = leaving || hidden;
  const next = () => dispatch({ type: "next", count: questions.length, index: run.index });

  useStageTimer(`${run.index}:${run.phase}`, run.phase === "revealing" ? (reduced ? 0 : revealMs) : run.phase === "resolved" ? hold : null, paused, () => {
    if (run.phase === "resolved") next();
    else dispatch({ type: "resolve", question, reward: modeRewards[mode] });
  });

  useEffect(() => {
    const sync = () => setHidden(document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  useEffect(() => {
    if (settled) settledAt.current = performance.now();
  }, [settled, run.index]);

  useEffect(() => {
    if (run.phase !== "finished" || finished.current) return;
    finished.current = true;
    onFinish(run.results);
  }, [run, onFinish]);

  const answer = (option: number) => {
    if (leaving) return;
    dispatch({ type: "pick", option, count: question.options.length });
    dispatch({ type: "lock" });
  };
  const back = () => {
    if (leaving || (run.picked === null && run.results.length === 0 && paid === 0)) onExit();
    else setLeaving(true);
  };

  return (
    <div
      className={styles.game}
      onKeyDown={(event) => {
        if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || !/^[1-9]$/.test(event.key)) return;
        if (run.phase === "picking") answer(Number(event.key) - 1);
      }}
    >
      <Top
        title={
          <>
            <span className="sr-only">Knowledge Arena, </span>
            {pathName(mode)} · Set {setNumber}
          </>
        }
        backLabel={leaving ? "Leave this set" : "Back to the sets"}
        onBack={back}
      />
      {leaving ? (
        <>
          <BigScreen>
            <h2 className={styles.question}>Leave this set?</h2>
            <p className={styles.line}>{paid > 0 ? `Your answers and the ${paid} Oz are lost` : "Your answers are lost"}</p>
          </BigScreen>
          <div className={styles.after}>
            <Cta title="Keep playing" onPress={() => setLeaving(false)} />
            <div className={styles.ways}>
              <button type="button" className={styles.quiet} onClick={onExit}>
                Leave
              </button>
            </div>
          </div>
        </>
      ) : (
        <QuestionBoard question={question} picked={run.picked} settled={settled} onPick={answer} />
      )}
      {run.phase === "resolved" && !leaving ? (
        <button
          key={run.index}
          type="button"
          autoFocus
          className={styles.skip}
          aria-label={`${correct ? "Right." : `Wrong, it’s ${question.options[question.correctIndex]}.`} ${run.index === questions.length - 1 ? "See your result" : "Next question"}`}
          onClick={() => {
            if (performance.now() - settledAt.current > settleMs) next();
          }}
        />
      ) : null}
      <QuestionTrail total={questions.length} answers={run.results.map((result) => result.correct)} at={run.index} wait={settled ? { ms: hold, paused } : null} />
    </div>
  );
}
