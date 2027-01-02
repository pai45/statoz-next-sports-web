"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

import { ChevronLeftIcon, LockIcon } from "@statoz/design-system/web";
import type { SportMatch, SportTeam } from "@/domain/matches";
import { ScoreAnswer, exactScorePoints, type PredictionQuiz } from "@/domain/predictions";
import arena from "@/features/games/quiz/components/knowledge-arena.module.css";
import { Confetti } from "@/features/games/quiz/components/stage";
// After the arena: both style the same paragraph, and the later one wins.
import clock from "@/features/games/daily-quiz/components/daily-quiz.module.css";
import { buzz } from "@/features/games/shared/stage/effects";
import { Cta } from "@/features/games/shared/stage/stage";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { Coin } from "@/features/matches/match-page/parts";
import { shortTeamName } from "@/features/matches/short-names";
import { sportDays, todayIn } from "@/features/matches/sport-days";
import { useBrowserTimeZone } from "@/features/matches/use-browser-time-zone";
import { QuizRoom } from "@/features/predictions/components/quiz-stage";
import room from "@/features/predictions/components/match-quiz.module.css";
import { lockCountdown } from "@/features/predictions/lock-countdown";
import { predictionFor, usePredictions } from "@/features/predictions/state/prediction-store";
import { sportFixtures } from "@/mocks/matches";
import { matchDemoAnchor } from "@/mocks/matches/anchor";
import { holdFullScreenMoment, useDemoNow, usePrefersReducedMotion } from "@/shared/hooks";

import { nextToCall, sayScore, scoreCall, scorelineOf, shareOf, stepped } from "../calls";
import { revealCall, submitScores, useScoreCalls, useSealAtKickoff } from "../state/use-scoreline";
import { Stepper, type TileTone } from "./score-tiles";
import s from "./score-screen.module.css";

/** The reveal: your call stands a moment, then one side turns to the real score, then the other. */
const standsMs = 1100;
const turnsMs = 480;
/** The streak may celebrate the first call of a day; it waits until the gold has been seen. */
const enteredMs = 1400;

const sides = ["home", "away"] as const;
const versus = (match: SportMatch) => `${shortTeamName(match.sport, match.home)} v ${shortTeamName(match.sport, match.away)}`;

/**
 * Scoreline on one match, full screen: the score is set on the big screen
 * itself and counts once it is submitted. The same screen follows it while the
 * match is on, and turns to the real score when it is over.
 */
export function ScoreScreen({ match, quiz }: { match: SportMatch; quiz: PredictionQuiz }) {
  const predictions = usePredictions();
  const prediction = predictionFor(predictions, match.id, quiz.id);
  const now = useDemoNow(matchDemoAnchor);
  const still = usePrefersReducedMotion();
  const timeZone = useBrowserTimeZone();
  const [draft, setDraft] = useState<number | null>(null);
  const [sent, setSent] = useState(false);
  const after = useRef<HTMLDivElement>(null);

  const [call] = useScoreCalls(useMemo(() => [match], [match]));
  const { state, called, score, points } = call ?? scoreCall(match, prediction)!;
  useSealAtKickoff(useMemo(() => (call ? [call] : []), [call]), now);

  const left = now == null ? null : Date.parse(match.kickoff) - now;
  const open = match.status === "scheduled" && (left == null || left > 0) && (!prediction || prediction.status === "open");
  const set = open ? draft ?? called : called;
  const inn = called != null && set === called;

  /* ---- The reveal ---- */

  const [beat, setBeat] = useState<0 | 1 | 2 | null>(null);
  // Started while rendering, so the real score never flashes by.
  if (state === "ready" && beat === null) setBeat(still ? 2 : 0);
  const opened = useRef(false);
  useEffect(() => {
    if (state !== "ready" || opened.current || !call) return;
    opened.current = true;
    revealCall(call);
  }, [state, call]);
  useEffect(() => {
    if (beat === null || beat === 2) return;
    const timer = window.setTimeout(() => {
      setBeat(beat === 0 ? 1 : 2);
      if (beat === 1) buzz(points ? "hit" : "miss");
    }, beat === 0 ? standsMs : turnsMs);
    return () => window.clearTimeout(timer);
  }, [beat, points]);
  const revealing = beat === 0 || beat === 1;
  const told = (state === "settled" || state === "ready") && !revealing;

  const busy = sent || revealing;
  useEffect(() => (busy ? holdFullScreenMoment() : undefined), [busy]);
  useEffect(() => {
    if (!sent) return;
    // Submit gives way to the next step, so the keyboard goes along with it.
    after.current?.querySelector("a")?.focus({ preventScroll: true });
    const timer = window.setTimeout(() => setSent(false), enteredMs);
    return () => window.clearTimeout(timer);
  }, [sent]);

  const submit = () => {
    if (set == null || !submitScores([{ match, score: set }])) return;
    buzz("hit");
    setDraft(null);
    setSent(true);
  };

  /* ---- What is next ---- */

  const callOf = (other: SportMatch) => { const own = scorelineOf(other); return own && scoreCall(other, predictionFor(predictions, other.id, own.id)); };
  const sealed = told ? sportFixtures.find((other) => other.id !== match.id && callOf(other)?.state === "ready") : undefined;
  const upcoming = sealed ?? (now == null ? undefined : nextToCall(match, now, (other) => callOf(other)?.called != null));
  const day = useMemo(() => sportDays(match.sport, timeZone).find(({ matches }) => matches.some(({ id }) => id === match.id))?.key, [match, timeZone]);
  const all = `/scoreline${day && day !== todayIn(timeZone) ? `?day=${day}` : ""}`;

  /* ---- What is on the screen ---- */

  const shows = (index: 0 | 1): { goals: number | null; tone: TileTone } => {
    const real = told || (revealing && beat > index);
    const from = real || state === "missed" ? score : set;
    const goals = from == null ? null : ScoreAnswer.decode(from)[sides[index]];
    if (state === "missed" || (real && !points)) return { goals, tone: "plain" };
    return { goals, tone: goals == null ? "empty" : !open || inn ? "gold" : "set" };
  };
  const live = match.status === "live";
  const names = `${match.home.name} versus ${match.away.name}`;
  const say = told && called != null && score != null ? `Full time ${sayScore(score)}. You called ${sayScore(called)}: ${points} points`
    : revealing ? ""
      : open ? (set == null ? "No score set" : `${inn ? "Submitted" : "Your score"}: ${match.home.name} ${ScoreAnswer.decode(set).home}, ${match.away.name} ${ScoreAnswer.decode(set).away}`)
        : called != null ? `You called ${sayScore(called)}` : "Closed. You did not call this one";

  const column = (team: SportTeam, index: 0 | 1) => (
    <div className={s.side}>
      <span className={s.team}><TeamBadge team={team} size={76} /><b>{shortTeamName(match.sport, team)}</b></span>
      <Stepper team={team} {...shows(index)} late={open && index === 1} onStep={open ? (by) => setDraft(stepped(set, sides[index], by)) : undefined} />
    </div>
  );

  return (
    <QuizRoom match={match} phase="play" opening={false} tone="var(--ds-color-accent-gold)" rows={0}>
      <div className={`${arena.game} ${room.game ?? ""} ${s.game}`}>
        <Link href={`/matches/${match.id}#predict`} className={arena.back} aria-label="Back to match"><ChevronLeftIcon size={34} aria-hidden="true" /></Link>
        <h1 className={`${arena.title} ${s.title}`}>Scoreline<span className="sr-only">: {names}</span></h1>

        <section className={`${arena.big} ${s.screen}`} data-gold={(inn && state !== "missed" && !told) || (told && points > 0) || undefined}>
          <i className={arena.cables} aria-hidden="true" />
          {told && called != null ? <Plate pace={points ? "paid" : "missed"}>{points ? `+${points} points` : "No points"}</Plate>
            : live ? <Plate pace="late">{match.liveMinute == null ? "Live" : `Live ${match.liveMinute}′`}</Plate>
              : open ? <p className={`${clock.clock} ${room.stake} ${s.lock}`} data-pace="bonus" role="img" aria-label={left == null ? undefined : `Locks in ${lockCountdown(left)}`}><LockIcon size={17} aria-hidden="true" /><span>{lockCountdown(left)}</span></p>
                : <Plate pace="stopped">{match.status === "finished" ? "Full time" : "Closed"}</Plate>}
          <div className={s.board} data-set={open || undefined}>{column(match.home, 0)}<em aria-hidden="true" />{column(match.away, 1)}</div>
          <p className={s.line}>
            {told && called != null ? <><Coin small mark={points ? "right" : "wrong"} label={`You called ${sayScore(called)}`} /><span>You <b>{sayScore(called)}</b></span>{prediction?.rewardEarned ? <strong>+{prediction.rewardEarned} XP</strong> : null}</>
              : state === "playing" && score != null ? <><Coin small mark={points ? "on" : "off"} label="Your score" /><span>Now <b>{sayScore(score)}</b></span>{points ? <strong>+{points}</strong> : null}</>
                : state === "missed" ? <span>You didn’t call this one</span>
                  : open && inn && set != null ? <span key={set} className={s.pop}><strong>{shareOf({ match, quiz }, set)}</strong> called {sayScore(set)}</span> : null}
          </p>
          <span className="sr-only" role="status">{say}</span>
        </section>

        <div ref={after} className={`${arena.after} ${s.after}`}>
          {revealing ? null
            : open && !inn ? <Cta title="Submit" disabled={set == null} onPress={submit} />
              : upcoming ? <><Cta title={sealed ? "Next result" : "Next match"} note={versus(upcoming)} href={`/matches/${upcoming.id}/predict/${quiz.id}`} /><Link href={all} className={`${arena.quiet} ${s.all}`}>All matches<i aria-hidden="true" /></Link></>
                : <Cta title="All matches" href={all} />}
        </div>
        {beat === 2 && points === exactScorePoints && !still ? <Confetti /> : null}
      </div>
    </QuizRoom>
  );
}

const Plate = ({ pace, children }: { pace: "late" | "paid" | "missed" | "stopped"; children: React.ReactNode }) => <p className={`${clock.clock} ${room.stake} ${s.lock}`} data-pace={pace}><span>{children}</span></p>;
