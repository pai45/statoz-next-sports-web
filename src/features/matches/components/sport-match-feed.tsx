"use client";

import { useEffect, useMemo, useRef } from "react";

import type { Sport } from "@/domain/sports";

import { byLeague, dayTile, openingDay, picksForDay, sportDays, todayIn, type SportDay } from "../sport-days";
import { useBrowserTimeZone } from "../use-browser-time-zone";
import { Heading, Row, useOpenPredictions, usePickCovers, useSealedResults } from "./feed-parts";
import { MatchTicket } from "./match-ticket";
import { PredictionCover, SportQuizCover } from "./play-covers";
import { labelFor } from "./sport-hub-tabs";
import { useFollows } from "./use-follows";
import s from "./home-feed.module.css";

/** With the sport's own quiz, a row of three. */
const mostPredictions = 2;

export type SportMatchFeedProps = {
  sport: Sport;
  /** The day asked for, as 2026-08-26. Without one, or on a day this sport has nothing, the page opens on its own day. */
  chosen?: string | null;
  /** null is the day the page opens on. */
  onChoose?: (day: string | null) => void;
};

/** One sport, a day at a time: its matches league by league, then the day's picks and games. */
export function SportMatchFeed({ sport, chosen = null, onChoose }: SportMatchFeedProps) {
  const timeZone = useBrowserTimeZone();
  const today = todayIn(timeZone);
  const days = useMemo(() => sportDays(sport, timeZone), [sport, timeZone]);
  const opening = openingDay(days, today);
  const day = days.find(({ key }) => key === chosen) ?? opening;
  const follows = useFollows();
  const sealed = useSealedResults(sport).filter((match) => !day?.matches.includes(match));
  const { cover, yours, overlays } = usePickCovers();
  const predict = useOpenPredictions(day?.matches.filter(({ status }) => status === "scheduled") ?? []).slice(0, mostPredictions);
  const matches = day?.matches ?? [], id = `${sport}:${day?.key}`;
  const picks = picksForDay({ sport, matches, isToday: day?.key === today, holds: (market) => yours(market).length > 0 });
  return (
    <div className={s.feed} data-page="sport" data-testid={`match-${sport}-feed`}>
      {day ? <Days days={days} today={today} current={day.key} onChoose={(key) => onChoose?.(key === opening?.key ? null : key)} /> : null}
      {byLeague(matches, follows).map(({ league, matches: own }) => (
        <section key={league.id} aria-label={league.name}>
          <Heading href={`/leagues/${league.id}`}>{league.name}</Heading>
          <Row key={id} id={`${id}:${league.id}`} kind="matches">{own.map((match) => <MatchTicket key={match.id} match={match} placed />)}</Row>
        </section>
      ))}
      {sealed.length ? (
        <section aria-label="Your results">
          <Heading>Your results</Heading>
          <Row id={`${sport}:sealed`} kind="matches">{sealed.map((match) => <MatchTicket key={match.id} match={match} />)}</Row>
        </section>
      ) : null}
      <section aria-label="Picks and games">
        {picks.length ? <Heading href="/picks">Picks</Heading> : null}
        <Row key={`${id}:picks`} id={id} kind="picks">{picks.map(cover)}</Row>
        <Row key={`${id}:games`} id={id} kind="games">
          <SportQuizCover key="quiz" sport={sport} />
          {predict.map(({ match, quiz }) => <PredictionCover key={match.id} match={match} quiz={quiz} />)}
        </Row>
      </section>
      {overlays}
      <p className="sr-only" aria-live="polite">{day ? `${labelFor(sport)}, ${dayTile(day.key, today).full}` : ""}</p>
    </div>
  );
}

/** Every day there is something on, as tiles. A red light is a match on right now. */
function Days({ days, today, current, onChoose }: { days: SportDay[]; today: string; current: string; onChoose: (day: string) => void }) {
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = strip.current, tile = node?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (node && tile) node.scrollLeft = tile.offsetLeft - (node.clientWidth - tile.clientWidth) / 2;
  }, [current]);
  return (
    <div ref={strip} className={s.days} role="group" aria-label="Day">
      {days.map(({ key, live, matches }) => {
        const { over, date, full } = dayTile(key, today);
        return (
          <button key={key} type="button" aria-pressed={key === current} data-live={live || undefined} onClick={() => onChoose(key)}
            aria-label={`${full}: ${matches.length} ${matches.length === 1 ? "match" : "matches"}${live ? ", live now" : ""}`}>
            <span>{over}</span><b>{date}</b>
          </button>
        );
      })}
    </div>
  );
}
