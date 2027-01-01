"use client";

import { useMemo } from "react";

import type { Sport } from "@/domain/sports";

import { byLeague, dayTile, openingDay, sportDays, todayIn } from "../sport-days";
import { useBrowserTimeZone } from "../use-browser-time-zone";
import { Heading, Row } from "./feed-parts";
import { MatchDays } from "./match-days";
import { MatchTicket } from "./match-ticket";
import { labelFor } from "./sport-hub-tabs";
import { useFollows } from "./use-follows";
import s from "./home-feed.module.css";

export type SportMatchFeedProps = {
  sport: Sport;
  /** The day asked for, as 2026-08-26. Without one, or on a day this sport has nothing, the page opens on its own day. */
  chosen?: string | null;
  /** null is the day the page opens on. */
  onChoose?: (day: string | null) => void;
};

/** One sport's matches by day and league. */
export function SportMatchFeed({ sport, chosen = null, onChoose }: SportMatchFeedProps) {
  const timeZone = useBrowserTimeZone();
  const today = todayIn(timeZone);
  const days = useMemo(() => sportDays(sport, timeZone), [sport, timeZone]);
  const opening = openingDay(days, today);
  const day = days.find(({ key }) => key === chosen) ?? opening;
  const follows = useFollows();
  const matches = day?.matches ?? [], id = `${sport}:${day?.key}`;
  return (
    <div className={s.feed} data-page="sport" data-testid={`match-${sport}-feed`}>
      {day ? <div className={s.days}><MatchDays days={days} today={today} current={day.key} onChoose={(key) => onChoose?.(key === opening?.key ? null : key)} /></div> : null}
      {byLeague(matches, follows).map(({ league, matches: own }) => (
        <section key={league.id} aria-label={league.name}>
          <Heading href={`/leagues/${league.id}`}>{league.name}</Heading>
          <Row key={id} id={`${id}:${league.id}`} kind="matches">{own.map((match) => <MatchTicket key={match.id} match={match} placed showActivity={false} />)}</Row>
        </section>
      ))}
      <p className="sr-only" aria-live="polite">{day ? `${labelFor(sport)}, ${dayTile(day.key, today).full}` : ""}</p>
    </div>
  );
}
