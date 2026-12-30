"use client";

import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { outcomeFor, type PickMarket, type PickOutcome, type PickPosition } from "@/domain/predictions";
import { useRequireAuth } from "@/features/auth";
import { pickMarketById } from "@/mocks/picks";

import type { PickTradeSuccess } from "../order";
import {
  readPicks,
  selectWinStreak,
  settleAllClaimable,
  settlePosition,
  usePicks,
} from "../state/picks-store";
import {
  PickLockedOverlay,
  PickSettlementReveal,
  revealForBatch,
  revealForPosition,
  type PickRevealData,
} from "./pick-overlays";
import { PickTradeSheet } from "./pick-trade-sheet";

/** What was just backed, and on which pick, so the moment after can show its side. */
export type PlacedPick = PickTradeSuccess & { market: PickMarket; outcome: PickOutcome };

/**
 * Buying and claiming, wired once.
 *
 * Every pick surface — the hub, a fixture's PICKS tab, a market's own page —
 * runs the same three beats: the ticket sheet, the lock confirmation, and the
 * settlement cinematic. They share this rather than each keeping their own
 * copy, which is how the app shares `showPickTradeSheet`.
 */
export function usePickTrading(): {
  openTrade: (market: PickMarket, outcomeId: string) => void;
  claim: (position: PickPosition) => void;
  claimAll: () => void;
  onPlaced: (placed: PlacedPick) => void;
  overlays: ReactNode;
} {
  const requireAuth = useRequireAuth();
  const picks = usePicks();
  const [trade, setTrade] = useState<{ market: PickMarket; outcome: PickOutcome } | null>(null);
  const [locked, setLocked] = useState<PlacedPick | null>(null);
  const [reveal, setReveal] = useState<PickRevealData | null>(null);

  function openTrade(market: PickMarket, outcomeId: string): void {
    const outcome = outcomeFor(market, outcomeId);
    if (outcome) setTrade({ market, outcome });
  }

  function claim(position: PickPosition): void {
    if (!requireAuth({ intent: "claim a pick", message: "Log in to claim your pick result." })) return;
    const settled = settlePosition(position.id);
    // The coins land before the cinematic, so skipping it costs nothing.
    if (settled) setReveal(revealForPosition(settled, pickMarketById(settled.marketId), selectWinStreak(readPicks())));
  }

  function claimAll(): void {
    if (!requireAuth({ intent: "claim your picks", message: "Log in to claim your results." })) return;
    const result = settleAllClaimable();
    if (result.settledCount > 0) setReveal(revealForBatch(result, selectWinStreak(readPicks())));
  }

  function onPlaced(placed: PlacedPick): void {
    setTrade(null);
    setLocked(placed);
  }

  // A page can be a layer of its own, under the top bar, and these have to cover both.
  const overlays = typeof document === "undefined" ? null : createPortal(
    <>
      <PickTradeSheet trade={trade} onClose={() => setTrade(null)} onPlaced={onPlaced} />
      <PickLockedOverlay placed={locked} winStreak={selectWinStreak(picks)} onDone={() => setLocked(null)} />
      <PickSettlementReveal data={reveal} onClose={() => setReveal(null)} />
    </>,
    document.body,
  );

  return { openTrade, claim, claimAll, onPlaced, overlays };
}
