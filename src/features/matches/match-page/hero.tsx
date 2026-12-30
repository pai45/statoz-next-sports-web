"use client";

import { useRouter } from "next/navigation";
import type { ReactNode, RefObject } from "react";

import type { MatchDetailScoreboard, SportMatch } from "@/domain/matches";
import { matchDemoAnchor } from "@/mocks/matches/anchor";

import { TeamBadge } from "../components/team-badge";
import { useBrowserTimeZone } from "../use-browser-time-zone";
import { leagueName } from "./labels";
import { Back } from "./parts";
import s from "./match-page.module.css";

type Side = "home" | "away";

/** Kick-off in the reader's own time, the way the match cards show it. */
export function useKickoff(match: Pick<SportMatch, "kickoff" | "playedAt" | "status">): { time: string; day: string | null } {
  const timeZone = useBrowserTimeZone();
  const format = (iso: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { ...options, timeZone }).format(new Date(iso));
  const when = match.playedAt ?? match.kickoff;
  const day = (iso: string) => format(iso, { weekday: "short", day: "numeric", month: "short" });
  const daysAhead = (count: number) => day(new Date(Date.parse(matchDemoAnchor) + count * 86_400_000).toISOString());
  return {
    time: format(match.kickoff, { hour: "2-digit", minute: "2-digit", hour12: false }),
    day: match.status === "live" ? null : match.status === "finished" ? day(when) : day(when) === daysAhead(0) ? "Today" : day(when) === daysAhead(1) ? "Tomorrow" : day(when),
  };
}

/** The same in as few words as it takes: today needs only its time, the week ahead only its weekday. */
export function useStart(kickoff: string): string {
  const { time, day } = useKickoff({ kickoff, status: "scheduled" });
  if (!day || day === "Today") return time;
  if (Date.parse(kickoff) - Date.parse(matchDemoAnchor) > 6 * 86_400_000) return day;
  return `${day.split(/[ ,]/)[0]} ${time}`;
}

type HeroProps = {
  match: SportMatch;
  /** The league, and the day when it is not today's live match. */
  scoreboard: MatchDetailScoreboard;
  innerRef: RefObject<HTMLElement | null>;
  /** What stands between the sides once the match is on: the score, or both innings. */
  score: ReactNode;
  /** What is said under it: the minute, the clock, what is still needed. */
  status: ReactNode;
  /** The match's own graph. */
  children?: ReactNode;
};

/** The way back, the league and the day. */
export function HeroTop({ league, day }: { league: string; day: string | null }) {
  const router = useRouter();
  return (
    <div className={s.meta}>
      <button type="button" className={s.back} aria-label="Go back" onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}><Back /></button>
      <p>{leagueName(league)}{day ? <> <span>{day}</span></> : null}</p>
    </div>
  );
}

/** Both sides with the score between them, over the match's own graph. What happened is told once, in the key moments. */
export function Hero({ match, scoreboard, innerRef, score, status, children }: HeroProps) {
  const kickoff = useKickoff(match);
  const before = match.status === "scheduled";
  return (
    <header ref={innerRef} className={s.hero}>
      <HeroTop league={scoreboard.intel.competition} day={kickoff.day} />
      <div className={s.score}>
        <Team match={match} side="home" />
        <div className={s.figures}>
          {before ? <strong className={s.kick} aria-label={`Starts at ${kickoff.time}`}><time dateTime={match.kickoff}>{kickoff.time}</time></strong> : score}
          {before ? null : <span className={s.status}>{match.status === "live" ? <i /> : null}{status}</span>}
        </div>
        <Team match={match} side="away" />
      </div>
      {before ? null : children}
    </header>
  );
}

function Team({ match, side }: { match: SportMatch; side: Side }) {
  return <div className={s.team} data-side={side}><span className={s.crest}><TeamBadge team={match[side]} size={64} /></span><h2>{match[side].name}</h2></div>;
}

/** Two plain numbers, the losing one dimmed once it is over. */
export function Score({ match }: { match: SportMatch }) {
  const behind = (side: Side) => match.status === "finished" && Number(match[`${side}Score`]) < Number(match[side === "home" ? "awayScore" : "homeScore"]);
  return (
    <strong className={s.goals} data-long={Math.max(Number(match.homeScore), Number(match.awayScore)) > 99 || undefined} aria-label={`${match.home.name} ${match.homeScore}, ${match.away.name} ${match.awayScore}`}>
      <span data-lost={behind("home") || undefined}>{match.homeScore}</span><i>–</i><span data-lost={behind("away") || undefined}>{match.awayScore}</span>
    </strong>
  );
}
