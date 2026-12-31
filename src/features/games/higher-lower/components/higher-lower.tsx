"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { CheckIcon, CloseIcon, FlameIcon, StarIcon } from "@statoz/design-system/web";
import type { PlayerCard } from "@/domain/cards";
import type { Sport } from "@/domain/sports";
import { sportForGame } from "@/mocks/games";
import { useFullScreenMoment, usePrefersReducedMotion } from "@/shared/hooks";

import type { GameLauncherProps } from "../../components/game-launcher";
import { useDailyLeave } from "../../daily/components/daily-kit";
import { dailyNumberFor, todayKey } from "../../daily/day";
import { shareTextFor } from "../../daily/share";
import { After } from "../../shared/stage/after";
import { buzz, useArmed } from "../../shared/stage/effects";
import { Climb, Confetti, Cta, Earned, Plate, Quiet, Say, Score, Stage, Start, Trail, Ways, type TrailCoin } from "../../shared/stage/stage";
import type { GameId } from "../../types";
import { dailyRounds, higherLowerXp } from "../constants";
import { chainFromSeed, dailyChain, isRightCall, type Call } from "../engine/chain";
import { longestRun, runAt } from "../engine/runs";
import { higherLowerDayFor, recordEndlessStreak, recordHigherLowerCall, useHigherLowerRecord } from "../state/higher-lower-store";
import { Duel, swingMs } from "./duel";
import styles from "./higher-lower.module.css";

/**
 * Higher or Lower on StatOz card ratings. The day's chain is ten calls, the
 * same for everyone; endless goes on until the first wrong one.
 *
 * One press is a call and the next pair comes by itself: the lift stops, and
 * the card that was the question slides over to become the one to beat.
 */

const look = { room: "higher-lower", tone: "var(--ds-color-accent-lime)", title: "Higher or Lower" } as const;
/** After the lift has stopped: long enough to see it, and longer to see why it was wrong. */
const holdMs = { hit: 900, miss: 1900 };

export function HigherLower({ game }: GameLauncherProps) {
  const sport = sportForGame(game);
  const { bestEndless } = useHigherLowerRecord();
  const [endless, setEndless] = useState(false);
  /** Sent here from endless to play the day's chain, so it opens on the first pair. */
  const [begin, setBegin] = useState(false);
  const best = bestEndless[sport] ?? 0;
  const leaveEndless = (toChain: boolean) => {
    setBegin(toChain);
    setEndless(false);
  };
  return endless ? <Endless sport={sport} best={best} onLeave={leaveEndless} /> : <Daily sport={sport} game={game} begin={begin} best={best} onEndless={() => setEndless(true)} />;
}

/* ---- One call ------------------------------------------------------------------------ */

type Reveal = { call: Call; right: boolean; settled: boolean };

/** A call from the press to the next pair: the lift swings, it stops, it holds, it moves on. */
function useCall(onNext: (right: boolean) => void) {
  const reduced = usePrefersReducedMotion();
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const hold = reveal?.right ? holdMs.hit : holdMs.miss;
  /** Stops the lift, or goes on from where it stopped. */
  const step = () => {
    if (!reveal) return;
    if (reveal.settled) {
      setReveal(null);
      onNext(reveal.right);
    } else {
      buzz(reveal.right ? "hit" : "miss");
      setReveal({ ...reveal, settled: true });
    }
  };
  const latest = useRef(step);
  useEffect(() => {
    latest.current = step;
  });
  useEffect(() => {
    if (!reveal) return;
    const id = window.setTimeout(() => latest.current(), reveal.settled ? hold : reduced ? 0 : swingMs);
    return () => window.clearTimeout(id);
  }, [reveal, hold, reduced]);
  return { reveal, hold, step, start: (call: Call, right: boolean) => setReveal({ call, right, settled: false }) };
}

/** The pair, the line and the two keys. */
function Board({ chain, index, run, reveal, onCall, onStep }: { chain: readonly PlayerCard[]; index: number; run: number; reveal: Reveal | null; onCall: (call: Call) => void; onStep: () => void }) {
  const from = chain[index];
  const to = chain[index + 1];
  const board = useRef<HTMLDivElement>(null);
  useEffect(() => {
    board.current?.focus({ preventScroll: true });
  }, [to.id]);
  const settled = reveal?.settled ?? false;
  const gap = to.rating - from.rating;
  const answer: Call = gap > 0 ? "higher" : "lower";

  return (
    <div
      ref={board}
      tabIndex={-1}
      className={styles.board}
      role="group"
      aria-label={`Is ${to.name} rated higher or lower than ${from.name}, who is rated ${from.rating}?`}
      onKeyDown={(event) => {
        if (reveal || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
        const call: Call | null = event.key === "ArrowUp" || event.key === "h" ? "higher" : event.key === "ArrowDown" || event.key === "l" ? "lower" : null;
        if (!call) return;
        event.preventDefault();
        onCall(call);
      }}
    >
      <Duel chain={chain} index={index} call={reveal?.call ?? null} settled={settled} run={run} />
      <Say id={`${to.id}-${settled}`} tone={settled ? (reveal?.right ? "hit" : "miss") : undefined}>
        {settled ? `${reveal?.right ? "Yes" : "No"}, ${Math.abs(gap)} ${answer}` : `Higher or lower than ${from.rating}?`}
      </Say>
      <div className={styles.keys}>
        {(["higher", "lower"] as const).map((call) => {
          const picked = reveal?.call === call;
          const state = !reveal ? undefined : !settled ? (picked ? "picked" : "rest") : call === answer ? "hit" : picked ? "miss" : "rest";
          return (
            <button key={call} type="button" className={styles.key} data-call={call} data-state={state} disabled={reveal !== null} aria-keyshortcuts={call === "higher" ? "ArrowUp h" : "ArrowDown l"} onClick={() => onCall(call)}>
              {state === "hit" ? <CheckIcon size={22} aria-label="Right:" /> : state === "miss" ? <CloseIcon size={22} aria-label="Wrong:" /> : <Climb />}
              {call === "higher" ? "Higher" : "Lower"}
            </button>
          );
        })}
      </div>
      {reveal ? <button type="button" className={styles.skip} aria-label="Next" onClick={onStep} /> : null}
    </div>
  );
}

/* ---- The day's chain ---------------------------------------------------------------------- */

function Daily({ sport, game, begin, best, onEndless }: { sport: Sport; game: GameId; begin: boolean; best: number; onEndless: () => void }) {
  const leave = useDailyLeave(sport);
  // The day is fixed on open, so a chain crossing midnight finishes its own.
  const [dayKey] = useState(() => todayKey());
  const chain = useMemo(() => dailyChain(sport, dayKey), [sport, dayKey]);
  const record = useHigherLowerRecord();
  const calls = higherLowerDayFor(record, sport, dayKey)?.calls ?? [];
  const [started, setStarted] = useState(begin);
  // The pair on the lifts. It trails the saved calls while a call plays out.
  const [shown, setShown] = useState<number | null>(null);
  const [playedHere, setPlayedHere] = useState(false);
  const [lookBack, setLookBack] = useState<number | null>(null);
  const { reveal, hold, step, start } = useCall(() => setShown(null));
  const index = shown ?? calls.length;
  const stage = { ...look, sport, onBack: leave, backLabel: `Leave ${look.title}` };
  const endless = <Quiet onPress={onEndless}>{best > 0 ? `Endless, best ${best}` : "Endless"}</Quiet>;

  if (chain.length <= dailyRounds) {
    return (
      <Stage {...stage} phase="result">
        <Say>Today’s chain couldn’t be built.</Say>
        <Quiet href={`/quiz/${sport}`}>All games</Quiet>
      </Stage>
    );
  }

  if (!started && calls.length === 0) {
    return (
      <Stage {...stage} phase="start">
        <Start name={["Higher", "or Lower"]} line="Is the next card rated higher or lower?" onPlay={() => setStarted(true)}>
          {endless}
        </Start>
      </Stage>
    );
  }

  if (index < dailyRounds) {
    // A call is saved before the lift moves and told once it has stopped.
    const told = calls.slice(0, reveal?.settled ? index + 1 : index);
    const coins = Array.from({ length: dailyRounds + 1 }, (_, at): TrailCoin => {
      if (at === dailyRounds) return { state: "open", label: "Your result", face: <StarIcon size={16} aria-hidden /> };
      const right = told[at];
      return right === undefined ? { state: at === index ? "now" : "open", label: `Call ${at + 1}` } : { state: right ? "hit" : "miss", label: `Call ${at + 1}, ${right ? "right" : "wrong"}` };
    });
    return (
      <Stage {...stage} phase="play">
        <Board
          chain={chain}
          index={index}
          run={runAt(told)}
          reveal={reveal}
          onStep={step}
          onCall={(call) => {
            const right = isRightCall(chain[index], chain[index + 1], call);
            setShown(index);
            setPlayedHere(true);
            recordHigherLowerCall(sport, dayKey, right);
            start(call, right);
          }}
        />
        <Trail label={`Calls, ${told.length} of ${dailyRounds} made`} coins={coins} reach={index} wait={reveal?.settled ? hold : null} />
        {reveal ? <Hold /> : null}
      </Stage>
    );
  }

  const right = calls.filter(Boolean).length;
  const perfect = right === dailyRounds;
  const coins: TrailCoin[] = [
    ...calls.map((hit, stop): TrailCoin => ({ state: hit ? "hit" : "miss", label: `Call ${stop + 1}, ${hit ? "right" : "wrong"}`, onPress: () => setLookBack(stop) })),
    { state: "goal", label: "Your result", onPress: () => setLookBack(null) },
  ];
  return (
    <Stage {...stage} phase="result">
      <div className={styles.result} data-left>
        {lookBack === null ? (
          <Plate gold={perfect}>
            <Score value={right} of={dailyRounds} label={`${right} of ${dailyRounds} right`} />
            <Best>{perfect ? "Perfect chain" : `Best run ${longestRun(calls)}`}</Best>
            <Earned xp={higherLowerXp(right, dailyRounds)} fresh={playedHere} />
          </Plate>
        ) : (
          <Recall key={lookBack} chain={chain} index={lookBack} right={calls[lookBack]} />
        )}
      </div>
      <After sport={sport} game={game} again="Next chain in" share={shareTextFor({ game: look.title, sport, dailyNumber: dailyNumberFor(dayKey), score: `${right}/${dailyRounds}`, steps: [...calls] })}>
        {endless}
      </After>
      <Trail label="Your calls" coins={coins} reach={dailyRounds} shown={lookBack ?? dailyRounds} />
      {perfect && playedHere ? <Confetti /> : null}
    </Stage>
  );
}

/** Keeps the streak's own celebration back until the call has played out. */
function Hold() {
  useFullScreenMoment();
  return null;
}

function Best({ children }: { children: ReactNode }) {
  return (
    <p className={styles.best}>
      <FlameIcon size={18} aria-hidden /> {children}
    </p>
  );
}

/** A pair from the day, as it ended. */
function Recall({ chain, index, right }: { chain: readonly PlayerCard[]; index: number; right: boolean }) {
  const higher = chain[index + 1].rating > chain[index].rating === right;
  return (
    <>
      <Duel chain={chain} index={index} call={higher ? "higher" : "lower"} settled still />
      <Say tone={right ? "hit" : "miss"}>You called {higher ? "higher" : "lower"}</Say>
    </>
  );
}

/* ---- Endless ---------------------------------------------------------------------------------- */

const freshSeed = () => `higher-lower:endless:${Date.now()}`;

function Endless({ sport, best, onLeave }: { sport: Sport; best: number; onLeave: (toChain: boolean) => void }) {
  const record = useHigherLowerRecord();
  const chainDone = (higherLowerDayFor(record, sport, todayKey())?.calls.length ?? 0) >= dailyRounds;
  const [seed, setSeed] = useState(freshSeed);
  const chain = useMemo(() => chainFromSeed(sport, seed, 300), [sport, seed]);
  const [index, setIndex] = useState(0);
  const [over, setOver] = useState(false);
  // The best as it stood when this run began: the record climbs with the run,
  // so comparing against it live would call a tie a new best.
  const [toBeat, setToBeat] = useState(best);
  const { reveal, hold, step, start } = useCall((right) => (right ? setIndex((at) => at + 1) : setOver(true)));
  const live = index > 0 && !over;
  const exit = useArmed(() => onLeave(false));
  const stage = { ...look, sport, onBack: live ? exit.press : () => onLeave(false), backLabel: "Back", warning: live && exit.armed ? "Press again to end this run" : null };

  if (chain.length < 2) {
    return (
      <Stage {...stage} phase="result">
        <Say>Not enough players to play endless.</Say>
      </Stage>
    );
  }

  if (over || index + 1 >= chain.length) {
    const newBest = index > toBeat;
    return (
      <Stage {...stage} phase="result">
        <div className={styles.result} data-left>
          <Plate gold={newBest}>
            <Score value={index} label={`${index} in a row`} />
            <Best>{newBest ? "New best" : `Best ${best}`}</Best>
          </Plate>
        </div>
        <div className={styles.replay}>
          <Cta
            title="Play again"
            onPress={() => {
              setToBeat(best);
              setSeed(freshSeed());
              setIndex(0);
              setOver(false);
            }}
          />
          <Ways>
            {chainDone ? null : <Quiet onPress={() => onLeave(true)}>Today’s chain</Quiet>}
            <Quiet href={`/quiz/${sport}`}>All games</Quiet>
          </Ways>
        </div>
        <Trail label={`${index} in a row`} coins={climb(index, toBeat, "miss")} reach={index % 10} shown={null} />
        {newBest ? <Confetti /> : null}
      </Stage>
    );
  }

  const told = reveal?.settled ? (reveal.right ? "hit" : "miss") : "now";
  return (
    <Stage {...stage} phase="play">
      <Board
        chain={chain}
        index={index}
        run={index + (told === "hit" ? 1 : 0)}
        reveal={reveal}
        onStep={step}
        onCall={(call) => {
          const right = isRightCall(chain[index], chain[index + 1], call);
          if (right) recordEndlessStreak(sport, index + 1);
          start(call, right);
        }}
      />
      <Trail label={`${index} in a row, best ${best}`} coins={climb(index, toBeat, told)} reach={index % 10} wait={told === "hit" ? hold : null} />
    </Stage>
  );
}

/** Ten steps of the climb at a time, numbered by the run. The one to beat is gold until it is passed. */
function climb(index: number, toBeat: number, now: TrailCoin["state"]): TrailCoin[] {
  const base = Math.floor(index / 10) * 10;
  return Array.from({ length: 10 }, (_, at) => {
    const step = base + at + 1;
    const state = step <= index ? "hit" : step === index + 1 ? now : step === toBeat ? "goal" : "open";
    return { state, label: step === toBeat ? `${step}, your best` : `${step}`, face: state === "open" || state === "now" ? step : undefined };
  });
}
