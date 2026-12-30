"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { WhatshotIcon } from "@statoz/design-system/web";
import { outcomeFor, type PickMarket, type PickOutcome, type PickPosition } from "@/domain/predictions";
import { MarketOutcomeMark, hasMarketOutcomeMark } from "@/features/matches/components/market-outcome-mark";
import { Go, Oz, coverStyles as c } from "@/features/matches/match-page/covers";
import { css, markIcon } from "@/features/matches/match-page/parts";
import { holdFullScreenMoment, useFullScreenMoment, usePrefersReducedMotion } from "@/shared/hooks";

import { answerName, outcomeFill, pickHeading, pickSubject } from "../market-detail-presentation";
import type { BatchSettlement } from "../state/picks-store";
import { Lit, Swap, lookStyles as k, type SwapEnd } from "./pick-parts";
import type { PlacedPick } from "./pick-trading";
import o from "./pick-overlays.module.css";

/** What the pick is about, struck as a medal: a side's crest, or the mark that says how it went. */
const Medal = ({ children }: { children: ReactNode }) => <span className={o.medal} aria-hidden="true"><span>{children}</span></span>;
const Tick = () => <svg viewBox="0 0 24 24">{markIcon.right}</svg>;

function Streak({ wins }: { wins: number }) {
  return wins >= 2 ? <p className={o.streak}><WhatshotIcon size={17} aria-hidden="true" />{wins} in a row</p> : null;
}

/**
 * The beat after a pick is confirmed: the side you backed is struck in gold,
 * your coins are on it, and the moment clears itself. It is a confirmation,
 * not a decision, so nothing on it can be pressed.
 */
export function PickLockedOverlay({ placed, winStreak, onDone }: { placed: PlacedPick | null; winStreak: number; onDone: () => void }) {
  const reduced = usePrefersReducedMotion();
  useEffect(() => (placed ? holdFullScreenMoment() : undefined), [placed]);

  // The surface behind this keeps re-rendering; the beat runs on its own clock.
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });

  useEffect(() => {
    if (!placed) return;
    const task = window.setTimeout(() => done.current(), reduced ? 900 : 1850);
    return () => window.clearTimeout(task);
  }, [placed, reduced]);

  if (!placed) return null;
  const { market, outcome } = placed;
  return (
    <div className={`${k.look} ${o.moment} ${o.locked}`} role="status" aria-live="polite" style={css({ "--lamp": outcomeFill(outcome) })}>
      <Medal>{hasMarketOutcomeMark(market, outcome) ? <MarketOutcomeMark market={market} outcome={outcome} size={76} /> : <Tick />}</Medal>
      <strong className={k.lit}>Pick locked</strong>
      <p className={o.name}>{answerName(market, outcome)}</p>
      <Swap stake={placed.stakeOz} back={placed.maxPayoutOz} />
      <Streak wins={winStreak} />
    </div>
  );
}

export type PickRevealVerdict = "win" | "loss" | "voided" | "mixed";

export type PickRevealData = {
  /** What was asked, or how many picks this settles at once. */
  title: string;
  /** The side you backed, or how the batch went. */
  subtitle: string;
  verdict: PickRevealVerdict;
  stakeOz: number;
  payoutOz: number;
  winStreak: number;
  market?: PickMarket;
  outcome?: PickOutcome;
};

/** One settled position, as the reveal reads it. */
export function revealForPosition(position: PickPosition, market: PickMarket | undefined, winStreak: number): PickRevealData {
  const outcome = market && outcomeFor(market, position.outcomeId);
  return {
    title: market ? pickHeading(market) ?? pickSubject(market) : position.marketQuestion,
    subtitle: market && outcome ? answerName(market, outcome) : position.outcomeLabel,
    verdict: position.status === "won" ? "win" : position.status === "voided" ? "voided" : "loss",
    stakeOz: position.stakeOz,
    payoutOz: position.payoutOz,
    winStreak,
    market,
    outcome,
  };
}

/** A Claim All batch: one aggregate number, one cinematic. */
export function revealForBatch(result: BatchSettlement, winStreak: number): PickRevealData {
  const { settledCount, wonCount, refundedCount } = result;
  const lost = settledCount - wonCount - refundedCount;
  return {
    title: `${settledCount} ${settledCount === 1 ? "pick" : "picks"}`,
    subtitle: [wonCount && `${wonCount} won`, lost && `${lost} lost`, refundedCount && `${refundedCount} refunded`].filter(Boolean).join(" · "),
    verdict: wonCount === settledCount ? "win" : refundedCount === settledCount ? "voided" : lost === settledCount ? "loss" : "mixed",
    stakeOz: result.stakeOz,
    payoutOz: result.payoutOz,
    winStreak,
  };
}

const stamps: Record<PickRevealVerdict, { said: string; lamp: string; end?: SwapEnd }> = {
  win: { said: "You won", lamp: "#7dff6a", end: "won" },
  loss: { said: "Lost", lamp: "#ff4d4d", end: "lost" },
  voided: { said: "Refunded", lamp: "#8fa3c4", end: "refunded" },
  mixed: { said: "Settled", lamp: "#fdc700" },
};

/**
 * Finding out: the pick you made, then the verdict in lights, then your coins.
 * One tap skips to the end and the next closes it. The coins are credited
 * before this ever shows, so skipping it costs nothing.
 */
export function PickSettlementReveal({ data, onClose }: { data: PickRevealData | null; onClose: () => void }) {
  // The body only exists while there is a result, so each reveal starts its
  // beats from the top without an effect resetting anything.
  return data ? <RevealBody data={data} onClose={onClose} /> : null;
}

function RevealBody({ data, onClose }: { data: PickRevealData; onClose: () => void }) {
  const reduced = usePrefersReducedMotion();
  useFullScreenMoment();
  const [skipped, setSkipped] = useState(false);
  const still = reduced || skipped;
  const next = () => (still ? onClose() : setSkipped(true));
  const { said, lamp, end } = stamps[data.verdict];
  const { market, outcome } = data;
  const crest = market && outcome && hasMarketOutcomeMark(market, outcome);
  const mark = data.verdict === "win" ? markIcon.right : data.verdict === "loss" ? markIcon.wrong : null;

  return (
    <div className={`${k.look} ${o.moment} ${o.reveal}`} data-verdict={data.verdict} data-still={still || undefined} style={css({ "--lamp": lamp })} role="dialog" aria-modal="true" aria-label={`${said}: ${data.title}, ${data.subtitle}`} onClick={next} onKeyDown={(event) => { if (event.key === "Escape") onClose(); }}>
      <p className={o.asked}>{data.title}</p>
      <Medal>{crest ? <MarketOutcomeMark market={market} outcome={outcome} size={76} /> : mark ? <svg viewBox="0 0 24 24">{mark}</svg> : <Oz />}</Medal>
      <p className={o.name}>{data.subtitle}</p>
      <strong className={k.lit}><Lit>{said}</Lit></strong>
      <div className={o.coins}><Swap stake={data.stakeOz} back={data.payoutOz} end={end} /></div>
      {data.verdict === "loss" ? null : <Streak wins={data.winStreak} />}
      <button type="button" autoFocus className={c.play}><Go>Continue</Go></button>
    </div>
  );
}
