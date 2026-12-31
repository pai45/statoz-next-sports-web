"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { FlameIcon, QuizIcon } from "@statoz/design-system/web";
import { Button } from "@/design-system/components/actions/button/button";
import type { Sport } from "@/domain/sports";
import { useAuthSession, useRequireAuth } from "@/features/auth";
import { DailyIntro, ShareButton } from "../../daily/components/daily-kit";
import { useFullScreenMoment, usePrefersReducedMotion } from "@/shared/hooks";

import type { GameLauncherProps } from "../../components/game-launcher";
import { dailyNumberFor, todayKey } from "../../daily/day";
import { shareTextFor, sportNames } from "../../daily/share";
import { useDailyCountdown } from "../../daily/use-countdown";
import { ensureLoaded, labelFor, poolFor } from "../../quiz/state/question-bank";
import type { TriviaQuestion } from "../../quiz/types";
import { ArenaDialog } from "../../quiz/components/arena-shell";
import { RoundFrame, RoundMetric, RoundScore, RoundStage, RoundTimer, RoundVerdict } from "../../quiz/components/quiz-round";
import arena from "../../quiz/components/arena.module.css";
import styles from "../../quiz/components/quiz-round.module.css";
import { sportForGame } from "@/mocks/games";
import { dailyQuizLength, dailyQuizMix, secondsPerQuestion, speedBonusWindowSeconds } from "../constants";
import { answerXp, dailyQuizQuestions } from "../engine/pick";
import {
  beginDailyQuiz,
  dailyQuizDayFor,
  recordDailyAnswer,
  useDailyQuizRecord,
  type DailyQuizDay,
} from "../state/daily-quiz-store";

/**
 * The Daily Quiz: five questions, the same for everyone today, fifteen seconds
 * each. Tapping an option answers it; there is no LOCK IN step, because the
 * clock is the commitment.
 *
 * Answers are saved as they land, so leaving resumes at the next question,
 * behind a screen that waits: no clock starts on its own.
 * Leaving while a question is on screen counts it as a miss, otherwise a peek
 * followed by a fresh clock would be free.
 */

const verdictHoldMs = 1100;

type Loaded = { dayKey: string; questions: TriviaQuestion[] };

export function DailyQuiz({ game }: GameLauncherProps) {
  const sport = sportForGame(game);
  const record = useDailyQuizRecord();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  // True while the play screen owns the window, so the last verdict gets its
  // beat before the result replaces it.
  const [playing, setPlaying] = useState(false);

  // The day is fixed when the screen opens, so a run that crosses midnight
  // finishes the quiz it started.
  useEffect(() => {
    let cancelled = false;
    const dayKey = todayKey();
    void Promise.all(dailyQuizMix.map(({ mode }) => ensureLoaded(sport, mode))).then(() => {
      if (cancelled) return;
      const pools = Object.fromEntries(dailyQuizMix.map(({ mode }) => [mode, poolFor(sport, mode)]));
      const questions = dailyQuizQuestions(sport, dayKey, pools);
      if (questions.length < dailyQuizLength) setFailed(true);
      else setLoaded({ dayKey, questions });
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => {
      cancelled = true;
    };
  }, [sport]);

  const day = loaded ? dailyQuizDayFor(record, sport, loaded.dayKey) : null;
  // A day opened before the pools changed keeps the questions it was dealt.
  const questions = useMemo(() => {
    if (!loaded) return [];
    if (!day || day.questionIds.length === 0) return loaded.questions;
    const all = dailyQuizMix.flatMap(({ mode }) => poolFor(sport, mode));
    const byId = new Map(all.map((question) => [question.id, question]));
    const kept = day.questionIds.map((id) => byId.get(id)).filter((q): q is TriviaQuestion => Boolean(q));
    return kept.length === day.questionIds.length ? kept : loaded.questions;
  }, [loaded, day, sport]);

  if (failed) return <Unavailable sport={sport} />;
  if (!loaded) return <Frame sport={sport} dayKey={null}><p className={styles.intro} role="status">Loading today’s quiz…</p></Frame>;

  const dayKey = loaded.dayKey;
  if (!playing && day?.completed) {
    return <DailyResult sport={sport} dayKey={dayKey} day={day} questions={questions} />;
  }

  if (!playing) {
    return (
      <DailyQuizIntro
        game={game}
        sport={sport}
        dayKey={dayKey}
        answers={day?.answers ?? []}
        onStart={() => {
          beginDailyQuiz(sport, dayKey, questions.map((question) => question.id));
          setPlaying(true);
        }}
      />
    );
  }

  return (
    <DailyPlay
      sport={sport}
      dayKey={dayKey}
      questions={questions}
      startAt={day?.answers.length ?? 0}
      previous={day?.answers.map((answer) => answer.correct) ?? []}
      onDone={() => setPlaying(false)}
    />
  );
}

/* ---- Shell ----------------------------------------------------------------- */

function useLeave(sport: Sport) {
  const router = useRouter();
  return useCallback(() => {
    // Opened from the hub, go back there; opened from a link, go to the hub.
    if (window.history.length > 1) router.back();
    else router.push(`/quiz/${sport}`);
  }, [router, sport]);
}

function Frame({ sport, dayKey, children }: {
  sport: Sport;
  dayKey: string | null;
  children: React.ReactNode;
}) {
  const leave = useLeave(sport);
  return <RoundFrame sport={sport} room="daily-quiz" title="Daily Quiz" subtitle={dayKey ? `${sportNames[sport]} · #${dailyNumberFor(dayKey)}` : sportNames[sport]} onExit={leave}>
    {children}
  </RoundFrame>;
}

function Unavailable({ sport }: { sport: Sport }) {
  return <Frame sport={sport} dayKey={null}><div className={styles.intro}>
    <p role="status">Today’s quiz couldn’t load.</p>
    <Link href={`/quiz/${sport}`} className={arena.secondary}>Back to quizzes</Link>
  </div></Frame>;
}

function DailyQuizIntro({ game, sport, dayKey, answers, onStart }: { game: GameLauncherProps["game"]; sport: Sport; dayKey: string; answers: DailyQuizDay["answers"]; onStart: () => void }) {
  if (answers.length > 0) return <Frame sport={sport} dayKey={dayKey}>
    <DailyIntro
      game={game}
      heading="Ready?"
      rule="The clock starts when you do."
      facts={[
        { label: "Question", value: `${answers.length + 1}/${dailyQuizLength}` },
        { label: "Correct", value: answers.filter((answer) => answer.correct).length },
        { label: "Per question", value: `${secondsPerQuestion}s` },
      ]}
      startLabel="Keep playing"
      onStart={onStart}
    />
  </Frame>;
  return <Frame sport={sport} dayKey={dayKey}>
    <DailyIntro
      game={game}
      heading="Beat the clock"
      rule={`Tap an answer to lock it in. Get it right within ${speedBonusWindowSeconds} seconds for bonus XP.`}
      facts={[
        { label: "Questions", value: dailyQuizLength },
        { label: "Per question", value: `${secondsPerQuestion}s` },
        { label: "Entry", value: "Free" },
      ]}
      startLabel="Start daily quiz"
      onStart={onStart}
    />
  </Frame>;
}

/* ---- Play ------------------------------------------------------------------ */

type Verdict = { picked: number | null; correct: boolean; xp: number };

function DailyPlay({
  sport,
  dayKey,
  questions,
  startAt,
  previous,
  onDone,
}: {
  sport: Sport;
  dayKey: string;
  questions: TriviaQuestion[];
  startAt: number;
  previous: boolean[];
  onDone: () => void;
}) {
  const reduced = usePrefersReducedMotion();
  useFullScreenMoment();
  const leave = useLeave(sport);
  const [index, setIndex] = useState(startAt);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [history, setHistory] = useState<boolean[]>(previous);
  const [remainingMs, setRemainingMs] = useState(secondsPerQuestion * 1000);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const startedAt = useRef(0);
  const answeredRef = useRef(false);
  const clock = useRef<number | null>(null);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });

  const question = questions[index];

  const answer = useCallback(
    (picked: number | null) => {
      if (answeredRef.current || !question) return;
      answeredRef.current = true;
      if (clock.current !== null) window.clearInterval(clock.current);
      const elapsed = performance.now() - startedAt.current;
      const seconds = Math.min(secondsPerQuestion, Math.ceil(elapsed / 1000));
      const correct = picked !== null && picked === question.correctIndex;
      const xp = answerXp(question, correct, seconds);
      recordDailyAnswer(sport, dayKey, { picked, correct, seconds, xp });
      setVerdict({ picked, correct, xp });
      setRemainingMs(Math.max(0, secondsPerQuestion * 1000 - elapsed));
      setHistory((current) => [...current, correct]);
    },
    [question, sport, dayKey],
  );

  // Start the clock for each question, and run it down.
  useEffect(() => {
    answeredRef.current = false;
    startedAt.current = performance.now();
    const id = window.setInterval(() => {
      const left = secondsPerQuestion * 1000 - (performance.now() - startedAt.current);
      setRemainingMs(Math.max(0, left));
      if (left <= 0) answer(null);
    }, 100);
    clock.current = id;
    return () => window.clearInterval(id);
    // `answer` changes with the question, which is exactly when this restarts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  // After the verdict, move on. The store marks the day complete on the last
  // answer, which swaps this screen for the result.
  useEffect(() => {
    if (!verdict) return;
    const last = index >= questions.length - 1;
    const id = window.setTimeout(() => {
      if (last) {
        done.current();
        return;
      }
      // A fresh clock and a clean slate for the next question.
      setVerdict(null);
      setRemainingMs(secondsPerQuestion * 1000);
      setIndex((current) => current + 1);
    }, reduced ? 700 : verdictHoldMs);
    return () => window.clearTimeout(id);
  }, [verdict, index, questions.length, reduced]);

  if (!question) return null;

  const fraction = remainingMs / (secondsPerQuestion * 1000);
  const urgent = remainingMs <= 5000 && !verdict;
  const secondsLeft = Math.ceil(remainingMs / 1000);

  return (
    <RoundFrame sport={sport} room="daily-quiz" title="Daily Quiz" subtitle={`${sportNames[sport]} · #${dailyNumberFor(dayKey)}`} live
      onExit={() => verdict ? leave() : setConfirmLeave(true)}
    >
      <RoundStage
        sport={sport} question={question} index={index} total={questions.length} answers={history}
        selected={verdict?.picked ?? null} phase={verdict ? "resolved" : "picking"}
        onSelect={answer}
        timer={<RoundTimer seconds={secondsLeft} fraction={fraction} urgent={urgent} stopped={verdict !== null} />}
        status={verdict ? (
          <RoundVerdict kind={verdict.correct ? "correct" : verdict.picked === null ? "timeout" : "incorrect"}>
            {verdict.correct ? `+${verdict.xp} XP` : `Answer: ${question.options[question.correctIndex]}`}
          </RoundVerdict>
        ) : <p className={styles.hint}>Choose an answer before time runs out.</p>}
      />
      {confirmLeave && <ArenaDialog title="Leave the daily quiz?" onClose={() => setConfirmLeave(false)}>
        <p className={arena.bodyCopy}>Leaving an unanswered question counts as a miss. Your other answers are saved for today.</p>
        <Button size="lg" fullWidth accent="var(--arena-accent)" onClick={() => setConfirmLeave(false)}>Keep playing</Button>
        <button type="button" className={arena.secondary} onClick={() => { answer(null); leave(); }}>Leave quiz</button>
      </ArenaDialog>}
    </RoundFrame>
  );
}

/* ---- Result ---------------------------------------------------------------- */

function DailyResult({
  sport,
  dayKey,
  day,
  questions,
}: {
  sport: Sport;
  dayKey: string;
  day: DailyQuizDay;
  questions: TriviaQuestion[];
}) {
  const session = useAuthSession();
  const requireAuth = useRequireAuth();
  const { countdown } = useDailyCountdown();

  const correct = day.answers.filter((answer) => answer.correct).length;
  const xp = day.answers.reduce((sum, answer) => sum + answer.xp, 0);
  const seconds = day.answers.reduce((sum, answer) => sum + answer.seconds, 0);
  const perfect = correct === day.answers.length;
  const text = shareTextFor({
    game: "Daily Quiz",
    sport,
    dailyNumber: dailyNumberFor(dayKey),
    score: `${correct}/${day.answers.length}`,
    steps: day.answers.map((answer) => answer.correct),
    detail: `⏱ ${seconds}s`,
  });

  return (
    <Frame sport={sport} dayKey={dayKey}>
      <div className={styles.resultLayout} data-quiet>
        <RoundScore correct={correct} answers={day.answers.map(answer => answer.correct)}>
          <dl className={styles.scoreStats}>
            <RoundMetric label="Time used">{seconds}s</RoundMetric>
            <RoundMetric label="XP earned" tone="gold">+{xp}</RoundMetric>
          </dl>
        </RoundScore>
        <div className={styles.resultActions}>
          <h2>{perfect ? "Perfect run" : "Daily quiz complete"}</h2>
          {countdown && <p className={arena.bodyCopy}>Next quiz in {countdown}</p>}
          <ShareButton text={text} />
          <Link href={`/play/quiz/${sport}`} className={arena.secondary}>Play quiz sets <QuizIcon size={16} aria-hidden /></Link>
          <Link href={`/quiz/${sport}`} className={arena.secondary}>Back to today’s games</Link>
          {session.status === "guest" && <div className={styles.login}>
            <FlameIcon size={20} aria-hidden />
            <p>Log in to keep your daily streak.</p>
            <button type="button" onClick={() => requireAuth({ intent: "keep your streak", message: "Log in to keep your daily streak.", returnTo: `/quiz/${sport}` })}>Log in</button>
          </div>}
          <details className={arena.review}>
            <summary>Review answers</summary>
            <ol>{questions.map((question, index) => {
              const answer = day.answers[index];
              if (!answer) return null;
              return <li key={question.id}>
                <span className={arena.reviewState} data-correct={answer.correct}>{index + 1} · {answer.correct ? "Correct" : answer.picked === null ? "Time’s up" : "Incorrect"}</span>
                <strong>{question.prompt}</strong>
                <p>{answer.correct ? `${labelFor(question, answer.picked ?? undefined)} · ${answer.seconds}s` : `Answer: ${question.options[question.correctIndex]}`}</p>
                {!answer.correct && answer.picked !== null && <p>Your answer: {labelFor(question, answer.picked)}</p>}
              </li>;
            })}</ol>
          </details>
        </div>
      </div>
    </Frame>
  );
}
