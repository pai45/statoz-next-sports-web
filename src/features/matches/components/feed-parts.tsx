"use client";

import Link from "next/link";
import { Children, isValidElement, type ReactNode } from "react";
import { createPortal } from "react-dom";

import type { SportMatch } from "@/domain/matches";
import type { PickMarket } from "@/domain/predictions";
import { useAuthSession } from "@/features/auth";
import { usePickTrading } from "@/features/picks/components/pick-trading";
import { selectPositionsForMarket, usePicks } from "@/features/picks/state/picks-store";
import { predictionFor, usePredictions } from "@/features/predictions/state/prediction-store";
import { quizzesForMatch } from "@/mocks/matches";

import { useEditorialEntrance } from "../editorial-entrance";
import { PickCover } from "../match-page/picks";
import { pickAbout } from "../pick-titles";
import s from "./home-feed.module.css";

/* What Trending and the sport pages are both laid out with. */

/** A heading in lights. It is also the way to the rest of what stands under it, where there is more. */
export const Heading = ({ href, children }: { href?: string; children: ReactNode }) => (
  <h2 className={s.heading}>{href ? <Link href={href}>{children}<i aria-hidden="true" /></Link> : children}</h2>
);

/** One line of cards, brought in as it comes into view. A short line stands in the middle. */
export function Row({ id, kind, children }: { /** What the line is, so that it comes in only once. */ id: string; kind: "matches" | "picks" | "games"; children: ReactNode }) {
  const entrance = useEditorialEntrance(`${id}:${kind}`);
  const cards = Children.toArray(children).filter(isValidElement);
  return cards.length ? <ul ref={entrance} className={s.row} data-kind={kind}>{cards.map((card) => <li key={card.key}>{card}</li>)}</ul> : null;
}

/** Picks to buy and claim in place. Put `overlays` once on the page: the trade sheet and the win screen. */
export function usePickCovers() {
  const picks = usePicks();
  const { isAuthenticated } = useAuthSession();
  const { openTrade, claim, overlays } = usePickTrading();
  const yours = (market: PickMarket) => (isAuthenticated ? selectPositionsForMarket(picks, market.id) : []);
  return {
    yours,
    cover: (market: PickMarket) => <PickCover key={market.id} market={market} about={pickAbout(market)} positions={yours(market)} onPick={openTrade} onClaim={claim} />,
    // The win screen has to cover the top bar too, so it stands outside the page's own layer.
    overlays: typeof document === "undefined" ? null : createPortal(overlays, document.body),
  };
}

/** Of these matches, the ones whose free quiz you have not played yet. */
export function useOpenPredictions(matches: SportMatch[]) {
  const predictions = usePredictions();
  return matches.flatMap((match) => {
    const quiz = quizzesForMatch(match).find(({ entryFee }) => entryFee === 0);
    return quiz && !predictionFor(predictions, match.id, quiz.id) ? [{ match, quiz }] : [];
  });
}
