"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { ArrowRightIcon, CalendarIcon, InfinityIcon, Monogram, ReplayIcon, UnderlineTabs } from "@statoz/design-system/web";
import { Button } from "@/design-system/components/actions/button/button";
import type { PlayerCard } from "@/domain/cards";
import type { Sport } from "@/domain/sports";
import { portraitForCard } from "@/features/packs/data/portraits";
import { publicAsset } from "@/shared/config";
import { useCountUp, usePrefersReducedMotion } from "@/shared/hooks";
import { sportForGame } from "@/mocks/games";

import type { GameLauncherProps } from "../../components/game-launcher";
import { DailyFrame, DailyIntro, DailyNotice, DailyResult, DailyScore, DailyStats } from "../../daily/components/daily-kit";
import { dailyNumberFor, todayKey } from "../../daily/day";
import { shareTextFor } from "../../daily/share";
import { ArenaDialog } from "../../quiz/components/arena-shell";
import arena from "../../quiz/components/arena.module.css";
import { RoundMetric, RoundProgress, RoundVerdict } from "../../quiz/components/quiz-round";
import round from "../../quiz/components/quiz-round.module.css";
import { dailyRounds, higherLowerXp } from "../constants";
import { chainFromSeed, dailyChain, isRightCall, type Call } from "../engine/chain";
import {
  higherLowerDayFor,
  recordEndlessStreak,
  recordHigherLowerCall,
  useHigherLowerRecord,
} from "../state/higher-lower-store";
import styles from "./higher-lower.module.css";

/**
 * Higher or Lower on StatOz card ratings. DAILY is a fixed chain of ten calls,
 * the same for everyone; ENDLESS keeps going until the first wrong call.
 *
 * Two cards face off: the known rating on the left, a "?" on the right. The
 * buttons say the rest, so the board carries no instructions; the question
 * is spoken to screen readers and focused each round.
 */

const title = "Higher or Lower";
const revealMs = 1100;
type Mode = "daily" | "endless";
type Reveal = { right: boolean };

export function HigherLower({ game }: GameLauncherProps) {
  const sport = sportForGame(game);
  const [dayKey] = useState(() => todayKey());
  const [mode, setMode] = useState<Mode>("daily");
  // An endless run in progress is lost on leaving it, so that asks first.
  const [endlessLive, setEndlessLive] = useState(false);
  const [confirmSwitch, setConfirmSwitch] = useState(false);
  const modes: Mode[] = ["daily", "endless"];

  const choose = (next: Mode) => {
    if (next === mode) return;
    if (mode === "endless" && endlessLive) {
      setConfirmSwitch(true);
      return;
    }
    setMode(next);
  };

  return (
    <DailyFrame sport={sport} title={title} dayKey={mode === "daily" ? dayKey : null}>
      <div className={styles.tabs}>
        <UnderlineTabs
          label="Mode"
          accent="var(--arena-accent)"
          activeIndex={modes.indexOf(mode)}
          onChange={(index) => choose(modes[index])}
          tabs={[
            { id: "daily", label: "Daily", icon: <CalendarIcon size={18} />, showLabel: true },
            { id: "endless", label: "Endless", icon: <InfinityIcon size={18} />, showLabel: true },
          ]}
        />
      </div>
      {mode === "daily" ? (
        <Daily game={game} sport={sport} dayKey={dayKey} onEndless={() => setMode("endless")} />
      ) : (
        <Endless sport={sport} onLiveChange={setEndlessLive} />
      )}
      {confirmSwitch ? (
        <ArenaDialog title="End this run?" onClose={() => setConfirmSwitch(false)}>
          <p className={arena.bodyCopy}>Your endless streak ends here. Your best is already saved.</p>
          <Button size="lg" fullWidth accent="var(--arena-accent)" onClick={() => setConfirmSwitch(false)}>
            Keep going
          </Button>
          <button
            type="button"
            className={arena.secondary}
            onClick={() => {
              setConfirmSwitch(false);
              setEndlessLive(false);
              setMode("daily");
            }}
          >
            Go to daily
          </button>
        </ArenaDialog>
      ) : null}
    </DailyFrame>
  );
}

/* ---- Daily ------------------------------------------------------------------- */

function Daily({ game, sport, dayKey, onEndless }: { game: GameLauncherProps["game"]; sport: Sport; dayKey: string; onEndless: () => void }) {
  const record = useHigherLowerRecord();
  const reduced = usePrefersReducedMotion();
  const chain = useMemo(() => dailyChain(sport, dayKey), [sport, dayKey]);
  const calls = higherLowerDayFor(record, sport, dayKey)?.calls ?? [];
  const [started, setStarted] = useState(false);
  // The round on screen. It trails the saved calls while a reveal plays.
  const [shown, setShown] = useState<number | null>(null);
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const index = shown ?? calls.length;

  useEffect(() => {
    if (!reveal) return;
    const id = window.setTimeout(() => {
      setReveal(null);
      setShown(null);
    }, reduced ? 600 : revealMs);
    return () => window.clearTimeout(id);
  }, [reveal, reduced]);

  if (chain.length < dailyRounds + 1) return <DailyNotice sport={sport}>Today’s chain couldn’t be built.</DailyNotice>;

  if (index >= dailyRounds && !reveal) {
    const right = calls.filter(Boolean).length;
    const perfect = right === calls.length;
    return (
      <DailyResult
        sport={sport}
        heading={perfect ? "Perfect chain" : "Daily chain complete"}
        nextLabel="Next chain in"
        shareText={shareTextFor({ game: title, sport, dailyNumber: dailyNumberFor(dayKey), score: `${right}/${calls.length}`, steps: calls })}
        score={
          <DailyScore value={right} total={calls.length} caption="Right calls" label={`${right} of ${calls.length} right`} perfect={perfect}>
            <RoundProgress answers={calls} total={calls.length} />
            <DailyStats>
              <RoundMetric label="XP earned" tone="gold">
                +{higherLowerXp(right, calls.length)}
              </RoundMetric>
            </DailyStats>
          </DailyScore>
        }
        actions={
          <button type="button" className={arena.secondary} onClick={onEndless}>
            <InfinityIcon size={18} aria-hidden /> Play endless
          </button>
        }
      />
    );
  }

  if (calls.length === 0 && !started) {
    return (
      <DailyIntro
        game={game}
        heading="Higher or lower?"
        rule={<>Is the next player&apos;s StatOz card rated higher or lower? Same chain for everyone today.</>}
        facts={[
          { label: "Calls", value: dailyRounds },
          { label: "Ratings", value: "Cards" },
          { label: "Entry", value: "Free" },
        ]}
        startLabel="Start today’s chain"
        onStart={() => setStarted(true)}
      />
    );
  }

  return (
    <Board
      previous={chain[index]}
      next={chain[index + 1]}
      reveal={reveal}
      track={
        <div className={round.track}>
          <span>
            Call <strong>{Math.min(index + 1, dailyRounds)}</strong> / {dailyRounds}
          </span>
          <RoundProgress answers={calls} total={dailyRounds} current={index} />
        </div>
      }
      onCall={(call) => {
        const right = isRightCall(chain[index], chain[index + 1], call);
        // Saved before the reveal, so a reload cannot take the call back.
        setShown(index);
        recordHigherLowerCall(sport, dayKey, right);
        setReveal({ right });
      }}
    />
  );
}

/* ---- Endless ----------------------------------------------------------------- */

function Endless({ sport, onLiveChange }: { sport: Sport; onLiveChange: (live: boolean) => void }) {
  const record = useHigherLowerRecord();
  const reduced = usePrefersReducedMotion();
  const [seed, setSeed] = useState(() => `higher-lower:endless:${Date.now()}`);
  const chain = useMemo(() => chainFromSeed(sport, seed, 300), [sport, seed]);
  const [index, setIndex] = useState(0);
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const [over, setOver] = useState(false);
  const best = record.bestEndless[sport] ?? 0;
  // The best as it stood when this run began: the record updates as the run
  // climbs, so comparing against it live would call a tie a new best.
  const [bestAtStart, setBestAtStart] = useState(best);

  useEffect(() => onLiveChange(index > 0 && !over), [index, over, onLiveChange]);
  useEffect(() => () => onLiveChange(false), [onLiveChange]);

  useEffect(() => {
    if (!reveal) return;
    const id = window.setTimeout(() => {
      if (reveal.right) setIndex((current) => current + 1);
      else setOver(true);
      setReveal(null);
    }, reduced ? 600 : revealMs);
    return () => window.clearTimeout(id);
  }, [reveal, reduced]);

  if (chain.length < 2) return <DailyNotice sport={sport}>Not enough players to play endless.</DailyNotice>;

  if (over || index + 1 >= chain.length) {
    const newBest = index > bestAtStart;
    return (
      <div className={round.resultLayout}>
        <DailyScore value={index} caption={newBest ? "New best streak" : `Streak · best ${best}`} label={`Streak of ${index}`} perfect={newBest} />
        <div className={round.resultActions}>
          <h2>{newBest ? "New best" : "Run over"}</h2>
          <Button
            size="lg"
            fullWidth
            accent="var(--arena-accent)"
            leadingIcon={<ReplayIcon size={18} />}
            onClick={() => {
              setBestAtStart(best);
              setSeed(`higher-lower:endless:${Date.now()}`);
              setIndex(0);
              setOver(false);
            }}
          >
            Play again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <Board
      previous={chain[index]}
      next={chain[index + 1]}
      reveal={reveal}
      track={
        <dl className={`${round.metrics} ${styles.endlessTrack}`}>
          <RoundMetric label="Streak">{index}</RoundMetric>
          <RoundMetric label="Best" tone="gold">
            {Math.max(best, index)}
          </RoundMetric>
        </dl>
      }
      onCall={(call) => {
        const right = isRightCall(chain[index], chain[index + 1], call);
        if (right) recordEndlessStreak(sport, index + 1);
        setReveal({ right });
      }}
    />
  );
}

/* ---- The board: two cards and a call ------------------------------------------ */

function Board({
  previous,
  next,
  reveal,
  track,
  onCall,
}: {
  previous: PlayerCard;
  next: PlayerCard;
  reveal: Reveal | null;
  track: React.ReactNode;
  onCall: (call: Call) => void;
}) {
  const question = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    question.current?.focus({ preventScroll: true });
  }, [next.id]);
  const locked = reveal !== null;

  return (
    <div
      className={styles.board}
      onKeyDown={(event) => {
        if (locked || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
        const call: Call | null = event.key === "ArrowUp" || event.key === "h" ? "higher" : event.key === "ArrowDown" || event.key === "l" ? "lower" : null;
        if (!call) return;
        event.preventDefault();
        onCall(call);
      }}
    >
      {track}
      <h2 ref={question} tabIndex={-1} className="sr-only">
        Is {next.name} rated higher or lower than {previous.name}, who is rated {previous.rating}?
      </h2>
      <div className={styles.duel} key={next.id}>
        <RatingCard card={previous} rating={previous.rating} tone="known" />
        <span className={styles.vs} aria-hidden>
          VS
        </span>
        <RatingCard card={next} rating={reveal ? next.rating : null} tone={reveal ? (reveal.right ? "right" : "wrong") : "hidden"} />
      </div>
      <div className={styles.calls} role="group" aria-label="Your call">
        <button type="button" className={styles.call} data-call="higher" disabled={locked} aria-keyshortcuts="ArrowUp h" onClick={() => onCall("higher")}>
          <ArrowRightIcon size={20} aria-hidden />
          Higher
        </button>
        <button type="button" className={styles.call} data-call="lower" disabled={locked} aria-keyshortcuts="ArrowDown l" onClick={() => onCall("lower")}>
          <ArrowRightIcon size={20} aria-hidden />
          Lower
        </button>
      </div>
      <div className={styles.status} role="status" aria-atomic="true">
        {reveal ? (
          <RoundVerdict kind={reveal.right ? "correct" : "incorrect"}>
            {next.name} is rated {next.rating}
          </RoundVerdict>
        ) : null}
      </div>
    </div>
  );
}

function RatingCard({ card, rating, tone }: { card: PlayerCard; rating: number | null; tone: "known" | "hidden" | "right" | "wrong" }) {
  const portrait = portraitForCard(card);
  const shown = useCountUp(rating ?? undefined);
  return (
    <figure className={styles.card} data-tone={tone}>
      <div className={styles.portrait}>
        {portrait ? (
          // eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized webp portraits
          <img src={publicAsset(portrait)} alt="" loading="eager" decoding="async" />
        ) : (
          <Monogram name={card.name} accent="var(--arena-accent)" size={72} />
        )}
        <span className={styles.rating} aria-label={rating === null ? "Rating hidden" : `Rated ${rating}`}>
          {rating === null ? "?" : shown}
        </span>
      </div>
      <figcaption>
        <strong>{card.name}</strong>
        <span>
          {card.position} · {card.countryCode}
        </span>
      </figcaption>
    </figure>
  );
}
