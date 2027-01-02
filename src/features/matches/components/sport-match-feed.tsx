"use client";

import { useMemo, useState } from "react";

import type { Sport } from "@/domain/sports";
import { ScoreStrip } from "@/features/scoreline/components/score-strip";
import { useEntrance } from "@/shared/hooks";

import { byLeague, dayTile, openingDay, sportDays, todayIn } from "../sport-days";
import { useBrowserTimeZone } from "../use-browser-time-zone";
import { Band, Heading, Row } from "./feed-parts";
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
  // Another day passes in from the side it lies on, as its tile does above.
  const entrance = useEntrance();
  const [shown, setShown] = useState({ key: day?.key, pass: undefined as "next" | "previous" | undefined });
  if (day && shown.key !== day.key) setShown({ key: day.key, pass: !shown.key || day.key > shown.key ? "next" : "previous" });
  return (
    <div className={s.feed} data-page="sport" data-enter={entrance} data-pass={shown.pass} data-testid={`match-${sport}-feed`}>
      {day ? <div className={s.days}><MatchDays days={days} today={today} current={day.key} onChoose={(key) => onChoose?.(key === opening?.key ? null : key)} /></div> : null}
      {sport === "football" && day ? <ScoreStrip matches={matches} day={day.key === opening?.key ? null : day.key} /> : null}
      {byLeague(matches, follows).map(({ league, matches: own }) => (
        <Band key={league.id} id={`${sport}:${league.id}`} label={league.name}>
          <Heading href={`/leagues/${league.id}`}>{league.name}</Heading>
          <Row key={id} kind="matches">{own.map((match) => <MatchTicket key={match.id} match={match} placed showActivity={false} />)}</Row>
        </Band>
      ))}
      <p className="sr-only" aria-live="polite">{day ? `${labelFor(sport)}, ${dayTile(day.key, today).full}` : ""}</p>
    </div>
  );
}
