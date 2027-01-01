import {
  isValidStake, marketCanBuy, payoutForStake, stakeLimit,
  type PickMarket, type PickOutcome, type PickPosition,
} from "@/domain/predictions";
import { formatInt } from "@/shared/utils";
import type { PlacePickResult } from "./state/picks-store";

export type PickTradeSuccess = { outcomeLabel: string; stakeOz: number; maxPayoutOz: number };

/** `positions` are your bets on this pick, for one that pays only so much. */
export function quotePickOrder(market: PickMarket, outcome: PickOutcome, stakeOz: number, balanceOz: number, positions: PickPosition[] = []) {
  const price = outcome.probabilityPercent, limit = stakeLimit(market, outcome, positions);
  const most = market.maxPayoutOz == null ? "" : `This pick pays ${formatInt(market.maxPayoutOz)} Oz at most`;
  const maxPayoutOz = payoutForStake(stakeOz, price);
  let error: string | null = null;
  if (!marketCanBuy(market)) error = "This market is closed for new picks.";
  else if (balanceOz < 1) error = "Not enough Oz to place a bet.";
  else if (stakeOz > limit && limit < balanceOz) error = limit ? `${most}. Stake up to ${formatInt(limit)}.` : `${most}, and your bets on it already reach that.`;
  else if (stakeOz > balanceOz) error = "Your stake exceeds your available balance.";
  else if (!isValidStake({ stakeOz, probabilityPercent: price, balanceOz })) error = "Enter a whole amount of at least 1 Oz.";
  return {
    maxPayoutOz, profitOz: maxPayoutOz > 0 ? maxPayoutOz - stakeOz : 0,
    balanceAfter: Math.max(0, balanceOz - stakeOz), error,
    maxStake: Math.min(balanceOz, limit),
    /** Why there is no going higher, when it is not your balance. */
    note: !error && stakeOz === limit && limit < balanceOz ? `${most}.` : null,
  };
}

export function placementError(reason: Exclude<PlacePickResult, { ok: true }>["reason"]): string {
  if (reason === "insufficient") return "Your balance changed. Lower your stake and try again.";
  if (reason === "closed") return "This market has closed. Your pick was not placed.";
  if (reason === "limit") return "Your bets on this one have reached what it can pay.";
  if (reason === "stake") return "Check your stake and try again.";
  return "This outcome is no longer available. Please choose another pick.";
}

/** Blocks a second click before React can repaint; successful orders stay latched until edited. */
export function createPickOrderSubmission() {
  let locked = false;
  return {
    reset() { locked = false; },
    submit(input: { market: PickMarket; outcome: PickOutcome; stakeOz: number; balanceOz: number; positions?: PickPosition[] }, services: {
      authorize: () => boolean;
      place: (input: { marketId: string; outcomeId: string; stakeOz: number }) => PlacePickResult;
    }): { success?: PickTradeSuccess; error?: string } {
      if (locked) return {};
      locked = true;
      try {
        const quote = quotePickOrder(input.market, input.outcome, input.stakeOz, input.balanceOz, input.positions);
        if (quote.error) { locked = false; return { error: quote.error }; }
        if (!services.authorize()) { locked = false; return {}; }
        const result = services.place({ marketId: input.market.id, outcomeId: input.outcome.id, stakeOz: input.stakeOz });
        if (!result.ok) { locked = false; return { error: placementError(result.reason) }; }
        return { success: { outcomeLabel: input.outcome.label, stakeOz: input.stakeOz, maxPayoutOz: quote.maxPayoutOz } };
      } catch {
        locked = false;
        return { error: "We couldn't place your pick. Check your ticket and balance before trying again." };
      }
    },
  };
}
