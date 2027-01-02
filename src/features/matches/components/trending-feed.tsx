"use client";

import type { ReactNode } from "react";

import type { PickMarketType } from "@/domain/predictions";
import { matchSportOrder } from "@/domain/sports";
import { setTypeFilter } from "@/features/picks/state/picks-store";
import { matchById } from "@/mocks/matches";
import { pickMarketById } from "@/mocks/picks";
import { useEntrance } from "@/shared/hooks";

import { Band, Heading, Row, useOpenPredictions, usePickCovers, useSealedResults } from "./feed-parts";
import { MatchTicket } from "./match-ticket";
import { PredictionCover, SportQuizCover } from "./play-covers";
import { Rail } from "./rail";
import { useTrending } from "./use-trending";
import s from "./home-feed.module.css";

/**
 * Trending, section by section as on web.statoz.in: every kind of card has a
 * place of its own, with all the sports in it. What each section holds is
 * decided in `trending.ts`; this only arranges it. An empty section is left out.
 */
export function TrendingFeed() {
  const trending = useTrending();
  const { cover, waiting, overlays } = usePickCovers();
  const sealed = useSealedResults();
  const quizzes = useOpenPredictions(trending.quizzes.flatMap((id) => matchById(id) ?? []));
  const picks = (ids: string[]) => ids.flatMap((id) => pickMarketById(id) ?? []).map(cover);
  // A result still to be revealed has its ticket at the top, and only there.
  const tickets = (ids: string[]) => ids.flatMap((id) => matchById(id) ?? []).filter((match) => !sealed.includes(match)).map((match) => <MatchTicket key={match.id} match={match} />);
  return (
    <div className={s.feed} data-enter={useEntrance()} data-testid="match-trending-feed">
      <Rail id="picks" title="Trending Picks" noun="pick" heading={<AllPicks of="all">Trending Picks</AllPicks>}>{picks(trending.picks)}</Rail>
      <Rail id="results" title="Reveal Results" noun="result" heading={<Heading>Reveal Results</Heading>}>{[...sealed.map((match) => <MatchTicket key={match.id} match={match} upright />), ...waiting.map(cover)]}</Rail>
      <Section title="Trending Matches" kind="matches">{tickets(trending.matches)}</Section>
      <Rail id="futures" title="Trending Futures" noun="future" heading={<AllPicks of="future">Trending Futures</AllPicks>}>{picks(trending.futures)}</Rail>
      <Section title="Sports Quiz" href="/quiz" kind="sports">{matchSportOrder.map((sport) => <SportQuizCover key={sport} sport={sport} short />)}</Section>
      <Section title="More Matches" kind="matches">{tickets(trending.more)}</Section>
      <Section title="Trending Races" href="/?tab=match&sport=motorsport" kind="matches">{tickets(trending.races)}</Section>
      <Section title="Trending Quizzes" kind="quizzes">{quizzes.map(({ match, quiz }) => <PredictionCover key={match.id} match={match} quiz={quiz} />)}</Section>
      <Section title="Trending Events" heading={<AllPicks of="event">Trending Events</AllPicks>} kind="picks">{picks(trending.events)}</Section>
      <Rail id="predictions" title="Trending Predictions" noun="pick" heading={<AllPicks of="match">Trending Predictions</AllPicks>}>{picks(trending.predictions)}</Rail>
      {overlays}
    </div>
  );
}

function Section({ title, href, heading = <Heading href={href}>{title}</Heading>, kind, children }: { title: string; href?: string; heading?: ReactNode; kind: Parameters<typeof Row>[0]["kind"]; children: ReactNode[] }) {
  return children.length ? <Band id={`trending:${title}`} label={title}>{heading}<Row kind={kind}>{children}</Row></Band> : null;
}

/** A heading that opens All Picks on the kind of pick it stands over. */
const AllPicks = ({ of, children }: { of: PickMarketType | "all"; children: ReactNode }) => <Heading href="/picks" onOpen={() => setTypeFilter(of)}>{children}</Heading>;
