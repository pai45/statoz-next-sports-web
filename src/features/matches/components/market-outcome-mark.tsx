import type { PickMarket, PickOutcome } from "@/domain/predictions";
import { drawTeamsForMarket, isDrawOutcome, teamForMarketOutcome } from "../market-team";
import { DrawBadge, TeamBadge } from "./team-badge";

/** Whether an outcome gets a crest: a named team, or a draw between two. */
export function hasMarketOutcomeMark(market: PickMarket, outcome: PickOutcome): boolean {
  return isDrawOutcome(market, outcome) || teamForMarketOutcome(market, outcome) != null;
}

export function MarketOutcomeMark({ market, outcome, size = 28 }: { market: PickMarket; outcome: PickOutcome; size?: number }) {
  if (isDrawOutcome(market, outcome)) return <DrawBadge teams={drawTeamsForMarket(market)} sport={market.sport} color={outcome.color} size={size} />;
  const team = teamForMarketOutcome(market, outcome);
  return team ? <TeamBadge team={team} size={size} /> : null;
}
