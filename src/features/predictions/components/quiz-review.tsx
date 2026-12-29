"use client";

import Link from "next/link";
import { useState, type CSSProperties, type Ref } from "react";

import { BoltIcon, BrandIcon, ChevronRightIcon, GroupsIcon, ShareIcon, TrophyIcon } from "@statoz/design-system/web";
import type { SportMatch } from "@/domain/matches";
import {
  answerLabel,
  applyMultiplier,
  isContestQuiz,
  isScoreQuestion,
  predictionMultipliers,
  settledAnswerFor,
  voteShare,
  type PredictionMultiplierId,
  type PredictionQuiz,
  type PredictionVerdict,
  type PredictionVoteBreakdown,
  type QuizQuestion,
} from "@/domain/predictions";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { shareResult, sportEmojiFor } from "@/features/games/daily/share";
import { useCountUp } from "@/shared/hooks/use-count-up";
import { formatInt } from "@/shared/utils/format";

import type { SettlementOutcome } from "../state/prediction-store";
import type { QuizSession } from "../state/use-quiz-session";
import { ScoreDial } from "./prediction-overlays";
import { BoostBadge, Cta, Panel, XpTag, boostAccents, teamForOption } from "./quiz-flow";
import styles from "./predictions.module.css";

/**
 * The card: every answer on one plate, at the end of the trail. It is what the
 * player enters, what waits while the match is on, and what the score lands on.
 */

/** play: not entered. in: entered, still editable. crowd: over, never entered. */
export type CardPhase = "play" | "in" | "locked" | "settled" | "crowd";

export function ReviewNotice({ text }: { text: string }) {
  return <p role="status" className={styles.reviewNotice}>{text}</p>;
}

export function CardPanel({
  phase,
  match,
  quiz,
  session,
  votes,
  verdicts,
  outcome,
  next,
  short,
  headingRef,
  onOpen,
  onEnter,
}: {
  phase: CardPhase;
  match: SportMatch;
  quiz: PredictionQuiz;
  session: QuizSession;
  votes: Record<string, PredictionVoteBreakdown | undefined>;
  verdicts: PredictionVerdict[];
  outcome: SettlementOutcome | null;
  /** The other quiz on this match, when there is something to do in it. */
  next: { verb: string; title: string; href: string } | null;
  /** Set when the player could not pay to enter: how much Oz they have. */
  short: number | null;
  headingRef: Ref<HTMLHeadingElement>;
  onOpen: (index: number) => void;
  onEnter: () => void;
}) {
  const [placing, setPlacing] = useState<PredictionMultiplierId | null>(null);
  const contest = isContestQuiz(quiz);
  const copy = cardCopy(phase, match, outcome);
  return (
    <Panel
      display
      headingRef={headingRef}
      eyebrow={copy.eyebrow}
      aside={copy.xp ? <span className={styles.worth}>Up to <XpTag xp={session.potentialXp} /></span> : null}
      title={copy.title}
      note={copy.note}
      footer={
        <>
          {session.editable ? (
            <BoostTray questions={quiz.questions} boosts={session.boosts} placing={placing} onPlace={setPlacing} />
          ) : null}
          {short != null ? (
            <p className={styles.footError} role="alert">Entry is {quiz.entryFee} Oz and you have {short}. <Link href="/shop">Get Oz</Link></p>
          ) : null}
          {phase === "play" ? (
            <Cta title="Enter" note={contest ? `${quiz.entryFee} Oz` : "Free"} onPress={onEnter} />
          ) : next ? (
            <Cta title={next.verb} note={next.title} href={next.href} />
          ) : null}
          {phase === "settled" && outcome && outcome.scorable > 0 ? (
            <ShareResultButton match={match} outcome={outcome} verdicts={verdicts} />
          ) : phase !== "play" && match.status === "scheduled" ? (
            <Link className={styles.quiet} href={`/matches/${match.id}#picks`}>Picks for this match</Link>
          ) : null}
        </>
      }
    >
      {outcome && outcome.scorable > 0 ? <ResultBlock outcome={outcome} contest={contest} /> : null}
      <ol className={styles.rows} data-placing={placing ?? undefined}>
        {quiz.questions.map((question, index) => (
          <CardRow
            key={question.id}
            phase={phase}
            match={match}
            question={question}
            session={session}
            votes={votes[question.id]}
            verdict={verdicts[index]}
            placing={placing}
            onPress={() => {
              if (placing) {
                session.placeBoost(placing, question.id);
                setPlacing(null);
              } else onOpen(index);
            }}
          />
        ))}
      </ol>
    </Panel>
  );
}

function cardCopy(phase: CardPhase, match: SportMatch, outcome: SettlementOutcome | null): { eyebrow: string; title: string; note?: string; /** Still to be won. */ xp?: boolean } {
  if (phase === "play") return { eyebrow: "Your card", title: "Ready to enter", xp: true };
  if (phase === "in") return { eyebrow: "Your card", title: "You’re in", note: "Change anything until kickoff.", xp: true };
  if (phase === "crowd") return { eyebrow: "You didn’t play", title: "The answers" };
  if (phase === "settled" && outcome) {
    if (outcome.scorable === 0) return { eyebrow: "Full time", title: "Nothing to score", note: "None of these questions could be scored." };
    return {
      eyebrow: "Your result",
      title: outcome.correctCount === outcome.scorable ? "Perfect card" : outcome.prizeOz > 0 ? "In the prizes" : outcome.correctCount > 0 ? "Good calls" : "Not this time",
    };
  }
  return { eyebrow: "Your card", title: match.status === "scheduled" ? "Locked in" : match.status === "live" ? "In play" : "Result on the way", xp: true };
}

/* ---- One answer ------------------------------------------------------------- */

function CardRow({
  phase,
  match,
  question,
  session,
  votes,
  verdict,
  placing,
  onPress,
}: {
  phase: CardPhase;
  match: SportMatch;
  question: QuizQuestion;
  session: QuizSession;
  votes: PredictionVoteBreakdown | undefined;
  verdict: PredictionVerdict | undefined;
  placing: PredictionMultiplierId | null;
  onPress: () => void;
}) {
  const correct = settledAnswerFor(question);
  const mine = phase === "crowd" ? undefined : session.answers[question.id];
  const shown = phase === "crowd" ? correct ?? undefined : mine;
  const label = shown == null ? (phase === "crowd" ? "Not scored" : "No answer") : answerLabel(question, shown);
  const team = shown == null || isScoreQuestion(question) ? undefined : teamForOption(match, label);
  const boost = phase === "crowd" ? undefined : session.boosts[question.id];
  const marked = phase === "settled" ? verdict : undefined;
  const xp = applyMultiplier(question.reward, placing ?? boost);
  // Before kickoff the crowd waits until the card is in, so nobody copies it.
  const share = phase === "play" || phase === "settled" || shown == null ? null : Math.round(voteShare(votes, shown) * 100);
  return (
    <li>
      <button type="button" className={styles.row} data-verdict={marked} onClick={onPress}>
        <span className={styles.rowCopy}>
          <span className={styles.rowQuestion}>{question.text}</span>
          <span className={styles.rowAnswer}>
            {team ? <span aria-hidden="true"><TeamBadge team={team} size={24} /></span> : null}
            <b>{label}</b>
            {marked === "wrong" || marked === "unanswered" ? <em>{answerLabel(question, correct)}</em> : null}
            {share == null ? null : <small>{share}% {phase === "crowd" ? "got it" : "agree"}</small>}
          </span>
        </span>
        <span className={styles.rowEnd}>
          {boost && !placing ? <BoostBadge multiplier={boost} /> : null}
          {marked === "void" ? <span>Not scored</span>
            : marked ? <b>+{marked === "correct" ? xp : 0}</b>
              : phase === "crowd" ? null
                : <b data-preview={placing ?? undefined} style={placing ? { "--boost": boostAccents[placing] } as CSSProperties : undefined}>{xp} XP</b>}
          {placing ? null : <ChevronRightIcon size={18} aria-hidden="true" />}
          {placing ? <span className="sr-only">. Put the {boostName(placing)} boost here</span> : null}
        </span>
      </button>
    </li>
  );
}

const boostName = (id: PredictionMultiplierId) => predictionMultipliers.find((entry) => entry.id === id)?.label ?? id;

/* ---- Boosts ------------------------------------------------------------------ */

/** The boosts place themselves. Tapping one picks it up; tapping an answer puts it down. */
function BoostTray({
  questions,
  boosts,
  placing,
  onPlace,
}: {
  questions: QuizQuestion[];
  boosts: Record<string, PredictionMultiplierId>;
  placing: PredictionMultiplierId | null;
  onPlace: (id: PredictionMultiplierId | null) => void;
}) {
  return (
    <div className={styles.boosts} role="group" aria-label="Boosts">
      <p role="status">{placing ? `Tap an answer for ${boostName(placing)}` : "Boosts"}</p>
      {predictionMultipliers.map(({ id, label }) => {
        const on = questions.findIndex((question) => boosts[question.id] === id);
        return (
          <button
            key={id}
            type="button"
            className={styles.boost}
            style={{ "--boost": boostAccents[id] } as CSSProperties}
            aria-pressed={placing === id}
            aria-label={`Move the ${label} boost${on < 0 ? "" : `, now on question ${on + 1}`}`}
            onClick={() => onPlace(placing === id ? null : id)}
          >
            <BoltIcon size={15} aria-hidden="true" />{label}
          </button>
        );
      })}
    </div>
  );
}

/* ---- The score --------------------------------------------------------------- */

function ResultBlock({ outcome, contest }: { outcome: SettlementOutcome; contest: boolean }) {
  const xp = useCountUp(outcome.xp, 900);
  const beaten = Math.round((outcome.beatenShare ?? 0) * 100);
  return (
    <div className={styles.result}>
      <ScoreDial correct={outcome.correctCount} of={outcome.scorable} />
      <dl>
        <div data-gold={outcome.xp > 0 || undefined}><dt><BoltIcon size={16} aria-hidden="true" />XP</dt><dd>+{xp}</dd></div>
        {contest ? (
          <>
            <div><dt><TrophyIcon size={16} aria-hidden="true" />Rank</dt><dd>{outcome.rank}<small> of {outcome.fieldSize}</small></dd></div>
            <div data-gold={outcome.prizeOz > 0 || undefined}><dt><BrandIcon name="ozCoins" size={16} alt="" />Prize</dt><dd>{outcome.prizeOz > 0 ? `+${formatInt(outcome.prizeOz)}` : "–"}</dd></div>
          </>
        ) : beaten > 0 ? (
          <div><dt><GroupsIcon size={16} aria-hidden="true" />Players beaten</dt><dd>{beaten}%</dd></div>
        ) : null}
      </dl>
    </div>
  );
}

function ShareResultButton({
  match,
  outcome,
  verdicts,
}: {
  match: SportMatch;
  outcome: SettlementOutcome;
  verdicts: PredictionVerdict[];
}) {
  const [note, setNote] = useState("Share");
  const squares = verdicts.map((verdict) => (verdict === "correct" ? "🟩" : verdict === "void" ? "⬜" : "🟥")).join("");
  const fixture = match.sport === "motorsport" ? match.home.name : `${match.home.shortName} v ${match.away.shortName}`;
  return (
    <button
      type="button"
      className={styles.plateButton}
      onClick={async () => {
        const result = await shareResult(`StatOz Predictions ${sportEmojiFor(match.sport)} ${fixture} ${outcome.correctCount}/${outcome.scorable}\n${squares}`);
        setNote(result === "copied" ? "Copied" : result === "shared" ? "Shared" : "Share");
      }}
    >
      <ShareIcon size={18} aria-hidden="true" />
      <span aria-live="polite">{note}</span>
    </button>
  );
}
