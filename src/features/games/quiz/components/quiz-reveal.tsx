"use client";

import { Button } from "@/design-system/components/actions/button/button";
import type { Sport } from "@/domain/sports";
import { levelProgress } from "@/domain/progression";
import { modeLabels } from "@/mocks/games/quiz";
import type { AnswerResult, QuizMode, SetOutcome } from "../types";
import { ShareButton } from "../../daily/components/daily-kit";
import { sportEmojiFor } from "../../daily/share";
import { ArenaStars, sportNames } from "./arena-shell";
import { RoundFrame, RoundMetric, RoundScore } from "./quiz-round";
import arena from "./arena.module.css";
import styles from "./quiz-round.module.css";

export type QuizRevealProps = {
  sport: Sport;
  mode: QuizMode;
  setNumber: number;
  results: AnswerResult[];
  totalXp: number;
  xpBefore: number;
  outcome: SetOutcome;
  bestStreak: number;
  coinsEarned: number;
  replayCost: number;
  hasNextSet: boolean;
  onNext: () => void;
  onReplay: () => void;
  onDone: () => void;
};

export function QuizReveal({ sport, mode, setNumber, results, totalXp, xpBefore, outcome, bestStreak, coinsEarned, replayCost, hasNextSet, onNext, onReplay, onDone }: QuizRevealProps) {
  const answers = results.map(result => result.correct);
  const correct = answers.filter(Boolean).length;
  const level = levelProgress(xpBefore + totalXp);
  const shareText = [
    `StatOz ${sportNames[sport]} Quiz ${sportEmojiFor(sport)} ${modeLabels[mode]} · Set ${setNumber} ${correct}/${answers.length}`,
    answers.map((hit) => (hit ? "🟩" : "🟥")).join(""),
  ].join("\n");

  return (
    <RoundFrame sport={sport} title={correct === answers.length ? "Perfect run" : "Set complete"}
      subtitle={`${sportNames[sport]} · ${modeLabels[mode]} · Set ${setNumber}`} onExit={onDone} exitLabel="Back to sets"
    >
      <div className={styles.resultLayout}>
        <RoundScore correct={correct} answers={answers}>
          <div className={styles.stars}>
            <ArenaStars count={outcome.stars} large />
            {outcome.starsGained > 0 && <p className={styles.hint}>+{outcome.starsGained} mastery {outcome.starsGained === 1 ? "star" : "stars"}</p>}
          </div>
          <dl className={styles.scoreStats}>
            <RoundMetric label="Best streak">{bestStreak}</RoundMetric>
            <RoundMetric label="XP banked" tone="gold">+{totalXp}</RoundMetric>
            <RoundMetric label="Oz earned" tone="gold">+{coinsEarned}</RoundMetric>
          </dl>
        </RoundScore>
        <div className={styles.resultActions}>
          {correct > outcome.bestBefore && !outcome.newlyCleared && <p className={styles.eyebrow}>New personal best</p>}
          <div className={arena.level}><span>Level {level.level}</span><span>{level.intoLevel}/{level.levelSpan} XP</span></div>
          <progress className={arena.levelProgress} value={level.fraction} max={1} aria-label="Level progress" />
          {totalXp === 0 && outcome.bestBefore > 0 && <p className={arena.bodyCopy}>Beat your best of {outcome.bestBefore}/{results.length} to bank more XP.</p>}
          <Button size="lg" fullWidth accent="var(--arena-accent)" onClick={hasNextSet ? onNext : onDone}>
            {hasNextSet ? `Play set ${setNumber + 1}` : "Back to sets"}
          </Button>
          <ShareButton text={shareText} />
          <button type="button" className={arena.secondary} onClick={onReplay}>Replay set · {replayCost} Oz</button>
          {hasNextSet && <button type="button" className={arena.secondary} onClick={onDone}>Back to sets</button>}
          <details className={arena.review}>
            <summary>Review answers</summary>
            <ol>{results.map((result, index) => <li key={index}>
              <span className={arena.reviewState} data-correct={result.correct}>{index + 1} · {result.correct ? "Correct" : "Incorrect"}</span>
              <strong>{result.prompt}</strong>
              <p>{result.correct ? result.correctLabel : `Answer: ${result.correctLabel}`}</p>
              {!result.correct && <p>Your answer: {result.pickedLabel}</p>}
            </li>)}</ol>
          </details>
        </div>
      </div>
    </RoundFrame>
  );
}
