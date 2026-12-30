"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import type { SportMatch } from "@/domain/matches";
import type { Sport } from "@/domain/sports";
import { useAuthSession } from "@/features/auth";
import { usePredictions } from "@/features/predictions/state/prediction-store";
import { useProfileIdentity } from "@/features/profile/state/profile-identity";
import { matchById, quizForMatch } from "@/mocks/matches";
import { followableLeagues } from "@/mocks/onboarding";

import { selectPersonalPredictions } from "../editorial-personal-predictions";
import { byLeague, dayTile, openingDay, picksForDay, sportDays, todayIn, type SportDay } from "../sport-days";
import { useBrowserTimeZone } from "../use-browser-time-zone";
import { Heading, Row, useOpenPredictions, usePickCovers } from "./feed-parts";
import { MatchTicket } from "./match-ticket";
import { PredictionCover, SportQuizCover } from "./play-covers";
import { labelFor } from "./sport-hub-tabs";
import s from "./home-feed.module.css";

/** With the sport's own quiz, a row of three. */
const mostPredictions = 2;

/** One sport, a day at a time: its matches league by league, then the day's picks and games. */
export function SportMatchFeed({ sport }: { sport: Sport }) {
  const timeZone = useBrowserTimeZone();
  const today = todayIn(timeZone);
  const days = useMemo(() => sportDays(sport, timeZone), [sport, timeZone]);
  const [chosen, setChosen] = useState<string | null>(null);
  const day = days.find(({ key }) => key === chosen) ?? openingDay(days, today);
  const follows = useFollows(sport);
  const sealed = useSealedResults(sport).filter((match) => !day?.matches.includes(match));
  const { cover, yours, overlays } = usePickCovers();
  const predict = useOpenPredictions(day?.matches.filter(({ status }) => status === "scheduled") ?? []).slice(0, mostPredictions);
  const matches = day?.matches ?? [], id = `${sport}:${day?.key}`;
  const picks = picksForDay({ sport, matches, isToday: day?.key === today, holds: (market) => yours(market).length > 0 });
  return (
    <div className={s.feed} data-page="sport" data-testid={`match-${sport}-feed`}>
      {day ? <Days days={days} today={today} current={day.key} onChoose={setChosen} /> : null}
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
      <p className="sr-only" aria-live="polite">{chosen && day ? `${labelFor(sport)}, ${dayTile(day.key, today).full}` : ""}</p>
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

const plain = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "");

/** Whether a club you follow is playing. Feeds write names their own way, so either one may hold the other. */
function useFollows(sport: Sport): (match: SportMatch) => boolean {
  const { favoriteTeams } = useProfileIdentity();
  const clubs = followableLeagues.filter((league) => league.sport === sport).flatMap((league) => league.teams.filter(({ id }) => id === favoriteTeams[league.id])).map(({ name, shortName }) => ({ name: plain(name), code: plain(shortName) }));
  return ({ home, away }) => clubs.some(({ name, code }) => [home, away].some((team) => {
    const other = plain(team.name);
    return other.includes(name) || name.includes(other) || plain(team.shortName) === code;
  }));
}

/** Matches whose result you have not opened yet, on whatever day they were. */
function useSealedResults(sport: Sport): SportMatch[] {
  const { predictions } = usePredictions();
  const { isAuthenticated } = useAuthSession();
  if (!isAuthenticated) return [];
  return [...new Set(selectPersonalPredictions(Object.values(predictions), matchById, quizForMatch, (match) => match.sport === sport).filter(({ reveal }) => reveal).map(({ match }) => match))];
}
