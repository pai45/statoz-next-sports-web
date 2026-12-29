"use client";

import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";

import { LockIcon } from "@statoz/design-system/web";
import type { SportMatch } from "@/domain/matches";
import {
  applyMultiplier,
  isContestQuiz,
  isQuizSettleable,
  isScoreQuestion,
  predictionCardVerdicts,
  type PredictionQuiz,
} from "@/domain/predictions";
import { useAuthSession, useRequireAuth } from "@/features/auth";
import { useEconomy } from "@/features/economy";
import { matchDemoAnchor, quizzesForMatch, votesForQuestion } from "@/mocks/matches";
import { holdFullScreenMoment, useDemoNow, usePrefersReducedMotion } from "@/shared/hooks";

import {
  chargeContestEntry,
  settlePrediction,
  settlementFor,
  usePredictions,
  predictionFor,
  type PredictionsSnapshot,
} from "../state/prediction-store";
import { useQuizSession } from "../state/use-quiz-session";
import { Confetti, VerdictLine, suspenseMs, verdictHoldMs } from "./prediction-overlays";
import { AnswerBoard, AnswerButtons, Cta, LockLine, Panel, ScorePicker, Trail, XpTag, type CoinState, type TrailMove } from "./quiz-flow";
import { QuizHubCard } from "./quiz-hub-card";
import {useEditorialSingleColumn} from "@/features/matches/editorial-layout";
import editorial from "@/features/matches/components/editorial-discovery.module.css";
import { CardPanel, ReviewNotice, type CardPhase } from "./quiz-review";
import { QuizScene } from "./quiz-scene";
import styles from "./predictions.module.css";

/**
 * The PREDICT tab.
 *
 * The tab owns the quiz-set hub. Opening a quiz pushes the dedicated fullscreen
 * route, matching the app while keeping each quiz directly addressable on web.
 */

export function MatchPredictTab({
  match,
  quizzes,
}: {
  match: SportMatch;
  quizzes: PredictionQuiz[];
}) {
  const router = useRouter();
  const [notice, setNotice] = useState<string | null>(null);

  if (quizzes.length === 0) {
    return (
      <div className={styles.empty}>
        <LockIcon size={28} aria-hidden="true" />
        <h2>Quiz not live yet</h2>
        <p>Prediction questions will appear here when this match opens.</p>
      </div>
    );
  }

  return (
    <QuizHub
      match={match}
      quizzes={quizzes}
      notice={notice}
      onNotice={setNotice}
      onOpen={(quizId) => {
        setNotice(null);
        router.push(`/matches/${match.id}/predict/${quizId}`);
      }}
    />
  );
}

/* ---- The hub --------------------------------------------------------------- */

function QuizHub({
  match,
  quizzes,
  notice,
  onNotice,
  onOpen,
}: {
  match: SportMatch;
  quizzes: PredictionQuiz[];
  notice: string | null;
  onNotice: (message: string | null) => void;
  onOpen: (quizId: string) => void;
}) {
  const singleColumn=useEditorialSingleColumn();
  const predictions = usePredictions();
  const economy = useEconomy();
  const session = useAuthSession();
  const requireAuth = useRequireAuth();
  const now = useDemoNow(matchDemoAnchor);
  const untilLockMs = Math.max(0, Date.parse(match.kickoff) - (now ?? Date.parse(matchDemoAnchor)));

  const open = (quiz: PredictionQuiz) => {
    if (session.status === "guest") {
      requireAuth({
        intent: "predict",
        message: "Log in to answer match missions and save your prediction history.",
      });
      return;
    }
    const entry = predictionFor(predictions, match.id, quiz.id);
    const communityResults = entry == null && match.status === "finished";
    if (entry == null && match.status !== "scheduled" && !communityResults) {
      onNotice("Kickoff has passed. New predictions are closed.");
      return;
    }
    onOpen(quiz.id);
  };

  return (
    <div className={styles.hub}>
      <LockLine match={match} untilLockMs={untilLockMs} hydrated={now != null} />
      {notice ? <ReviewNotice text={notice} /> : null}
      <div data-single={singleColumn||undefined} className={`${styles.hubList} ${match.status === "finished" && match.sport !== "tennis" && quizzes.every(q => {const p=predictionFor(predictions,match.id,q.id);return p!=null && p.status!=="settled";}) ? editorial.pairedReveals : ""} px-5 pt-4 pb-16`}>
        {quizzes.map((quiz, index) => (
          <QuizHubCard
            key={quiz.id}
            match={match}
            quiz={quiz}
            index={index + 1}
            prediction={predictionFor(predictions, match.id, quiz.id)}
            coins={isContestQuiz(quiz) ? economy.coins : undefined}
            now={now ?? undefined}
            onOpen={() => open(quiz)}
            onBlocked={onNotice}
          />
        ))}
      </div>
    </div>
  );
}

/* ---- One quiz -------------------------------------------------------------- */

/** How long an answer stays before the next question: time to change it, shown on the trail. */
const answerHoldMs = 1500;
/** After a button that says "Next" the trail only has to be seen moving. */
const buttonHoldMs = 400;
const enteredMs = 1800;

/**
 * One screen for the whole life of a quiz. The trail holds a coin per question
 * and the card at its end; the plate shows whichever is chosen. Answering,
 * entering, waiting and the reveal all move along that same trail.
 */
export function PredictionQuizScreen({ match, quiz }: { match: SportMatch; quiz: PredictionQuiz }) {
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
  const session = useQuizSession(match, quiz, prediction, votes);

  const phase: CardPhase | "closed" = !prediction
    ? match.status === "finished" ? "crowd" : session.beforeDeadline ? "play" : "closed"
    : prediction.status === "settled" ? "settled" : session.editable ? "in" : "locked";

  const [chosen, setChosen] = useState<number | null>(null);
  /** On the way to another stop. A new answer starts the wait again. */
  const [leaving, setLeaving] = useState<TrailMove | null>(null);
  const [short, setShort] = useState(false);
  const [entered, setEntered] = useState(false);
  const [celebrate, setCelebrate] = useState(false);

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

  const endReveal = (stop: number) => {
    setReveal(null);
    setChosen(stop);
    setCelebrate(true);
  };
  const stepReveal = () => {
    if (!reveal) return;
    if (!reveal.turned) setReveal({ ...reveal, turned: true });
    else if (reveal.card + 1 < marked.length) setReveal({ card: reveal.card + 1, turned: false });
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
    if (open == null && phase === "play" && !isContestQuiz(quiz)) enter();
    setChosen(open ?? cardStop);
  };

  // Timers outlive the render that set them, so they call the latest handlers.
  const latest = useRef({ goOn, stepReveal });
  useLayoutEffect(() => {
    latest.current = { goOn, stepReveal };
  });
  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => latest.current.goOn(), leaving.ms);
    return () => window.clearTimeout(timer);
  }, [leaving]);
  useEffect(() => {
    if (!reveal) return;
    const timer = window.setTimeout(() => latest.current.stepReveal(), reveal.turned ? verdictHoldMs : suspenseMs);
    return () => window.clearTimeout(timer);
  }, [reveal]);

  const goTo = (stop: number) => {
    // Tapping where the trail is already heading only gets there sooner.
    if (leaving && stop === leaving.to) return goOn();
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
  const pick = (answer: number, holdMs = answerHoldMs) => {
    // The same answer again changes nothing, so the wait runs on.
    if (leaving && session.answers[question.id] === answer) return;
    record(answer);
    setLeaving({ to: following, ms: holdMs, key: answer });
  };

  /* ---- The moments ---------------------------------------------------------- */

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

  // A new plate is announced, but the first one leaves focus where it was.
  const heading = useRef<HTMLHeadingElement>(null);
  const place = `${at}:${phase}`;
  const lastPlace = useRef(place);
  useEffect(() => {
    if (lastPlace.current === place) return;
    lastPlace.current = place;
    heading.current?.focus({ preventScroll: true });
  }, [place]);

  if (phase === "closed") {
    return (
      <div className={styles.game}>
        <QuizScene match={match} hideScore={false} />
        <Panel display headingRef={heading} eyebrow="Closed" title="Kickoff has passed" footer={<Cta title="Go to the match" href={`/matches/${match.id}`} />} />
      </div>
    );
  }

  const verdicts = prediction ? predictionCardVerdicts(quiz, prediction) : [];
  const outcome = prediction && (phase === "settled" || reveal) ? settlementFor(match, quiz, prediction) : null;
  const perfect = outcome != null && outcome.scorable > 0 && outcome.correctCount === outcome.scorable;
  const won = outcome != null && (perfect || outcome.prizeOz > 0);
  const shownYet = (index: number) => !reveal || marked.indexOf(index) < reveal.card || (index === at && reveal.turned);
  const coinStates = questions.map((entry, index): CoinState => {
    if (phase === "crowd") return entry.forcedVoid ? "void" : "answered";
    if (phase === "settled" && shownYet(index)) return verdicts[index];
    return session.answers[entry.id] == null && !(phase === "settled" || phase === "locked") ? "open" : "answered";
  });

  /** The line joins the stops already behind the player; the reveal walks it again from the start. */
  const travelled = 1 + (reveal ? at : phase === "play" ? session.nextOpen(-1) ?? cardStop : cardStop);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.repeat || reveal) return;
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    const last = phase === "play" && !session.allAnswered ? cardStop - 1 : cardStop;
    if (step && at + step >= 0 && at + step <= last) {
      event.preventDefault();
      goTo(at + step);
    } else if (/^[1-9]$/.test(event.key) && question && session.editable && Number(event.key) <= question.options.length) {
      event.preventDefault();
      pick(Number(event.key) - 1);
    }
  };

  return (
    <div className={styles.game} onKeyDown={onKeyDown}>
      <QuizScene match={match} hideScore={reveal != null} />
      {question ? (
        <Panel
          key={question.id}
          headingRef={heading}
          eyebrow={reveal ? "Results are in" : `Question ${at + 1}`}
          aside={phase === "crowd" ? null : <XpTag xp={applyMultiplier(question.reward, phase === "play" ? undefined : session.boosts[question.id])} />}
          title={question.text}
          footer={reveal && outcome ? (
            <div className={styles.revealFoot}>
              <VerdictLine result={outcome.results[at]} verdict={reveal.turned ? verdicts[at] : null} />
              <button type="button" className={styles.quiet} onClick={() => endReveal(cardStop)}>Skip</button>
            </div>
          ) : session.editable && isScoreQuestion(question) ? (
            // Nil-nil is a real call, so the button takes the score as it stands.
            <Cta title={following === cardStop ? "Done" : "Next"} onPress={() => pick(session.answers[question.id] ?? 0, buttonHoldMs)} />
          ) : null}
        >
          {!session.editable ? (
            <AnswerBoard
              match={match}
              question={question}
              selected={phase === "crowd" ? undefined : session.answers[question.id]}
              votes={votes[question.id]}
              suspense={reveal != null && !reveal.turned}
              crowd={!reveal}
            />
          ) : isScoreQuestion(question) ? (
            <ScorePicker match={match} score={session.scoreFor(question.id)} onChange={record} />
          ) : (
            <AnswerButtons match={match} question={question} selected={session.answers[question.id]} onAnswer={pick} />
          )}
        </Panel>
      ) : (
        <CardPanel
          key="card"
          phase={phase}
          match={match}
          quiz={quiz}
          session={session}
          votes={votes}
          verdicts={verdicts}
          outcome={outcome}
          next={phase === "play" ? null : nextQuiz(match, quiz, predictions)}
          short={short ? coins : null}
          headingRef={heading}
          onOpen={goTo}
          onEnter={enter}
        />
      )}
      <Trail
        coins={coinStates}
        at={at}
        reached={leaving && phase === "play" && leaving.to > at ? Math.min(travelled, leaving.to) : travelled}
        move={reveal?.turned ? { to: marked[reveal.card + 1] ?? cardStop, ms: verdictHoldMs, key: 0 } : leaving}
        card={{ ready: phase !== "play" || session.allAnswered, tone: reveal ? undefined : won ? "gold" : phase === "in" ? "in" : undefined }}
        onChoose={goTo}
      />
      {entered || (celebrate && won && at === cardStop) ? <Confetti /> : null}
    </div>
  );
}

/** The other quiz on this fixture still waiting on the player, if there is one. */
function nextQuiz(match: SportMatch, quiz: PredictionQuiz, predictions: PredictionsSnapshot): { verb: string; title: string; href: string } | null {
  for (const other of quizzesForMatch(match)) {
    if (other.id === quiz.id) continue;
    const status = predictionFor(predictions, match.id, other.id)?.status;
    const verb = match.status === "scheduled" && status == null
      ? "Play next"
      : match.status === "finished" && status === "locked" && isQuizSettleable(other) ? "Reveal next" : null;
    if (verb) return { verb, title: other.title, href: `/matches/${match.id}/predict/${other.id}` };
  }
  return null;
}
