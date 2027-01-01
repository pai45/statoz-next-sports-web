"use client";

import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode, Ref } from "react";

import { BoltIcon, CheckIcon, ChevronLeftIcon, CloseIcon, StarIcon } from "@statoz/design-system/web";
import type { SportMatch, SportTeam } from "@/domain/matches";
import {
  ScoreAnswer,
  answerLabel,
  isScoreQuestion,
  settledAnswerFor,
  voteShare,
  votesFor,
  type PredictionVoteBreakdown,
  type QuizQuestion,
} from "@/domain/predictions";
import clock from "@/features/games/daily-quiz/components/daily-quiz.module.css";
import arena from "@/features/games/quiz/components/knowledge-arena.module.css";
import { wavePath, waveY } from "@/features/games/quiz/components/stage";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { sideColors } from "@/features/matches/match-page/colors";
import { AskGlyph } from "@/features/matches/match-page/glyphs";
import { raceName, shortTeamName } from "@/features/matches/short-names";
import { useBrowserTimeZone, useClockFormat } from "@/features/matches/use-browser-time-zone";
import { matchDemoAnchor } from "@/mocks/matches/anchor";
import { publicAsset } from "@/shared/config";
import { useDemoNow } from "@/shared/hooks";

import { lockCountdown } from "../lock-countdown";
import styles from "./match-quiz.module.css";

/**
 * The pieces of a match quiz. It is played on Knowledge Arena's big screen and
 * keys, like the Daily Quiz, but in the match's own ground: the two sides light
 * it, and a tap shows how everyone else went, because nobody knows yet who is right.
 */

/* ---- The ground ---------------------------------------------------------------- */

export function QuizRoom({ match, phase, opening, tone, rows, children }: {
  match: SportMatch;
  phase: "play" | "result";
  /** The name is up, and the lights are still on. */
  opening: boolean;
  tone: string;
  /** Rows of keys to keep room for, so the big screen hangs still from one question to the next. */
  rows: number;
  children: ReactNode;
}) {
  const race = match.sport === "motorsport";
  const sides = race ? null : sideColors({ match });
  const style = { "--tone": tone, "--home": sides?.home ?? tone, "--away": sides?.away ?? tone, "--rows": rows } as CSSProperties;
  return (
    <div className={`${arena.arena} ${styles.room}`} data-phase={phase} data-opening={opening || undefined} data-many={rows > 5 || undefined} data-prediction-fullscreen style={style}>
      <div className={styles.ground} aria-hidden="true">
        <Image src={publicAsset(`/assets/backgrounds/hub/${match.sport}-wide.svg`)} alt="" fill unoptimized sizes="100vw" />
      </div>
      {children}
    </div>
  );
}

/** The arrow and the match in one line, where Knowledge Arena has its title. */
export function MatchLine({ match, hideScore, back }: {
  match: SportMatch;
  /** The reveal is about to say it. */
  hideScore: boolean;
  /** A step back inside the quiz. Left out, the arrow leads to the match. */
  back?: { label: string; run: () => void };
}) {
  const race = match.sport === "motorsport";
  // The same local clock as the match page this quiz was opened from.
  const timeZone = useBrowserTimeZone(), clock = useClockFormat();
  const arrow = <ChevronLeftIcon size={34} aria-hidden="true" />;
  return (
    <>
      {back
        ? <button type="button" className={arena.back} aria-label={back.label} onClick={back.run}>{arrow}</button>
        : <Link href={`/matches/${match.id}#predict`} className={arena.back} aria-label="Back to match">{arrow}</Link>}
      <h1 className={`${arena.title} ${styles.fixture}`} data-race={race || undefined}>
        {race ? null : <><span className="sr-only">{match.home.name} versus {match.away.name}. </span><Side match={match} team={match.home} /></>}
        <span className={styles.middle}>
          <strong>
            {race ? raceName(match.home.name)
              : match.status === "scheduled" ? new Date(match.kickoff).toLocaleTimeString("en-GB", { ...clock, timeZone })
                : hideScore ? "v" : `${shortScore(match.homeScore)} – ${shortScore(match.awayScore)}`}
          </strong>
          <Status match={match} />
        </span>
        {race ? null : <Side match={match} team={match.away} />}
      </h1>
    </>
  );
}

/** A side as people say it. A tennis player goes by the surname. */
export const sideName = (match: SportMatch, team: SportTeam) => (match.sport === "tennis" ? team.name.replace(/^\S+\s+(?=\S)/, "") : shortTeamName(match.sport, team));

function Side({ match, team }: { match: SportMatch; team: SportTeam }) {
  return (
    <span className={styles.side} aria-hidden="true">
      <TeamBadge team={team} size={32} />
      <span>{sideName(match, team)}</span>
    </span>
  );
}

/** The one clock on the screen: when the answers lock, or where the match is. */
function Status({ match }: { match: SportMatch }) {
  const now = useDemoNow(matchDemoAnchor);
  if (match.status === "finished") return <small>Full time</small>;
  if (match.status === "live") return <small data-tone="live">Live{match.sport === "football" && match.liveMinute != null ? ` ${match.liveMinute}′` : ""}</small>;
  const untilLockMs = now == null ? null : Date.parse(match.kickoff) - now;
  return <small data-tone="lock">{untilLockMs != null && untilLockMs <= 0 ? "Closed" : `Locks in ${lockCountdown(untilLockMs)}`}</small>;
}

/** Cricket carries `161/5 (18/20 ov, target 156)`; the line only has room for the runs. */
function shortScore(score: SportMatch["homeScore"]): string {
  return score == null ? "–" : String(score).replace(/\s*\(.*$/, "");
}

/* ---- On the big screen ----------------------------------------------------------- */

/**
 * On the screen's top edge, where the Daily Quiz has its clock: what an answer
 * is worth, and after the match what it paid.
 */
export function Stake({ pace = "bonus", children }: { /** bonus: to be won · paid · missed · stopped: neither. */ pace?: "bonus" | "paid" | "missed" | "stopped"; children: ReactNode }) {
  return (
    <p className={`${clock.clock} ${styles.stake}`} data-pace={pace}>
      {pace === "bonus" || pace === "paid" ? <BoltIcon size={17} aria-hidden="true" /> : null}
      <span>{children}</span>
    </p>
  );
}

export function Question({ text, headingRef }: { text: string; headingRef: Ref<HTMLHeadingElement> }) {
  return <h2 key={text} ref={headingRef} tabIndex={-1} className={arena.question} data-long={text.length > 48 || undefined}>{text}</h2>;
}

const maxGoals = 15;

/** A scoreline is called a side at a time: its goals between a minus and a plus. */
export function ScoreKeys({ match, score, onChange }: { match: SportMatch; score: { home: number; away: number }; onChange: (answer: number) => void }) {
  const side = (team: SportTeam, goals: number, set: (goals: number) => void) => (
    <div role="group" aria-label={`${team.name} goals`}>
      <span aria-hidden="true"><TeamBadge team={team} size={28} /></span>
      <span aria-hidden="true">{sideName(match, team)}</span>
      <button type="button" className={arena.key} disabled={goals <= 0} aria-label={`Remove a goal from ${team.name}`} onClick={() => set(goals - 1)}><i aria-hidden="true" /></button>
      <output aria-label={`${team.name} goals`}><b key={goals}>{goals}</b></output>
      <button type="button" className={arena.key} disabled={goals >= maxGoals} aria-label={`Add a goal for ${team.name}`} onClick={() => set(goals + 1)}><i data-plus aria-hidden="true" /></button>
    </div>
  );
  return (
    <div className={styles.steps}>
      {side(match.home, score.home, (home) => onChange(ScoreAnswer.encode(home, score.away)))}
      {side(match.away, score.away, (away) => onChange(ScoreAnswer.encode(score.home, away)))}
    </div>
  );
}

/* ---- The keys ---------------------------------------------------------------------- */

/** "16 - 30 min" stays on one line as "16–30 min". */
export const tight = (label: string) => label.replace(/(\d)\s*[-–]\s*(\d)/g, "$1–$2");

/** The side an option names, so a team answer can wear its crest. */
export function teamForOption(match: SportMatch, option: string): SportTeam | undefined {
  if (match.sport === "motorsport") return undefined;
  return [match.home, match.away].find((team) => team.name === option || team.shortName === option);
}

/** A row to an answer. A scoreline takes a row for each side and one for the button. */
export const rowsFor = (question: QuizQuestion) => (isScoreQuestion(question) ? 3 : question.options.length);

/**
 * The answers to a question, one below the other. Once one is picked the others step back and every
 * key fills up to how many players chose it. With `told` the right one lights up.
 */
export function AnswerKeys({ match, question, picked, votes, crowd, told, waiting = false, onPick }: {
  match: SportMatch;
  question: QuizQuestion;
  picked: number | undefined;
  votes: PredictionVoteBreakdown | undefined;
  /** Show how everyone went. */
  crowd: boolean;
  told: boolean;
  /** An answer was just given, and the next question is on its way. */
  waiting?: boolean;
  /** Left out, the answers can only be read. */
  onPick?: (answer: number) => void;
}) {
  const correct = told ? settledAnswerFor(question) : null;
  const answers = shownAnswers(question, votes, picked, correct, crowd);
  const sides = question.options.some((option) => teamForOption(match, option));
  return (
    <div key={question.id} className={`${arena.keys} ${styles.keys}`} role="group" aria-label="Answers" data-many={answers.length > 5 || undefined}>
      {answers.map((answer, index) => {
        const label = answerLabel(question, answer);
        const team = teamForOption(match, label);
        const share = crowd ? Math.round(voteShare(votes, answer) * 100) : null;
        const mine = answer === picked;
        const state = correct != null ? (answer === correct ? "hit" : mine ? "miss" : "rest") : mine ? "picked" : (waiting || !onPick) && picked != null ? "rest" : undefined;
        return (
          <button
            key={answer}
            type="button"
            className={arena.key}
            data-state={state}
            data-share={share == null ? undefined : true}
            aria-pressed={onPick ? mine : undefined}
            aria-keyshortcuts={onPick ? String(index + 1) : undefined}
            disabled={!onPick}
            style={{ "--i": index, "--share": `${share ?? 0}%` } as CSSProperties}
            onClick={() => onPick?.(answer)}
          >
            {sides ? <span className={styles.face} aria-hidden="true">{team ? <TeamBadge team={team} size={28} /> : <AskGlyph name={/goal/i.test(label) ? "clean_sheet" : "draw"} />}</span> : null}
            <span className={styles.label}>{team ? sideName(match, team) : isScoreQuestion(question) ? label.replace(" - ", " – ") : tight(label)}</span>
            {mine && !onPick ? <span className="sr-only">, your answer</span> : null}
            {share == null ? null : <small className={styles.share}>{share}%</small>}
            {state === "hit" ? <CheckIcon size={24} aria-label="Right answer" /> : state === "miss" ? <CloseIcon size={24} aria-label="Wrong" /> : null}
          </button>
        );
      })}
    </div>
  );
}

/**
 * A choice shows every option. A scoreline has no list of its own, so it shows
 * the ones most players went for, always with the player's and the real one; in
 * the reveal it shows only those two.
 */
function shownAnswers(question: QuizQuestion, votes: PredictionVoteBreakdown | undefined, picked: number | undefined, correct: number | null, crowd: boolean): number[] {
  if (!isScoreQuestion(question)) return question.options.map((_, index) => index);
  const shown = new Set<number>();
  if (picked != null) shown.add(picked);
  if (correct != null) shown.add(correct);
  if (!crowd) return [...shown];
  const byVotes = (a: number, b: number) => votesFor(votes, b) - votesFor(votes, a) || a - b;
  for (const answer of Object.keys(votes?.totals ?? {}).map(Number).sort(byVotes)) {
    if (shown.size >= 4) break;
    shown.add(answer);
  }
  return [...shown].sort(byVotes);
}

/* ---- The trail ------------------------------------------------------------------------ */

export type CoinState = "open" | "in" | "hit" | "miss" | "void" | "goal";

const coinWords: Record<CoinState, string> = { open: ", not answered", in: ", answered", hit: ", right", miss: ", missed", void: ", not scored", goal: "" };

/** The wait before the next stop: the line to it fills while it lasts. A new key starts it again. */
export type TrailMove = { to: number; ms: number; key: number };

/** A coin per question and a star at the end for the card. Every coin opens its question, before and after. */
export function QuizTrail({ coins, at, reached, move, paused, card, onChoose }: {
  coins: CoinState[];
  /** Null while the name is up. */
  at: number | null;
  /** How many stops the line already joins. */
  reached: number;
  move: TrailMove | null;
  paused: boolean;
  card: { ready: boolean; label: string };
  onChoose: (stop: number) => void;
}) {
  const last = coins.length;
  const stops = Array.from({ length: last + 1 }, (_, index) => ({ x: (index * 1000) / last, y: waveY(index) }));
  const line = (d: string) => <path d={d} />;
  return (
    <nav className={`${arena.trail} ${styles.trail}`} aria-label="Questions">
      <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
        {line(wavePath(stops))}{line(wavePath(stops))}{line(wavePath(stops.slice(0, reached)))}
      </svg>
      {move && at != null ? (
        <svg key={`${at}:${move.key}`} className={`${arena.wait} ${styles.wait}`} data-back={move.to < at || undefined} data-paused={paused || undefined} viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"
          style={{ "--from": `${stops[at].x / 10}%`, "--to": `${stops[move.to].x / 10}%`, "--ms": `${move.ms}ms` } as CSSProperties}>
          {line(wavePath(stops))}
        </svg>
      ) : null}
      {stops.map((stop, index) => {
        const goal = index === last;
        const state: CoinState = goal ? (card.ready ? "goal" : "open") : coins[index];
        return (
          <button
            key={index}
            type="button"
            className={arena.coin}
            style={{ left: `${stop.x / 10}%`, top: `${stop.y}%` }}
            data-state={state}
            aria-current={at === index ? "step" : undefined}
            aria-label={goal ? (card.ready ? card.label : `${card.label}, answer every question first`) : `Question ${index + 1}${coinWords[state]}`}
            disabled={goal && !card.ready}
            onClick={() => onChoose(index)}
          >
            <span>{goal ? <StarIcon size={20} aria-hidden="true" /> : state === "hit" ? <CheckIcon size={20} aria-hidden="true" /> : state === "miss" ? <CloseIcon size={20} aria-hidden="true" /> : index + 1}</span>
          </button>
        );
      })}
    </nav>
  );
}
