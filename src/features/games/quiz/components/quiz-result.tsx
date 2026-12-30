"use client";

import { useState, type CSSProperties } from "react";

import { StarIcon } from "@statoz/design-system/web";
import type { Sport } from "@/domain/sports";
import { modeLabels } from "@/mocks/games/quiz";

import { shareResult, sportEmojiFor, sportNames, type ShareOutcome } from "../../daily/share";
import { questionsPerSet, twoStarScore } from "../constants";
import type { AnswerResult, QuizMode, SetOutcome, TriviaQuestion } from "../types";
import { BigScreen, Confetti, Cta, pathName, QuestionBoard, QuestionTrail, Top } from "./stage";
import styles from "./knowledge-arena.module.css";

/** What each star asks for, out of ten. */
const starScores = [1, twoStarScore, questionsPerSet];

/** The score on the big screen, the next set under it, and every question still on the trail to look back at. */
export function QuizResult({ sport, mode, setNumber, questions, results, xp, coins, outcome, replayCost, next, onNext, onReplay, onDone }: {
  sport: Sport;
  mode: QuizMode;
  setNumber: number;
  questions: TriviaQuestion[];
  results: AnswerResult[];
  xp: number;
  coins: number;
  outcome: SetOutcome;
  replayCost: number;
  /** The next set not played yet, or null once the path is done. */
  next: number | null;
  onNext: (set: number) => void;
  onReplay: () => void;
  onDone: () => void;
}) {
  const [shown, setShown] = useState<number | null>(null);
  const [shared, setShared] = useState<ShareOutcome | null>(null);
  const answers = results.map((result) => result.correct);
  const correct = answers.filter(Boolean).length;
  const text = [`StatOz ${sportNames[sport]} Quiz ${sportEmojiFor(sport)} ${modeLabels[mode]} · Set ${setNumber} ${correct}/${answers.length}`, answers.map((hit) => (hit ? "🟩" : "🟥")).join("")].join("\n");
  const looking = shown === null ? null : questions[shown];

  return (
    <div className={styles.game}>
      <Top
        title={
          <>
            {pathName(mode)} · Set {setNumber}
          </>
        }
        backLabel={looking ? "Back to your result" : "Back to the sets"}
        onBack={() => (looking ? setShown(null) : onDone())}
      />
      {looking && shown !== null ? (
        <QuestionBoard question={looking} picked={looking.options.indexOf(results[shown].pickedLabel)} settled />
      ) : (
        <>
          <BigScreen>
            <p className={styles.score} role="status">
              {correct}
              <small>/{answers.length}</small>
              <span className="sr-only"> right</span>
            </p>
            <ul className={styles.stars} aria-label={`${outcome.stars} of 3 stars`}>
              {starScores.map((score, index) => (
                <li key={score} data-earned={index < outcome.stars || undefined} style={{ "--i": index } as CSSProperties}>
                  <StarIcon size={44} aria-hidden />
                  <small>
                    {score}/{questionsPerSet}
                  </small>
                </li>
              ))}
            </ul>
            {xp > 0 || coins > 0 ? (
              <p className={styles.earned}>
                {xp > 0 ? <b>+{xp} XP</b> : null}
                {coins > 0 ? <b>+{coins} Oz</b> : null}
              </p>
            ) : correct < outcome.bestBefore ? (
              <p className={styles.line}>
                Your best is {outcome.bestBefore}/{questionsPerSet}
              </p>
            ) : null}
          </BigScreen>
          <div className={styles.after}>
            {next === null ? <Cta title="All sets" onPress={onDone} /> : <Cta title={`Play set ${next}`} onPress={() => onNext(next)} />}
            <div className={styles.ways}>
              <button type="button" className={styles.quiet} onClick={onReplay}>
                Replay, {replayCost} Oz
              </button>
              <button type="button" className={styles.quiet} onClick={async () => setShared(await shareResult(text))}>
                {shared === "copied" ? "Copied" : shared === "shared" ? "Shared" : "Share"}
              </button>
            </div>
          </div>
        </>
      )}
      <QuestionTrail total={questions.length} answers={answers} at={shown ?? questions.length} onShow={(stop) => setShown(stop === questions.length || stop === shown ? null : stop)} />
      {outcome.starsGained > 0 && correct >= twoStarScore ? <Confetti /> : null}
    </div>
  );
}
