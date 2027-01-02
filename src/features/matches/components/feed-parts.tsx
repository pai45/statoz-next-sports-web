"use client";

import Link from "next/link";
import { Children, isValidElement, type CSSProperties, type ReactNode } from "react";

import type { SportMatch, SportTeam } from "@/domain/matches";
import { isScoreline, type PickMarket } from "@/domain/predictions";
import { useAuthSession } from "@/features/auth";
import { usePickTrading } from "@/features/picks/components/pick-trading";
import { selectClaimable, selectPositionsForMarket, usePicks } from "@/features/picks/state/picks-store";
import { predictionFor, usePredictions } from "@/features/predictions/state/prediction-store";
import { matchById, quizForMatch, quizzesForMatch } from "@/mocks/matches";
import { pickMarketById } from "@/mocks/picks";
import { useLateEntrance } from "@/shared/hooks";

import { useEditorialEntrance } from "../editorial-entrance";
import { selectPersonalPredictions } from "../editorial-personal-predictions";
import { PickCover } from "../match-page/picks";
import { pickAbout } from "../pick-titles";
import s from "./home-feed.module.css";

/* What Trending and the sport pages are both laid out with. */

/** A heading in lights. It is also the way to the rest of what stands under it, where there is more. */
export const Heading = ({ href, onOpen, children }: { href?: string; onOpen?: () => void; children: ReactNode }) => (
  <h2 className={s.heading}>{href ? <Link href={href} onClick={onOpen}>{children}<i aria-hidden="true" /></Link> : children}</h2>
);

/** A heading and what stands under it, dealt together: with the page, or once it is scrolled to. */
export const Band = ({ id, label, children }: { /** What it is, so that it waits to be scrolled to only once. */ id: string; label: string; children: ReactNode }) => <section ref={useLateEntrance(id)} aria-label={label}>{children}</section>;

/** A card's place in its line, for the order they are dealt in. */
export const dealt = (index: number) => ({ "--i": Math.min(index, 7) }) as CSSProperties;

/** One line of cards. A short line stands in the middle. On a page that makes no entrance of its own, an `id` brings the line in as it comes into view. */
export function Row({ id, kind, children }: { id?: string; kind: "matches" | "picks" | "games" | "quizzes" | "sports"; children: ReactNode }) {
  const entrance = useEditorialEntrance(`${id}:${kind}`);
  const cards = Children.toArray(children).filter(isValidElement);
  return cards.length ? <ul ref={id ? entrance : undefined} className={s.row} data-kind={kind}>{cards.map((card, index) => <li key={card.key} style={dealt(index)}>{card}</li>)}</ul> : null;
}

/** Picks to buy and claim in place. Put `overlays` once on the page: the trade sheet and the win screen. */
export function usePickCovers(/** On a side's own page that side is one of the answers. */ team?: SportTeam) {
  const picks = usePicks();
  const { isAuthenticated } = useAuthSession();
  const { openTrade, claim, overlays } = usePickTrading();
  const yours = (market: PickMarket) => (isAuthenticated ? selectPositionsForMarket(picks, market.id) : []);
  return {
    /** Picks with a result of yours to collect. */
    waiting: isAuthenticated ? [...new Set(selectClaimable(picks).flatMap(({ marketId }) => pickMarketById(marketId) ?? []))] : [],
    cover: (market: PickMarket) => <PickCover key={market.id} market={market} team={team} about={pickAbout(market)} positions={yours(market)} onPick={openTrade} onClaim={claim} />,
    overlays,
  };
}

/** Finished matches with a result of yours that you have not opened yet, the latest you entered first. */
export function useSealedResults(): SportMatch[] {
  const { predictions } = usePredictions();
  const { isAuthenticated } = useAuthSession();
  if (!isAuthenticated) return [];
  return [...new Set(selectPersonalPredictions(Object.values(predictions), matchById, quizForMatch, (match) => match.sport !== "tennis").filter(({ reveal }) => reveal).map(({ match }) => match))];
}

/** The free quiz of a match: the one there is always something to win on. Scoreline is called on its own page. */
export const freeQuiz = (match: SportMatch) => quizzesForMatch(match).find((quiz) => quiz.entryFee === 0 && !isScoreline(quiz));

/** Of these matches, the ones whose free quiz you have not played yet. */
export function useOpenPredictions(matches: SportMatch[]) {
  const predictions = usePredictions();
  return matches.flatMap((match) => {
    const quiz = freeQuiz(match);
    return quiz && !predictionFor(predictions, match.id, quiz.id) ? [{ match, quiz }] : [];
  });
}
