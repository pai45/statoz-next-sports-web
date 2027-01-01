"use client";

import Link from "next/link";
import { useState, type CSSProperties, type ReactNode, type Ref } from "react";

import { BoltIcon } from "@statoz/design-system/web";
import type { SportMatch } from "@/domain/matches";
import { applyMultiplier, isContestQuiz, predictionMultipliers, scorelineContestPrizes, type PredictionMultiplierId, type PredictionQuiz, type PredictionVerdict } from "@/domain/predictions";
import { shareResult, sportEmojiFor, type ShareOutcome } from "@/features/games/daily/share";
import arena from "@/features/games/quiz/components/knowledge-arena.module.css";
import { BigScreen } from "@/features/games/quiz/components/stage";
import { Cta, Earned, Quiet, Score } from "@/features/games/shared/stage/stage";
import { AskGlyph } from "@/features/matches/match-page/glyphs";
import { ordinal } from "@/features/matches/match-page/labels";
import type { YourAnswer } from "@/features/matches/match-page/your-match";
import { formatInt } from "@/shared/utils/format";

import type { SettlementOutcome } from "../state/prediction-store";
import type { QuizSession } from "../state/use-quiz-session";
import { Stake } from "./quiz-stage";
import styles from "./match-quiz.module.css";

/**
 * The end of the trail: what the player enters, what waits while the match is
 * on, and what the score lands on. Every coin still opens its question.
 */

/** play: not entered. in: entered, still editable. crowd: over, never entered. */
export type CardPhase = "play" | "in" | "locked" | "settled" | "crowd";

/** The other quiz on this match, when there is something to do in it. */
export type NextQuiz = { verb: string; title: string; href: string };

export function QuizCard({ phase, match, quiz, session, answers, verdicts, outcome, next, short, headingRef, onOpen, onEnter }: {
  phase: CardPhase;
  match: SportMatch;
  quiz: PredictionQuiz;
  session: QuizSession;
  answers: YourAnswer[];
  verdicts: PredictionVerdict[];
  outcome: SettlementOutcome | null;
  next: NextQuiz | null;
  /** Set when the player could not pay to enter: how much Oz they have. */
  short: number | null;
  headingRef: Ref<HTMLHeadingElement>;
  onOpen: (index: number) => void;
  onEnter: () => void;
}) {
  const [placing, setPlacing] = useState<PredictionMultiplierId | null>(null);
  const contest = isContestQuiz(quiz);
  const onward = next
    ? <Cta title={next.verb} note={next.title} href={next.href} />
    : <Cta title="Back to the match" href={`/matches/${match.id}#predict`} />;
  const heading = (text: string) => <h2 ref={headingRef} tabIndex={-1} className={styles.lights}>{text}</h2>;

  if (phase === "settled" && outcome) {
    return (
      <>
        <BigScreen>
          {outcome.scorable > 0 ? (
            <>
              <h2 ref={headingRef} tabIndex={-1} className="sr-only">Your result</h2>
              <Score value={outcome.correctCount} of={outcome.scorable} label={`${outcome.correctCount} of ${outcome.scorable} right`} />
              <Earned xp={outcome.xp} />
              <Standing outcome={outcome} contest={contest} />
            </>
          ) : <>{heading("Not scored")}<p className={arena.line}>The match couldn’t settle these questions</p></>}
        </BigScreen>
        <div className={arena.after}>
          {onward}
          <div className={arena.ways}>
            {outcome.scorable > 0 ? <ShareResult match={match} quiz={quiz} outcome={outcome} verdicts={verdicts} /> : null}
            {contest ? <Quiet href={`/matches/${match.id}#tops`}>Leaderboard</Quiet> : null}
          </div>
        </div>
      </>
    );
  }

  const marked = answers.filter(({ mark }) => mark !== "unknown" && mark !== "in" && mark !== "todo" && mark !== "sealed");
  const good = marked.filter(({ mark }) => mark === "right" || mark === "on").length;
  const copy: { title: string; line?: ReactNode } =
    phase === "play" ? { title: "Ready to enter", line: contest ? `Win up to ${formatInt(scorelineContestPrizes[0])} Oz` : undefined }
      : phase === "in" ? { title: "You’re in", line: "Change anything until it locks" }
        : phase === "crowd" ? { title: "The answers", line: "You didn’t play this one" }
          : match.status === "scheduled" ? { title: "Locked in" }
            : match.status === "live" ? { title: "In play", line: marked.length ? `${good} of ${marked.length} right so far` : undefined }
              : { title: "Result on the way" };
  const boosting = session.editable && phase !== "crowd";
  return (
    <>
      <BigScreen>
        {phase === "crowd" ? null : <Stake>Up to {session.potentialXp} XP</Stake>}
        {heading(copy.title)}
        <ul className={styles.medals} data-placing={placing ?? undefined}>
          {answers.map((entry, index) => {
            const question = quiz.questions[index];
            const boost = phase === "crowd" ? undefined : session.boosts[question.id];
            return (
              <li key={entry.id} style={{ "--i": index } as CSSProperties}>
                <button
                  type="button"
                  aria-label={`${entry.label}: ${entry.answer ?? "not scored"}${boost ? `, ${boostName(boost)} boost` : ""}. ${placing ? `Put the ${boostName(placing)} boost here` : session.editable ? "Change" : "Look back"}`}
                  onClick={() => {
                    if (!placing) return onOpen(index);
                    session.placeBoost(placing, question.id);
                    setPlacing(null);
                  }}
                >
                  <span className={styles.medal} data-mark={entry.mark}><AskGlyph name={entry.glyph} /></span>
                  <b>{placing ? `${applyMultiplier(question.reward, placing)} XP` : entry.answer ?? "–"}</b>
                  {boost ? <em key={boost} data-boost={boost}>{boostName(boost)}</em> : null}
                </button>
              </li>
            );
          })}
        </ul>
        {copy.line || placing ? <p className={arena.line} role="status">{placing ? `Tap the answer to put ${boostName(placing)} on` : copy.line}</p> : null}
      </BigScreen>
      <div className={arena.after}>
        {boosting ? (
          <div className={styles.boosts} role="group" aria-label="Boosts">
            {predictionMultipliers.map(({ id, label }) => {
              const on = quiz.questions.findIndex((question) => session.boosts[question.id] === id);
              return (
                <button key={id} type="button" className={arena.key} data-boost={id} aria-pressed={placing === id} aria-label={`Move the ${label} boost${on < 0 ? "" : `, now on question ${on + 1}`}`} onClick={() => setPlacing(placing === id ? null : id)}>
                  <span><BoltIcon size={17} aria-hidden="true" />{label} boost</span>
                </button>
              );
            })}
          </div>
        ) : null}
        {phase === "play" ? <Cta title="Enter" price={contest ? quiz.entryFee : undefined} onPress={onEnter} /> : onward}
        {short != null ? (
          <p className={styles.short} role="alert">You have {formatInt(short)} Oz. <Link href="/shop?tab=coins">Get Oz</Link></p>
        ) : phase !== "play" && next && match.status === "scheduled" ? (
          <div className={arena.ways}><Quiet href={`/matches/${match.id}#picks`}>Picks for this match</Quiet></div>
        ) : null}
      </div>
    </>
  );
}

const boostName = (id: PredictionMultiplierId) => predictionMultipliers.find((entry) => entry.id === id)?.label ?? id;

/** The place in a contest, with what it paid. In a free quiz, how many others it beat. */
function Standing({ outcome, contest }: { outcome: SettlementOutcome; contest: boolean }) {
  if (contest) {
    return (
      <p className={arena.line}>
        {ordinal(outcome.rank)} of {outcome.fieldSize}
        {outcome.prizeOz > 0 ? <span className={styles.prize}>+{formatInt(outcome.prizeOz)} Oz</span> : null}
      </p>
    );
  }
  const beaten = Math.round((outcome.beatenShare ?? 0) * 100);
  return beaten > 0 ? <p className={arena.line}>Better than {beaten}% of players</p> : null;
}

function ShareResult({ match, quiz, outcome, verdicts }: { match: SportMatch; quiz: PredictionQuiz; outcome: SettlementOutcome; verdicts: PredictionVerdict[] }) {
  const [shared, setShared] = useState<ShareOutcome | null>(null);
  const squares = verdicts.map((verdict) => (verdict === "correct" ? "🟩" : verdict === "void" ? "⬜" : "🟥")).join("");
  const fixture = match.sport === "motorsport" ? match.home.name : `${match.home.shortName} v ${match.away.shortName}`;
  const text = `StatOz ${quiz.title} ${sportEmojiFor(match.sport)} ${fixture} ${outcome.correctCount}/${outcome.scorable}\n${squares}`;
  return <Quiet onPress={async () => setShared(await shareResult(text))}>{shared === "copied" ? "Copied" : shared === "shared" ? "Shared" : "Share"}</Quiet>;
}
