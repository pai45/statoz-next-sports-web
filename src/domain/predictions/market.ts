import type { Sport } from "../sports";

export type PickMarketType = "match" | "event" | "future";
export type PickMarketStatus = "upcoming" | "live" | "closed" | "unresolved" | "settled" | "voided";
export type PickPositionStatus = "pending" | "live" | "unresolved" | "settleable" | "won" | "lost" | "voided";

export type PickOutcome = {
  id: string;
  label: string;
  /** Implied probability, 1..99 percent. */
  probabilityPercent: number;
  /** Outcome/team identity is data, not a design-system token. */
  color?: string;
  /** Change in percentage points since the previous tick. */
  delta?: number;
  /** Its crest, where the answer brings it along instead of being looked up. */
  crest?: PickCrest;
};

export type PickCrest = { code: string; color: string; secondaryColor: string; textColor: string };

export type PickPricePoint = { at: string; percentsByOutcome: Record<string, number> };

export type PickMarket = {
  id: string;
  sport: Sport;
  leagueId?: string;
  leagueLabel: string;
  question: string;
  type?: PickMarketType;
  status?: PickMarketStatus;
  outcomes: PickOutcome[];
  volumeOz: number;
  /** The most one answer can pay one player. It limits what you can stake and never cuts a win. */
  maxPayoutOz?: number;
  closesAt?: string;
  priceHistory?: PickPricePoint[];
  matchId?: string;
  contextTitle?: string;
  contextSubtitle?: string;
  homeLabel?: string;
  awayLabel?: string;
  homeScore?: string;
  awayScore?: string;
  liveLabel?: string;
  resultNote?: string;
  resolvedOutcomeId?: string;
  voidReason?: string;
  /** Compatibility field for existing trending surfaces. */
  resolved: boolean;
};

export type PickPosition = {
  id: string;
  marketId: string;
  marketQuestion: string;
  marketType: PickMarketType;
  leagueLabel: string;
  outcomeId: string;
  outcomeLabel: string;
  stakeOz: number;
  /** Older saved positions can combine multiple purchases at different odds. */
  shareCount?: number;
  averageProbabilityPercent: number;
  submittedAt: string;
  status: PickPositionStatus;
  resolvedAt?: string;
  payoutOz: number;
  resultNote?: string;
};

export function isValidProbability(probabilityPercent: number): boolean {
  return Number.isInteger(probabilityPercent) && probabilityPercent >= 1 && probabilityPercent <= 99;
}

export function isValidStake(input: { stakeOz: number; probabilityPercent: number; balanceOz: number }): boolean {
  return Number.isSafeInteger(input.stakeOz) && input.stakeOz > 0 && input.stakeOz <= input.balanceOz &&
    isValidProbability(input.probabilityPercent);
}

/** The return includes the stake. Round down once per bet to whole Oz. */
export function payoutForStake(stakeOz: number, probabilityPercent: number): number {
  return isValidProbability(probabilityPercent) && Number.isSafeInteger(stakeOz) && stakeOz > 0
    ? Math.floor(stakeOz * 100 / probabilityPercent) : 0;
}

export function positionMaxPayout(position: PickPosition): number {
  return position.shareCount == null
    ? payoutForStake(position.stakeOz, position.averageProbabilityPercent)
    : Math.max(0, Math.floor(position.shareCount)) * 100;
}

export function positionIsFinal(position: PickPosition): boolean {
  return position.status === "won" || position.status === "lost" || position.status === "voided";
}
export function marketCanBuy(market: PickMarket): boolean { return market.status === "upcoming" || market.status === "live"; }
export function marketResultKnown(market: PickMarket): boolean { return market.status === "settled" || market.status === "voided"; }
export function outcomeFor(market: PickMarket, outcomeId: string): PickOutcome | undefined {
  return market.outcomes.find((outcome) => outcome.id === outcomeId);
}

/** The most coins an answer still takes from you: what it pays, your open bets on it included, stays within the pick's limit. */
export function stakeLimit(market: PickMarket, outcome: PickOutcome, positions: PickPosition[] = []): number {
  if (market.maxPayoutOz == null) return Number.MAX_SAFE_INTEGER;
  const yours = positions.filter((position) => position.marketId === market.id && position.outcomeId === outcome.id && !positionIsFinal(position));
  const room = market.maxPayoutOz - yours.reduce((sum, position) => sum + positionMaxPayout(position), 0);
  // The last whole stake before the payout, rounded down, would pass the room there is.
  return Math.max(0, Math.ceil((room + 1) * outcome.probabilityPercent / 100) - 1);
}

/** A ticket has room for four answers. */
export const ticketRoom = 4;

/**
 * The answers a ticket shows. With more than it has room for, an open pick shows
 * the likeliest three and, as the fourth, the one asked for or else the one you
 * backed; without either, that place is the way to the `others`. Once it is over
 * the answer that came in and yours stand before the rest.
 */
export function ticketAnswers(market: PickMarket, positions: PickPosition[] = [], asked = ""): { shown: PickOutcome[]; others: PickOutcome[] } {
  if (market.outcomes.length <= ticketRoom) return { shown: market.outcomes, others: [] };
  const ranked = market.outcomes.toSorted((a, b) => b.probabilityPercent - a.probabilityPercent);
  const yours = positions.map((position) => position.outcomeId);
  if (!marketCanBuy(market)) {
    const first = [market.resolvedOutcomeId, ...yours].flatMap((id) => ranked.find((outcome) => outcome.id === id) ?? []);
    const kept = [...new Set([...first, ...ranked])].slice(0, ticketRoom);
    return { shown: ranked.filter((outcome) => kept.includes(outcome)), others: [] };
  }
  const others = ranked.slice(ticketRoom - 1);
  const fourth = [asked, ...yours].flatMap((id) => others.find((outcome) => outcome.id === id) ?? [])[0];
  return { shown: [...ranked.slice(0, ticketRoom - 1), ...(fourth ? [fourth] : [])], others };
}

export function leadingOutcome(market: PickMarket): PickOutcome {
  return market.outcomes.reduce((leader, outcome) => outcome.probabilityPercent > leader.probabilityPercent ? outcome : leader);
}
export function latestDeltaFor(market: PickMarket, outcomeId: string): number | undefined {
  if (market.priceHistory && market.priceHistory.length >= 2) {
    const latest = market.priceHistory.at(-1)?.percentsByOutcome[outcomeId];
    const previous = market.priceHistory.at(-2)?.percentsByOutcome[outcomeId];
    if (latest !== undefined && previous !== undefined) return latest - previous;
  }
  return outcomeFor(market, outcomeId)?.delta;
}

export const HOT_DELTA_THRESHOLD = 5;
export function isHot(market: PickMarket): boolean {
  const delta = latestDeltaFor(market, leadingOutcome(market).id);
  return delta !== undefined && Math.abs(delta) >= HOT_DELTA_THRESHOLD && !market.resolved;
}
