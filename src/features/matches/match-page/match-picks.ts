import type { SportMatch } from "@/domain/matches";
import { pickMarketsForMatch } from "@/mocks/picks";

/** This match's coin markets. A pick cannot be over before its match has started, whatever the feed says. */
export const picksFor = (match: SportMatch) => pickMarketsForMatch(match.id).filter((market) => match.status !== "scheduled" || market.status !== "settled");
