"use client";

import { useState, type CSSProperties } from "react";

import { BoltIcon } from "@statoz/design-system/web";

import { secondsPerQuestion, speedBonusWindowSeconds } from "../constants";
import type { DailyQuizAnswer } from "../state/daily-quiz-store";
import styles from "./daily-quiz.module.css";

/** Seconds left at which the clock turns red. */
const lateAt = 5;

/**
 * The clock on top of the big screen, with a fuse that burns in towards it
 * from both ends. Gold while a right answer still earns the speed bonus, red
 * at the end. Mount one per question.
 */
export function ShotClock({ seconds, stopped, bonus: paid }: { seconds: number; stopped: boolean; /** Quick answers earn a bonus here. */ bonus: boolean }) {
  // Mounted part-way through a question, the fuse is as short as it should be.
  const [spent] = useState(secondsPerQuestion - seconds);
  const bonus = paid && seconds > secondsPerQuestion - speedBonusWindowSeconds;
  const pace = stopped ? "stopped" : bonus ? "bonus" : seconds <= lateAt ? "late" : undefined;
  return (
    <>
      <i className={styles.fuse} data-pace={pace} style={{ "--all": `${secondsPerQuestion}s`, "--spent": `-${spent}s`, "--left": seconds / secondsPerQuestion } as CSSProperties} aria-hidden />
      <p className={styles.clock} data-pace={pace} role="timer" aria-live="off" aria-label={`${seconds} seconds left${pace === "bonus" ? ", bonus XP for a right answer now" : ""}`}>
        {pace === "bonus" ? <BoltIcon size={17} aria-hidden /> : null}
        <span key={pace === "late" ? seconds : 0} aria-hidden>
          {seconds}
        </span>
      </p>
    </>
  );
}

/** What the clock says once a question is answered: what it paid, or that time ran out. */
export function ClockVerdict({ answer, timed = false }: { answer: DailyQuizAnswer; /** Add how long it took. */ timed?: boolean }) {
  const took = timed ? ` in ${answer.seconds}s` : "";
  return (
    <p className={styles.clock} data-pace={answer.correct ? "paid" : "missed"}>
      {answer.xp > 0 ? <BoltIcon size={17} aria-hidden /> : null}
      <span>{answer.correct ? `${answer.xp > 0 ? `+${answer.xp} XP` : "Right"}${took}` : answer.picked === null ? "Time’s up" : `Missed${took}`}</span>
    </p>
  );
}
