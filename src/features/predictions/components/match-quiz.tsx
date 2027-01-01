"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";

import type { SportMatch } from "@/domain/matches";
import {
  applyMultiplier,
  isContestQuiz,
  isQuizSettleable,
  isScoreQuestion,
  predictionCardVerdicts,
  predictionMultiplierById,
  scorelineContestPrizes,
  settledAnswerFor,
  type PredictionQuiz,
  type PredictionVerdict,
} from "@/domain/predictions";
import { useEconomy } from "@/features/economy";
import arena from "@/features/games/quiz/components/knowledge-arena.module.css";
import { BigScreen, Confetti } from "@/features/games/quiz/components/stage";
import { holdMs } from "@/features/games/quiz/state/run";
import { useStageTimer } from "@/features/games/quiz/state/use-stage-timer";
import { buzz } from "@/features/games/shared/stage/effects";
import { Cta } from "@/features/games/shared/stage/stage";
import { shortAnswer } from "@/features/matches/match-page/labels";
import { yourQuiz } from "@/features/matches/match-page/your-match";
import { quizMarkerFor, quizzesForMatch, votesForQuestion } from "@/mocks/matches";
import { holdFullScreenMoment, usePrefersReducedMotion } from "@/shared/hooks";
import { formatInt } from "@/shared/utils/format";

import { chargeContestEntry, predictionFor, settlePrediction, settlementFor, usePredictions, type PredictionsSnapshot, type SettlementOutcome } from "../state/prediction-store";
import { useQuizSession } from "../state/use-quiz-session";
import { QuizCard, type CardPhase, type NextQuiz } from "./quiz-card";
import { AnswerKeys, MatchLine, Question, QuizRoom, QuizTrail, ScoreKeys, Stake, rowsFor, sideName, teamForOption, tight, type CoinState, type TrailMove } from "./quiz-stage";
import styles from "./match-quiz.module.css";

/** How long the name is up before the first question. */
const openingMs = 1700;
/** How long an answer stays before the next question: time to see how everyone else went, and to change it. */
const answerHoldMs = 1900;
/** After a button that says "Next" the trail only has to be seen moving. */
const buttonHoldMs = 400;
/** In the reveal, how long your answer stands alone before its result. */
const suspenseMs = 900;
const enteredMs = 1800;
/** A tap this soon after the last one is the end of it. */
const settleMs = 350;
/** This share right turns the lights gold, as it does in the Daily Quiz. */
const goodShare = 0.7;

const numbers = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven"];

/**
 * One screen for the whole life of a match quiz, played like the Daily Quiz: the
 * name, a question at a time on the big screen, and the card at the end of the
 * trail. Nobody knows who is right until the match is over, so a tap shows how
 * everyone else went, and right or wrong comes with the reveal on the same keys.
 */
export function MatchQuiz({ match, quiz }: { match: SportMatch; quiz: PredictionQuiz }) {
  const { questions } = quiz;
  const cardStop = questions.length;
  const predictions = usePredictions();
  const { coins } = useEconomy();
  const reduced = usePrefersReducedMotion();
  const prediction = predictionFor(predictions, match.id, quiz.id);
  const votes = useMemo(
    () => Object.fromEntries(questions.map((question) => [question.id, votesForQuestion(match.id, quiz.id, question)])),
    [match.id, quiz.id, questions],
  );
  const marker = useMemo(() => quizMarkerFor(match), [match]);
  const session = useQuizSession(match, quiz, prediction, votes);
  const contest = isContestQuiz(quiz);

  const phase: CardPhase | "closed" = !prediction
    ? match.status === "finished" ? "crowd" : session.beforeDeadline ? "play" : "closed"
    : prediction.status === "settled" ? "settled" : session.editable ? "in" : "locked";

  const [chosen, setChosen] = useState<number | null>(null);
  /** On the way to another stop. A new answer starts the wait again. */
  const [leaving, setLeaving] = useState<TrailMove | null>(null);
  const [short, setShort] = useState(false);
  const [entered, setEntered] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const [hidden, setHidden] = useState(false);
  const tappedAt = useRef(0);

  /* ---- The opening: the name on the screen, once, for a quiz not yet begun ---- */

  const fresh = phase === "play" && Object.keys(session.answers).length === 0;
  const [opened, setOpened] = useState<boolean | null>(null);
  if (opened === null && predictions.hydrated) setOpened(!fresh);
  const opening = opened === null ? fresh : !opened;

  /* ---- The reveal: the trail plays itself, one marked question at a time ---- */

  const canSettle = match.status === "finished" && isQuizSettleable(quiz) && prediction?.status === "locked";
  const marked = questions.map((_, index) => index).filter((index) => !questions[index].forcedVoid);
  const [reveal, setReveal] = useState<{ card: number; turned: boolean } | null>(null);
  // Started while rendering: the first frame already belongs to the reveal, so the score never flashes by.
  if (canSettle && !reveal && !reduced && marked.length > 0) setReveal({ card: 0, turned: false });

  const settled = useRef(false);
  useEffect(() => {
    if (!canSettle || settled.current) return;
    settled.current = true;
    settlePrediction(match, quiz);
  }, [canSettle, match, quiz]);

  const verdicts = prediction ? predictionCardVerdicts(quiz, prediction) : [];
  const endReveal = (stop: number) => {
    setReveal(null);
    setChosen(stop);
    setCelebrate(true);
  };
  const stepReveal = () => {
    if (!reveal) return;
    if (!reveal.turned) {
      tappedAt.current = performance.now();
      buzz(verdicts[marked[reveal.card]] === "correct" ? "hit" : "miss");
      setReveal({ ...reveal, turned: true });
    } else if (reveal.card + 1 < marked.length) setReveal({ card: reveal.card + 1, turned: false });
    else endReveal(cardStop);
  };

  /* ---- Answering ------------------------------------------------------------ */

  const at = reveal ? marked[reveal.card] : chosen ?? (phase === "play" ? session.nextOpen(-1) ?? cardStop : cardStop);
  const question = questions[at];

  const enter = () => {
    const entry = chargeContestEntry(match, quiz);
    setShort(!entry.ok);
    if (entry.ok && session.enter()) setEntered(true);
  };
  /** On to the next open question, or to the card. A free quiz has nothing left to ask, so it enters itself. */
  const goOn = () => {
    setLeaving(null);
    const open = session.nextOpen(at);
    if (open == null && phase === "play" && !contest) enter();
    setChosen(open ?? cardStop);
  };
  const goTo = (stop: number) => {
    // Tapping where the trail is already heading only gets there sooner.
    if (leaving && stop === leaving.to) return goOn();
    setOpened(true);
    setLeaving(null);
    if (reveal) endReveal(stop);
    else setChosen(stop);
  };
  const record = (answer: number) => {
    session.answer(question.id, answer);
    setLeaving(null);
    setChosen(at);
  };
  /** Where the trail goes from here, counting this question as answered. */
  const upcoming = session.nextOpen(at);
  const following = upcoming == null || upcoming === at ? cardStop : upcoming;
  const pick = (answer: number, ms = answerHoldMs) => {
    const now = performance.now();
    if (leaving && session.answers[question.id] === answer) {
      // The same answer again means it: on at once, unless it is the end of the same tap.
      if (now - tappedAt.current > settleMs) goOn();
      return;
    }
    tappedAt.current = now;
    buzz("hit");
    record(answer);
    setLeaving({ to: following, ms, key: now });
  };

  /* ---- One clock for everything that goes on by itself ----------------------- */

  const verdict = reveal ? verdicts[at] : undefined;
  const beat = opening ? { stage: "opening", ms: openingMs }
    : leaving ? { stage: `go:${leaving.key}`, ms: leaving.ms }
      : reveal ? { stage: `reveal:${reveal.card}:${reveal.turned}`, ms: !reveal.turned ? suspenseMs : verdict === "correct" ? holdMs.right : holdMs.wrong }
        : null;
  const step = () => {
    if (opening) setOpened(true);
    else if (leaving) goOn();
    else stepReveal();
  };
  useStageTimer(beat?.stage ?? "", beat?.ms ?? null, hidden, step);
  /** A tap anywhere goes on sooner. */
  const hurry = () => {
    if (performance.now() - tappedAt.current > settleMs) step();
  };
  useEffect(() => {
    const sync = () => setHidden(document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  /*
   * Entering ticks the daily streak, which has a celebration of its own. It
   * waits for this one, and for the reveal, to finish.
   */
  const busy = entered || reveal != null;
  useEffect(() => (busy ? holdFullScreenMoment() : undefined), [busy]);
  useEffect(() => {
    if (!entered) return;
    const timer = window.setTimeout(() => setEntered(false), enteredMs);
    return () => window.clearTimeout(timer);
  }, [entered]);

  // What is new on the screen is announced, but the first thing on it leaves focus where it was.
  const heading = useRef<HTMLHeadingElement>(null);
  const place = `${opening}:${at}:${phase}`;
  const lastPlace = useRef(place);
  useLayoutEffect(() => {
    if (lastPlace.current === place) return;
    lastPlace.current = place;
    heading.current?.focus({ preventScroll: true });
  }, [place]);

  /* ---- What is on ------------------------------------------------------------- */

  const room = { match, rows: Math.max(3, ...questions.map(rowsFor)) };
  const tone = contest ? "var(--ds-color-accent-gold)" : "var(--ds-color-accent-violet)";

  if (phase === "closed") {
    return (
      <QuizRoom {...room} phase="result" opening={false} tone={tone}>
        <div className={`${arena.game} ${styles.game}`}>
          <MatchLine match={match} hideScore={false} />
          <BigScreen>
            <h2 className={styles.lights}>Closed</h2>
            <p className={arena.line}>It has already started</p>
          </BigScreen>
          <div className={arena.after}><Cta title="Go to the match" href={`/matches/${match.id}`} /></div>
        </div>
      </QuizRoom>
    );
  }

  const outcome = prediction && (phase === "settled" || reveal) ? settlementFor(match, quiz, prediction) : null;
  const perfect = outcome != null && outcome.scorable > 0 && outcome.correctCount === outcome.scorable;
  const won = outcome != null && outcome.scorable > 0 && (perfect || outcome.prizeOz > 0 || outcome.correctCount / outcome.scorable >= goodShare);
  const shownYet = (index: number) => !reveal || marked.indexOf(index) < reveal.card || (index === at && reveal.turned);
  const coinStates = questions.map((entry, index): CoinState => {
    if (entry.forcedVoid && (phase === "crowd" || phase === "settled")) return "void";
    if (phase === "settled" && shownYet(index)) return verdicts[index] === "correct" ? "hit" : "miss";
    return phase === "crowd" || phase === "settled" || phase === "locked" || session.answers[entry.id] != null ? "in" : "open";
  });
  /** The line joins the stops already behind the player; the reveal walks it again from the start. */
  const travelled = opening ? 0 : 1 + (reveal ? at : phase === "play" ? session.nextOpen(-1) ?? cardStop : cardStop);
  const cardReady = phase !== "play" || session.allAnswered;

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.repeat || reveal || opening) return;
    const way = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    const last = cardReady ? cardStop : cardStop - 1;
    if (way && at + way >= 0 && at + way <= last) {
      event.preventDefault();
      goTo(at + way);
    } else if (/^[1-9]$/.test(event.key) && question && session.editable && Number(event.key) <= question.options.length) {
      event.preventDefault();
      pick(Number(event.key) - 1);
    }
  };

  const picked = question && phase !== "crowd" ? session.answers[question.id] : undefined;
  const told = question != null && settledAnswerFor(question) != null && (phase === "settled" ? shownYet(at) : phase === "crowd");
  const board = question ? (
    <>
      <BigScreen verdict={reveal?.turned ? (verdict === "correct" ? "hit" : "miss") : undefined}>
        {phase === "crowd" ? null : <AnswerStake quiz={quiz} index={at} session={session} told={told} verdict={verdicts[at]} outcome={outcome} entered={phase !== "play"} />}
        <Question text={question.text} headingRef={heading} />
      </BigScreen>
      {session.editable && isScoreQuestion(question) ? (
        <div className={`${arena.after} ${styles.call}`}>
          <ScoreKeys match={match} score={session.scoreFor(question.id)} onChange={record} />
          {/* Nil-nil is a real call, so the button takes the score as it stands. */}
          <Cta title={following === cardStop ? "Done" : "Next"} onPress={() => pick(session.answers[question.id] ?? 0, buttonHoldMs)} />
        </div>
      ) : (
        <AnswerKeys
          match={match}
          question={question}
          picked={picked}
          votes={votes[question.id]}
          // The reveal has one thing to say, so how everyone went is left out of it.
          crowd={!reveal && (picked != null || phase !== "play")}
          told={told}
          waiting={leaving != null}
          onPick={session.editable ? pick : undefined}
        />
      )}
    </>
  ) : null;

  return (
    <QuizRoom {...room} phase={question ? "play" : "result"} opening={opening} tone={won && !reveal ? "var(--ds-color-accent-gold)" : tone}>
      <div className={`${arena.game} ${styles.game}`} onKeyDown={onKeyDown}>
        <MatchLine
          match={match}
          hideScore={reveal != null}
          back={!question || reveal || phase === "play" ? undefined : { label: phase === "settled" ? "Back to your result" : "Back to your card", run: () => goTo(cardStop) }}
        />
        {opening ? (
          <>
            <BigScreen>
              <h2 ref={heading} tabIndex={-1} className={`${arena.logo} ${styles.name}`}>
                {quiz.title.replace(/ Quiz$/, "").split(" ").map((word) => <span key={word}>{word} </span>)}
              </h2>
              <p className={arena.line}>
                {numbers[questions.length] ?? questions.length} questions, {contest ? `win up to ${formatInt(scorelineContestPrizes[0])} Oz` : "free to enter"}
              </p>
            </BigScreen>
            <div className={arena.after} />
          </>
        ) : board ?? (
          <QuizCard
            phase={phase}
            match={match}
            quiz={quiz}
            session={session}
            answers={cardAnswers()}
            verdicts={verdicts}
            outcome={outcome}
            next={phase === "play" ? null : nextQuiz(match, quiz, predictions)}
            short={short ? coins : null}
            headingRef={heading}
            onOpen={goTo}
            onEnter={enter}
          />
        )}
        {beat && (!reveal || reveal.turned) ? (
          <button
            key={beat.stage}
            type="button"
            className={reveal ? arena.skip : `${arena.skip} ${styles.hurry}`}
            autoFocus={reveal != null}
            // Only the reveal needs it read out and under the keyboard. Elsewhere the coins and keys do the same.
            tabIndex={reveal ? undefined : -1}
            aria-hidden={reveal ? undefined : true}
            aria-label={reveal && outcome ? revealWords(outcome, at, verdict) : undefined}
            onClick={hurry}
          />
        ) : null}
        {reveal ? <button type="button" className={`${arena.quiet} ${styles.skip}`} onClick={() => endReveal(cardStop)}>Skip</button> : null}
        <QuizTrail
          coins={coinStates}
          at={opening ? null : at}
          reached={leaving && phase === "play" && leaving.to > at ? Math.min(travelled, leaving.to) : travelled}
          move={reveal?.turned && beat ? { to: marked[reveal.card + 1] ?? cardStop, ms: beat.ms, key: reveal.card } : leaving}
          paused={hidden}
          card={{ ready: cardReady, label: phase === "settled" ? "Your result" : "Your card" }}
          onChoose={goTo}
        />
        {entered || (celebrate && won && at === cardStop) ? <Confetti /> : null}
      </div>
    </QuizRoom>
  );

  /** The answers as the match page's cover shows them. Before entering they stand as they are; a missed quiz shows the real ones. */
  function cardAnswers() {
    const { answers } = yourQuiz(match, quiz, prediction, marker);
    return answers.map((entry, index) => {
      const asked = questions[index];
      const answer = phase === "crowd" ? settledAnswerFor(asked) : session.answers[asked.id];
      if (answer == null) return entry;
      const label = shortAnswer(asked, answer);
      const team = teamForOption(match, label);
      // As short as on the keys, so every medal keeps to one line.
      return { ...entry, answer: team ? sideName(match, team) : isScoreQuestion(asked) ? label : tight(label), mark: phase === "play" ? "in" as const : entry.mark };
    });
  }
}

/** What the answer is worth with its boost, then what it paid. */
function AnswerStake({ quiz, index, session, told, verdict, outcome, entered }: { quiz: PredictionQuiz; index: number; session: ReturnType<typeof useQuizSession>; told: boolean; verdict: PredictionVerdict | undefined; outcome: SettlementOutcome | null; entered: boolean }) {
  const question = quiz.questions[index];
  // Boosts place themselves as the answers come in, so they only show once the card is in.
  const boost = entered ? session.boosts[question.id] : undefined;
  const factor = boost ? `${predictionMultiplierById(boost)?.label} ` : "";
  if (question.forcedVoid) return <Stake pace="stopped">Not scored</Stake>;
  if (!told) return <Stake>{factor}{applyMultiplier(question.reward, boost)} XP</Stake>;
  if (verdict === "correct") return <Stake pace="paid">{factor}+{outcome?.results[index].earnedXp} XP</Stake>;
  return <Stake pace="missed">{verdict === "unanswered" ? "No answer" : "Missed"}</Stake>;
}

function revealWords(outcome: SettlementOutcome, index: number, verdict: PredictionVerdict | undefined): string {
  const { correctLabel, earnedXp } = outcome.results[index];
  return `${verdict === "correct" ? `Right, ${earnedXp} XP.` : `${verdict === "unanswered" ? "No answer" : "Missed"}, it was ${correctLabel}.`} Go on`;
}

/** The other quiz on this fixture still waiting on the player, if there is one. */
function nextQuiz(match: SportMatch, quiz: PredictionQuiz, predictions: PredictionsSnapshot): NextQuiz | null {
  for (const other of quizzesForMatch(match)) {
    if (other.id === quiz.id) continue;
    const status = predictionFor(predictions, match.id, other.id)?.status;
    const verb = match.status === "scheduled" && status == null
      ? "Play next"
      : match.status === "finished" && status === "locked" && isQuizSettleable(other) ? "Reveal next" : null;
    if (verb) return { verb, title: other.title.replace(/ Quiz$/, ""), href: `/matches/${match.id}/predict/${other.id}` };
  }
  return null;
}
