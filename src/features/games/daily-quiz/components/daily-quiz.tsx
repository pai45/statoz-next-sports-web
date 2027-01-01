"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { accentVar, TrophyIcon } from "@statoz/design-system/web";
import { sportForGame } from "@/mocks/games";

import type { GameLauncherProps } from "../../components/game-launcher";
import { useDailyLeave } from "../../daily/components/daily-kit";
import { todayKey } from "../../daily/day";
import arena from "../../quiz/components/knowledge-arena.module.css";
import { Arena, BigScreen, Cta, QuestionTrail, Top } from "../../quiz/components/stage";
import { ensureLoaded, poolFor } from "../../quiz/state/question-bank";
import type { TriviaQuestion } from "../../quiz/types";
import { GameLandingAd } from "../../shared/components/game-landing-ad";
import { dailyQuizLength, dailyQuizMix, secondsPerQuestion } from "../constants";
import { dailyQuizQuestions } from "../engine/pick";
import { beginDailyQuiz, dailyQuizDayFor, recordDailyAnswer, useDailyQuizRecord } from "../state/daily-quiz-store";
import { DailyPlay } from "./daily-play";
import { DailyResult } from "./daily-result";
import styles from "./daily-quiz.module.css";

/**
 * The Daily Quiz: five questions, the same for everyone today, fifteen seconds
 * each. It is played on Knowledge Arena's big screen and keys, in a studio of
 * its own, with a shot clock on top of the screen.
 *
 * Answers are saved as they land, so leaving resumes at the next question,
 * behind a screen that waits: no clock starts on its own.
 */

/** This share right turns the lights gold, as a second star does in Knowledge Arena. */
const goodShare = 0.7;

type Loaded = { dayKey: string; questions: TriviaQuestion[] };

export function DailyQuiz({ game, entry }: GameLauncherProps) {
  const sport = sportForGame(game);
  const record = useDailyQuizRecord();
  const leave = useDailyLeave(sport);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  /** Turned up by "Try again". */
  const [attempt, setAttempt] = useState(0);
  // `playing` holds until the last verdict has had its beat, though the day is complete by then.
  const [view, setView] = useState<"waiting" | "playing" | "played">("waiting");

  // The day is fixed when the screen opens, so a run that crosses midnight
  // finishes the quiz it started.
  useEffect(() => {
    let live = true;
    const dayKey = todayKey();
    void Promise.all(dailyQuizMix.map(({ mode }) => ensureLoaded(sport, mode))).then(() => {
      if (!live) return;
      const pools = Object.fromEntries(dailyQuizMix.map(({ mode }) => [mode, poolFor(sport, mode)]));
      const questions = dailyQuizQuestions(sport, dayKey, pools);
      if (questions.length < dailyQuizLength) setFailed(true);
      else setLoaded({ dayKey, questions });
    });
    return () => {
      live = false;
    };
  }, [sport, attempt]);

  const day = loaded ? dailyQuizDayFor(record, sport, loaded.dayKey) : null;
  // A day opened before the pools changed keeps the questions it was dealt.
  const questions = useMemo(() => {
    if (!loaded) return [];
    if (!day || day.questionIds.length === 0) return loaded.questions;
    const all = dailyQuizMix.flatMap(({ mode }) => poolFor(sport, mode));
    const byId = new Map(all.map((question) => [question.id, question]));
    const kept = day.questionIds.map((id) => byId.get(id)).filter((question): question is TriviaQuestion => Boolean(question));
    return kept.length === day.questionIds.length ? kept : loaded.questions;
  }, [loaded, day, sport]);

  const stage = { sport, room: "daily-quiz", tone: accentVar(entry.accent) } as const;
  const hits = day?.answers.map((answer) => answer.correct) ?? [];

  if (loaded && view === "playing") {
    return (
      <Arena {...stage} phase="play">
        <DailyPlay name="Daily Quiz" questions={questions} previous={hits} onAnswer={(answer) => recordDailyAnswer(sport, loaded.dayKey, answer)} onLeave={leave} onDone={() => setView("played")} />
      </Arena>
    );
  }

  if (day?.completed) {
    const good = hits.filter(Boolean).length / hits.length >= goodShare;
    return (
      <Arena {...stage} phase="result" tone={good ? "var(--ds-color-accent-gold)" : stage.tone}>
        <DailyResult sport={sport} game={game} day={day} questions={questions} fresh={view === "played"} good={good} onLeave={leave} />
      </Arena>
    );
  }

  const begun = hits.length > 0;
  return (
    <Arena {...stage} phase="start">
      <div className={arena.game}>
        <Top
          backLabel="Leave Daily Quiz"
          onBack={leave}
          tool={
            <Link href={`/leaderboard?type=games&sport=${sport}&mode=${game}`} className={arena.tool} aria-label="Leaderboard">
              <TrophyIcon size={26} aria-hidden />
            </Link>
          }
        />
        <BigScreen>
          <h1 className={`${arena.logo} ${styles.name}`}>
            <span>Daily</span> <span>Quiz</span>
          </h1>
          <p className={arena.line} role="status">
            {failed ? "Today’s questions didn’t load" : begun ? `Question ${hits.length + 1} is next` : `Five questions, ${secondsPerQuestion} seconds each`}
          </p>
        </BigScreen>
        <div className={`${arena.start} ${styles.begin}`} data-waiting={(!loaded && !failed) || undefined}>
          {failed ? (
            <Cta
              title="Try again"
              onPress={() => {
                setFailed(false);
                setAttempt(attempt + 1);
              }}
            />
          ) : (
            <Cta
              title={begun ? "Keep playing" : "Play"}
              onPress={() => {
                if (!loaded) return;
                beginDailyQuiz(sport, loaded.dayKey, questions.map((question) => question.id));
                setView("playing");
              }}
            />
          )}
        </div>
        {begun ? <QuestionTrail total={questions.length} answers={hits} at={hits.length} /> : null}
      </div>
      <GameLandingAd />
    </Arena>
  );
}
