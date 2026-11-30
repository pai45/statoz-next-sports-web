"use client";

import { Button } from "@/design-system/components/actions/button/button";
import { useEffect, useReducer, useRef, useState } from "react";
import type { Sport } from "@/domain/sports";
import { usePrefersReducedMotion } from "@/shared/hooks";
import { modeLabels } from "@/mocks/games/quiz";
import { modeRewards } from "../constants";
import { initialRun, revealMs, runReducer } from "../state/run";
import { useStageTimer } from "../state/use-stage-timer";
import type { AnswerResult, QuizMode, TriviaQuestion } from "../types";
import { ArenaDialog, sportNames } from "./arena-shell";
import { RoundFrame, RoundMetric, RoundStage, RoundVerdict } from "./quiz-round";
import arena from "./arena.module.css";
import styles from "./quiz-round.module.css";

export type QuizPlayProps = {
  sport: Sport;
  mode: QuizMode;
  setNumber: number;
  questions: TriviaQuestion[];
  onExit: (earnedXp: number) => void;
  onFinish: (run: { results: AnswerResult[]; correct: number; earnedXp: number; bestStreak: number }) => void;
};

export function QuizPlay({ sport, mode, setNumber, questions, onExit, onFinish }: QuizPlayProps) {
  const [run, dispatch] = useReducer(runReducer, initialRun);
  const [confirmExit, setConfirmExit] = useState(false);
  const [hidden, setHidden] = useState(false);
  const reduced = usePrefersReducedMotion();
  const action = useRef<HTMLButtonElement>(null);
  const finished = useRef(false);
  const question = questions[run.index];
  const isLast = run.index === questions.length - 1;
  const resolved = run.phase === "resolved";
  const verdict = resolved ? run.results[run.index] : null;
  const revealing = run.phase === "revealing";

  useStageTimer(`${run.index}:${run.phase}`, revealing ? (reduced ? 0 : revealMs) : null, confirmExit || hidden,
    () => dispatch({ type: "resolve", question, reward: modeRewards[mode] }));

  useEffect(() => {
    const sync = () => setHidden(document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  useEffect(() => {
    if (resolved && document.activeElement === document.body) action.current?.focus({ preventScroll: true });
  }, [resolved]);

  useEffect(() => {
    if (run.phase !== "finished" || finished.current) return;
    finished.current = true;
    onFinish({ results: run.results, correct: run.results.filter(result => result.correct).length, earnedXp: run.earnedXp, bestStreak: run.bestStreak });
  }, [run, onFinish]);

  function requestExit() {
    if (run.picked === null && run.results.length === 0) onExit(0);
    else setConfirmExit(true);
  }

  const status = verdict
    ? <RoundVerdict kind={verdict.correct ? "correct" : "incorrect"}>
      {verdict.correct ? `+${verdict.earnedXp} run XP` : `Answer: ${verdict.correctLabel}`}
    </RoundVerdict>
    : <p className={styles.hint}>{revealing ? "Checking your answer…" : run.picked === null ? "Choose an answer." : "Ready to lock in."}</p>;

  return (
    <RoundFrame sport={sport} title={`${sportNames[sport]} Quiz`} subtitle={`${modeLabels[mode]} · Set ${setNumber}`} onExit={requestExit} live
      metrics={<><RoundMetric label="Streak">{run.streak}</RoundMetric><RoundMetric label="Run XP" tone="gold">{run.earnedXp}</RoundMetric></>}
    >
      <RoundStage
        sport={sport} question={question} index={run.index} total={questions.length} answers={run.results.map(result => result.correct)}
        selected={run.picked} phase={run.phase}
        onSelect={option => dispatch({ type: "pick", option, count: question.options.length })}
        status={status}
        action={<Button
          buttonRef={action} size="lg" accent="var(--arena-accent)" className={styles.action}
          disabled={run.picked === null || revealing || run.phase === "finished"}
          onClick={() => resolved ? dispatch({ type: "next", count: questions.length, index: run.index }) : dispatch({ type: "lock" })}
        >
          <span>{resolved ? isLast ? "See results" : "Next question" : revealing ? "Checking…" : "Lock in answer"}</span>
        </Button>
        }
      />
      {confirmExit && <ArenaDialog title="Leave this set?" onClose={() => setConfirmExit(false)}>
        <p className={arena.bodyCopy}>You’ll lose this run’s progress and {run.earnedXp} run XP. Any replay fee already paid stays spent.</p>
        <Button size="lg" fullWidth accent="var(--arena-accent)" onClick={() => setConfirmExit(false)}>Keep playing</Button>
        <button type="button" className={arena.secondary} onClick={() => onExit(run.earnedXp)}>Leave set</button>
      </ArenaDialog>}
    </RoundFrame>
  );
}
