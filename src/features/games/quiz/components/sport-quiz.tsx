"use client";

import { useEffect, useRef, useState } from "react";

import { sportModuleFor } from "@/domain/sports";
import { settleCoinReward, spendCoins, useEconomy } from "@/features/economy";
import { sportForGame } from "@/mocks/games";
import { modeAccent, modeLabels } from "@/mocks/games/quiz";

import type { GameLauncherProps } from "../../components/game-launcher";
import { GameLandingAd } from "../../shared/components/game-landing-ad";
import { useGameReturn } from "../../shared/hooks/use-game-return";
import { entryCost, modeRewards, quizModes, setCount, twoStarScore } from "../constants";
import { continueTarget } from "../state/continue-target";
import { entryCostFor, isSetUnlocked, modeProgressOf, nextChallenge, setProgressOf, starRewardsFor } from "../state/ladder";
import { authoredSetCount, buildQuizSet, ensureLoaded } from "../state/question-bank";
import { progressForSport, recordSetResult, useIsQuizHydrated, useQuizRecord } from "../state/quiz-progress";
import type { AnswerResult, QuizMode, SetOutcome, TriviaQuestion } from "../types";
import { QuizPlay } from "./quiz-play";
import { QuizResult } from "./quiz-result";
import { QuizStart } from "./quiz-start";
import { Arena } from "./stage";

/**
 * One sport's Knowledge Arena, end to end: one arena, and what stands in it.
 * The start holds the four paths and their sets, so there is no second page to
 * choose from and no dialog on the way into a set.
 *
 * A path's questions are fetched when it is chosen, not when the sport is: four
 * files is 400 KB, and nobody plays four paths at once.
 */

type Run = { mode: QuizMode; setNumber: number; questions: TriviaQuestion[]; paid: number };

type View =
  | { name: "start" }
  | ({ name: "play" } & Run)
  | ({
      name: "result";
      results: AnswerResult[];
      xp: number;
      outcome: SetOutcome;
      /** Oz paid for stars earned for the first time on this run. */
      coins: number;
    } & Run);

/** `?mode=easy&set=7` from a hub link, read once the screen is in the browser. */
function readLaunchParams(): { mode: QuizMode | null; set: number | null } {
  const params = new URLSearchParams(window.location.search);
  const mode = params.get("mode");
  const set = Number(params.get("set"));
  return {
    mode: quizModes.includes(mode as QuizMode) ? (mode as QuizMode) : null,
    set: Number.isInteger(set) && set >= 1 && set <= setCount ? set : null,
  };
}

export function SportQuiz({ game }: GameLauncherProps) {
  const sport = sportForGame(game);
  const hydrated = useIsQuizHydrated();
  const progress = progressForSport(useQuizRecord(), sport);
  const economy = useEconomy();
  const leave = useGameReturn();

  const [view, setView] = useState<View>({ name: "start" });
  // Until a path is chosen, it is the one to continue.
  const [chosenMode, setChosenMode] = useState<QuizMode | null>(null);
  const [chosenSet, setChosenSet] = useState<number | null>(null);
  /** Sets with questions behind them, per path; none means the file did not load. */
  const [authored, setAuthored] = useState<Partial<Record<QuizMode, number>>>({});
  const [opening, setOpening] = useState(false);

  const mode = chosenMode ?? continueTarget(progress).mode;
  const ladder = modeProgressOf(progress, mode);
  const sets = authored[mode] || setCount;
  const set = chosenSet ?? nextChallenge(ladder, sets);

  async function load(which: QuizMode) {
    await ensureLoaded(sport, which);
    const count = authoredSetCount(sport, which);
    setAuthored((current) => ({ ...current, [which]: count }));
    return count;
  }

  // The chosen path's questions come early, so the button answers at once.
  useEffect(() => {
    if (!hydrated) return;
    let live = true;
    void ensureLoaded(sport, mode).then(() => {
      if (live) setAuthored((current) => ({ ...current, [mode]: authoredSetCount(sport, mode) }));
    });
    return () => {
      live = false;
    };
  }, [hydrated, sport, mode]);

  function toStart(which: QuizMode, setNumber: number | null = null) {
    setChosenMode(which);
    setChosenSet(setNumber);
    setView({ name: "start" });
  }

  // Held from the press until the set is on, so two quick presses cannot pay twice.
  const busy = useRef(false);
  useEffect(() => {
    busy.current = false;
  }, [view]);

  /** Opens a set, paying for a replay. The price has been on the button. */
  async function open(which: QuizMode, setNumber: number) {
    if (busy.current) return;
    busy.current = true;
    setOpening(true);
    await load(which);
    setOpening(false);
    const on = modeProgressOf(progress, which);
    const questions = buildQuizSet(sport, which, setNumber);
    const cost = entryCostFor(setProgressOf(on, setNumber));
    const ready = questions.length > 0 && isSetUnlocked(on, setNumber);
    const paid =
      ready &&
      (cost === 0 ||
        spendCoins({
          id: `quiz-${sport}-${which}-${setNumber}`,
          coins: cost,
          title: `${sportModuleFor(sport).label.toUpperCase()} QUIZ REPLAY`,
          subtitle: `${modeLabels[which]} SET ${setNumber}`,
        }).ok);
    if (!paid) {
      busy.current = false;
      return;
    }
    setChosenMode(which);
    setChosenSet(null);
    setView({ name: "play", mode: which, setNumber, questions, paid: cost });
  }

  /** Pays each star earned for the first time on this set, once ever. */
  function payStars(which: QuizMode, setNumber: number, outcome: SetOutcome): number {
    let coins = 0;
    for (const reward of starRewardsFor(`${sport}:${which}:${setNumber}`, outcome)) {
      if (reward.coins <= 0) continue;
      const before = economy.settledRewardIds.includes(reward.id);
      settleCoinReward({
        id: reward.id,
        coins: reward.coins,
        title: `${sportModuleFor(sport).label.toUpperCase()} QUIZ STAR`,
        subtitle: `${modeLabels[which]} SET ${setNumber} · STAR ${reward.star}`,
      });
      if (!before) coins += reward.coins;
    }
    return coins;
  }

  function finish(run: Run, results: AnswerResult[]) {
    const correct = results.filter((result) => result.correct).length;
    // Recorded before the result reads it, so the outcome shown is the one saved.
    const outcome = recordSetResult(sport, run.mode, run.setNumber, correct);
    const coins = payStars(run.mode, run.setNumber, outcome);
    // Quiz XP is held as each set's best score, so a replay only banks the
    // answers it adds over that best. Show what was really banked.
    const xp = Math.max(0, correct - outcome.bestBefore) * modeRewards[run.mode];
    setView({ ...run, name: "result", results, xp, outcome, coins });
  }

  // A hub link can name a path and a set. A free set starts at once; a replay
  // waits on the start with its price.
  const launched = useRef(false);
  useEffect(() => {
    if (!hydrated || launched.current) return;
    launched.current = true;
    const { mode: which, set: setNumber } = readLaunchParams();
    if (!which) return;
    const on = modeProgressOf(progress, which);
    const playable = setNumber !== null && isSetUnlocked(on, setNumber);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only readable in the browser
    toStart(which, playable ? setNumber : null);
    if (playable && entryCostFor(setProgressOf(on, setNumber)) === 0) void open(which, setNumber);
    // Runs once, the first time the record is readable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  if (view.name === "play") {
    return (
      <Arena sport={sport} phase="play" tone={modeAccent(view.mode)}>
        <QuizPlay mode={view.mode} setNumber={view.setNumber} questions={view.questions} paid={view.paid} onExit={() => toStart(view.mode)} onFinish={(results) => finish(view, results)} />
      </Arena>
    );
  }

  if (view.name === "result") {
    const next = nextChallenge(modeProgressOf(progress, view.mode), sets);
    const right = view.results.filter((result) => result.correct).length;
    return (
      <Arena sport={sport} phase="result" tone={right >= twoStarScore ? "var(--ds-color-accent-gold)" : modeAccent(view.mode)}>
        <QuizResult
          sport={sport}
          mode={view.mode}
          setNumber={view.setNumber}
          questions={view.questions}
          results={view.results}
          xp={view.xp}
          coins={view.coins}
          outcome={view.outcome}
          replayCost={entryCost}
          next={setProgressOf(modeProgressOf(progress, view.mode), next).completed ? null : next}
          onNext={(setNumber) => void open(view.mode, setNumber)}
          onReplay={() => toStart(view.mode, view.setNumber)}
          onDone={() => toStart(view.mode)}
        />
      </Arena>
    );
  }

  return (
    <Arena sport={sport} phase="start" tone={modeAccent(mode)}>
      <QuizStart
        sport={sport}
        mode={mode}
        progress={ladder}
        set={set}
        authored={sets}
        coins={economy.coins}
        state={!hydrated ? "waiting" : opening ? "opening" : authored[mode] === 0 ? "failed" : "ready"}
        onMode={(which) => toStart(which)}
        onSet={setChosenSet}
        onPlay={() => void open(mode, set)}
        onLeave={leave}
      />
      <GameLandingAd />
    </Arena>
  );
}
