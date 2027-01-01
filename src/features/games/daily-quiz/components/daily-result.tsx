"use client";

import { useState } from "react";

import type { Sport } from "@/domain/sports";

import { dailyNumberFor } from "../../daily/day";
import { shareTextFor } from "../../daily/share";
import arena from "../../quiz/components/knowledge-arena.module.css";
import { BigScreen, Confetti, QuestionBoard, QuestionTrail, Top } from "../../quiz/components/stage";
import type { TriviaQuestion } from "../../quiz/types";
import { After } from "../../shared/stage/after";
import { Earned, Quiet, Score } from "../../shared/stage/stage";
import type { GameId } from "../../types";
import type { DailyQuizDay } from "../state/daily-quiz-store";
import { ClockVerdict } from "./shot-clock";

/** The score on the big screen, the next game of the day under it, and every question still on the trail to look back at. */
export function DailyResult({ sport, game, day, questions, fresh, good, onLeave }: {
  sport: Sport;
  game: GameId;
  day: DailyQuizDay;
  questions: TriviaQuestion[];
  /** Just played, so what it paid is counted up. */
  fresh: boolean;
  /** Good enough to celebrate. */
  good: boolean;
  onLeave: () => void;
}) {
  const [shown, setShown] = useState<number | null>(null);
  const hits = day.answers.map((answer) => answer.correct);
  const right = hits.filter(Boolean).length;
  const xp = day.answers.reduce((sum, answer) => sum + answer.xp, 0);
  const seconds = day.answers.reduce((sum, answer) => sum + answer.seconds, 0);
  const share = shareTextFor({ game: "Daily Quiz", sport, dailyNumber: dailyNumberFor(day.dayKey), score: `${right}/${hits.length}`, steps: hits, detail: `⏱ ${seconds}s` });

  return (
    <div className={arena.game}>
      <Top title="Daily Quiz" backLabel={shown === null ? "Leave Daily Quiz" : "Back to your result"} onBack={() => (shown === null ? onLeave() : setShown(null))} />
      {shown === null ? (
        <>
          <BigScreen>
            <Score value={right} of={hits.length} label={`${right} of ${hits.length} right`} />
            <Earned xp={xp} fresh={fresh} />
            <p className={arena.line}>in {seconds} seconds</p>
          </BigScreen>
          <div className={arena.after}>
            <After sport={sport} game={game} share={share} again="Next quiz in">
              <Quiet href={`/challenge?sport=${sport}`}>Challenge a friend</Quiet>
            </After>
          </div>
        </>
      ) : (
        <QuestionBoard question={questions[shown]} picked={day.answers[shown].picked} settled clock={<ClockVerdict answer={day.answers[shown]} timed />} />
      )}
      <QuestionTrail total={hits.length} answers={hits} at={shown ?? hits.length} onShow={(stop) => setShown(stop === hits.length || stop === shown ? null : stop)} />
      {fresh && good ? <Confetti /> : null}
    </div>
  );
}
