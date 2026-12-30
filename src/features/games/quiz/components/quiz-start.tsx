"use client";

import Link from "next/link";
import type { CSSProperties } from "react";

import { Glyph, TrophyIcon } from "@statoz/design-system/web";
import type { Sport } from "@/domain/sports";
import { modeAccent, modeBlurb, modeGlyph } from "@/mocks/games/quiz";

import { questionsPerSet, quizModes } from "../constants";
import { entryCostFor, setProgressOf } from "../state/ladder";
import type { QuizMode, QuizModeProgress } from "../types";
import { SetTrail } from "./set-trail";
import { BigScreen, Cta, pathName, Top } from "./stage";
import styles from "./knowledge-arena.module.css";

/**
 * The way in: the four paths, one button that plays, and the path's sets along
 * the floor. Choosing a path turns the lights its colour; choosing a set only
 * changes what the button will play, so a replay's price is read before it is
 * paid.
 */
export function QuizStart({ sport, mode, progress, set, authored, coins, state, onMode, onSet, onPlay, onLeave }: {
  sport: Sport;
  mode: QuizMode;
  progress: QuizModeProgress;
  /** The set the button plays. */
  set: number;
  authored: number;
  coins: number;
  /** `waiting`: the save is not read yet. `opening`: the questions are on their way. `failed`: they did not come. */
  state: "waiting" | "ready" | "opening" | "failed";
  onMode: (mode: QuizMode) => void;
  onSet: (set: number) => void;
  onPlay: () => void;
  onLeave: () => void;
}) {
  const chosen = setProgressOf(progress, set);
  const cost = entryCostFor(chosen);
  const blurb = modeBlurb(mode, sport);
  const line =
    state === "failed"
      ? "The questions didn’t load"
      : chosen.completed
        ? `Set ${set}, your best ${chosen.bestCorrect}/${questionsPerSet}`
        : blurb[0] + blurb.slice(1).toLowerCase();
  return (
    <div className={styles.game}>
      <Top
        backLabel="Leave Knowledge Arena"
        onBack={onLeave}
        tool={
          <Link href={`/leaderboard?type=games&sport=${sport}&mode=${sport}-quiz`} className={styles.tool} aria-label="Leaderboard">
            <TrophyIcon size={26} aria-hidden />
          </Link>
        }
      />
      <BigScreen>
        <h1 className={styles.logo}>
          <span>Knowledge</span> <span>Arena</span>
        </h1>
        <p className={styles.line} role="status">
          {line}
        </p>
      </BigScreen>
      <div className={styles.start} data-waiting={state === "waiting" || undefined}>
        <div className={styles.paths} role="group" aria-label="Paths">
          {quizModes.map((item) => (
            <button key={item} type="button" className={styles.path} aria-pressed={item === mode} style={{ "--path": modeAccent(item) } as CSSProperties} onClick={() => onMode(item)}>
              <Glyph name={modeGlyph(item, sport)} size={26} aria-hidden />
              {pathName(item)}
            </button>
          ))}
        </div>
        {state === "failed" ? (
          <Cta title="Try again" onPress={onPlay} />
        ) : cost > 0 ? (
          <Cta title={`Replay set ${set}`} note={`${cost} Oz, you have ${coins}`} disabled={coins < cost} onPress={onPlay} />
        ) : (
          <Cta title={state === "opening" ? "Opening…" : `Play set ${set}`} onPress={onPlay} />
        )}
        <SetTrail key={mode} progress={progress} authored={authored} chosen={set} onChoose={onSet} />
      </div>
    </div>
  );
}
