"use client";

import type { ReactNode } from "react";

import type { PickMarket } from "@/domain/predictions";
import type { Sport } from "@/domain/sports";
import { usePredictions } from "@/features/predictions/state/prediction-store";
import { useProfileIdentity } from "@/features/profile/state/profile-identity";
import { matchById } from "@/mocks/matches";
import { pickMarketById, pickMarkets } from "@/mocks/picks";

import { selectFeaturedPicks } from "../editorial-cycle";
import { Heading, Row, useOpenPredictions, usePickCovers } from "./feed-parts";
import { FeaturedPicks } from "./featured-picks";
import { MatchTicket } from "./match-ticket";
import { PredictionCover, SportQuizCover } from "./play-covers";
import { labelFor } from "./sport-hub-tabs";
import { SportIcon } from "./sport-icon";
import { useEditorialCycles } from "./use-editorial-cycles";
import s from "./home-feed.module.css";

type Cycle = ReturnType<typeof useEditorialCycles>[number];

/**
 * Trending: the picks everyone is on, then each sport in turn with its
 * matches, its picks and its games. Which cards show, and in which order, is
 * decided in `editorial-cycle.ts`, as in the phone app; this only arranges them.
 */
export function TrendingFeed() {
  const cycles = useEditorialCycles(useProfileIdentity(), usePredictions());
  const { cover, overlays } = usePickCovers();
  return (
    <div className={s.feed} data-testid="match-trending-feed">
      <FeaturedPicks heading={<Heading href="/picks">Trending picks</Heading>}>{selectFeaturedPicks(pickMarkets).map(cover)}</FeaturedPicks>
      {cycles.map((cycle) => <SportCards key={cycle.sport} cycle={cycle} cover={cover} />)}
      {overlays}
    </div>
  );
}

function SportCards({ cycle, cover }: { cycle: Cycle; cover: (market: PickMarket) => ReactNode }) {
  const sport = cycle.sport as Sport;
  const matches = [...cycle.matches, cycle.compact].flatMap((id) => (id && matchById(id)) || []);
  const markets = [...cycle.events, cycle.future].flatMap((id) => (id && pickMarketById(id)) || []);
  const predict = useOpenPredictions(cycle.missions.flatMap((id) => matchById(id) ?? []));
  return (
    <section aria-label={labelFor(sport)} data-sport={sport}>
      <Heading href={`/?tab=match&sport=${sport}`}><SportIcon sport={sport} size={26} aria-hidden />{labelFor(sport)}</Heading>
      <Row id={`trending:${sport}`} kind="matches">{matches.map((match) => <MatchTicket key={match.id} match={match} />)}</Row>
      <Row id={`trending:${sport}`} kind="picks">{markets.map(cover)}</Row>
      <Row id={`trending:${sport}`} kind="games">
        <SportQuizCover key="quiz" sport={sport} />
        {predict.map(({ match, quiz }) => <PredictionCover key={match.id} match={match} quiz={quiz} />)}
      </Row>
    </section>
  );
}
