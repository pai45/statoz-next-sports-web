"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";

import { predictionFor, usePredictions } from "@/features/predictions/state/prediction-store";
import { useProfileIdentity } from "@/features/profile/state/profile-identity";
import { matchById, motorsportWeekendFor, sportFixtures } from "@/mocks/matches";
import { pickMarketById, pickMarkets } from "@/mocks/picks";

import { selectTrending, trendingSections, type Trending } from "../trending";
import { freeQuiz } from "./feed-parts";
import { useFollows } from "./use-follows";

const cacheKey = "statoz.next.sports-web.trending.v1";
const never = () => () => {};

/**
 * What Trending shows, chosen once the player is known and kept for the visit:
 * coming back from a match, every card is where it was. The cards themselves
 * stay up to date; only their choice and order is held.
 */
export function useTrending(): Trending {
  const { followedLeagueIds } = useProfileIdentity();
  const predictions = usePredictions();
  const follows = useFollows();
  const hydrated = useSyncExternalStore(never, () => true, () => false);
  const trending = useMemo(() => {
    const kept = hydrated ? restore() : null;
    if (kept) return kept;
    const leagues = new Set(followedLeagueIds);
    const entered = new Set(Object.values(predictions.predictions).filter(({ status }) => status === "open").map(({ matchId }) => matchId));
    return selectTrending({
      fixtures: sportFixtures,
      markets: pickMarkets,
      yours: (match) => Number(follows(match)) * 4 + Number(leagues.has(match.leagueId)) * 2 + Number(entered.has(match.id)),
      weekendOf: (match) => motorsportWeekendFor(match)?.id ?? match.id,
      playable: (match) => { const quiz = freeQuiz(match); return quiz != null && !predictionFor(predictions, match.id, quiz.id); },
    });
    // Following a club or playing a quiz must not shuffle a page that is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);
  useEffect(() => {
    if (hydrated) try { sessionStorage.setItem(cacheKey, JSON.stringify(trending)); } catch { /* A private window simply chooses again. */ }
  }, [trending, hydrated]);
  return trending;
}

/** The choice made earlier in this visit, unless something in it is no longer there. */
function restore(): Trending | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(cacheKey) ?? "null") as Trending | null;
    const known = { picks: pickMarketById, matches: matchById, futures: pickMarketById, more: matchById, races: matchById, quizzes: matchById, events: pickMarketById, predictions: pickMarketById };
    return saved && trendingSections.every((section) => Array.isArray(saved[section]) && saved[section].every((id) => known[section](id))) ? saved : null;
  } catch {
    return null;
  }
}
