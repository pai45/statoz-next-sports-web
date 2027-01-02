"use client";

import Link from "next/link";

import { LockIcon } from "@statoz/design-system/web";
import type { SportMatch } from "@/domain/matches";
import { ScoreAnswer } from "@/domain/predictions";
import { TeamBadge } from "@/features/matches/components/team-badge";
import t from "@/features/matches/components/match-ticket.module.css";
import { sideColors } from "@/features/matches/match-page/colors";
import { Go } from "@/features/matches/match-page/covers";
import { useKickoff } from "@/features/matches/match-page/hero";
import { Coin, css } from "@/features/matches/match-page/parts";
import { shortTeamName } from "@/features/matches/short-names";
import { lockCountdown } from "@/features/predictions/lock-countdown";

import { sayScore, shareOf, type ScoreCall } from "../calls";
import { Stepper, type TileTone } from "./score-tiles";
import s from "./scoreline.module.css";

/* The match ticket of the Matches tab, with a score to set on it or your call under it. */

/** The time it kicks off is all there is to know, until it is close: then the clock runs. */
const lastHourMs = 3_600_000;

const lights = (match: SportMatch, done: number) => { const { home, away } = sideColors({ match }); return css({ "--a": home, "--b": away, "--done": `${done}%` }); };
const versus = (match: SportMatch) => `${match.home.name} v ${match.away.name}`;
const Side = ({ match, side }: { match: SportMatch; side: "home" | "away" }) => <><TeamBadge team={match[side]} size={60} /><b>{shortTeamName(match.sport, match[side])}</b></>;

/** Still to kick off: the time gives way to two tiles. */
export function CallTicket({ call, score, left, onStep }: {
  call: ScoreCall;
  /** As it stands on the tiles, submitted or not. */
  score: number | null;
  left: number | null;
  onStep: (side: "home" | "away", by: 1 | -1) => void;
}) {
  const { match, called } = call;
  const closed = left != null && left <= 0, shown = closed ? called : score;
  const inn = called != null && shown === called;
  const { time } = useKickoff(match), soon = left != null && left < lastHourMs;
  const tone: TileTone = shown == null ? "empty" : inn ? "gold" : "set";
  const goals = shown == null ? null : ScoreAnswer.decode(shown);
  const side = (at: "home" | "away") => <Link href={`/matches/${match.id}`} className={t.side} aria-label={`${match[at].name}: open the match`}><Side match={match} side={at} /></Link>;
  const step = (at: "home" | "away") => <Stepper team={match[at]} goals={goals?.[at] ?? null} tone={tone} late={at === "away"} onStep={closed ? undefined : (by) => onStep(at, by)} />;
  return (
    <div className={t.place}>
      <div className={`${t.ticket} ${s.call}`} role="group" aria-label={versus(match)} data-sport={match.sport} data-status="scheduled" data-you={inn || undefined} style={lights(match, 0)}>
        <span className="sr-only" role="status">{goals ? `${inn ? "Submitted" : "Your score"}: ${match.home.name} ${goals.home}, ${match.away.name} ${goals.away}` : ""}</span>
        <span className={t.main}>{side("home")}<span className={s.pair}>{step("home")}<em aria-hidden="true" />{step("away")}</span>{side("away")}</span>
        <span className={t.stub}>
          <span className={s.lock} role="img" aria-label={closed ? "Closed" : soon ? `Locks in ${lockCountdown(left)}` : `Locks at ${time}`}><LockIcon size={15} aria-hidden="true" />{closed ? null : <b>{soon ? lockCountdown(left) : time}</b>}</span>
          {inn && shown != null ? <span key={shown} className={s.share}><b>{shareOf(call, shown)}</b> called {sayScore(shown)}</span> : null}
        </span>
      </div>
    </div>
  );
}

const Figures = ({ score, over }: { score: number | null; over: boolean }) => {
  const now = score == null ? null : ScoreAnswer.decode(score);
  return <span className={t.figures}><strong><i data-lost={(over && now && now.home < now.away) || undefined}>{now?.home ?? "?"}</i><u /><i data-lost={(over && now && now.away < now.home) || undefined}>{now?.away ?? "?"}</i></strong></span>;
};

/** On now, or over: the score, and under it how yours is doing. A result you have not opened stays sealed. */
export function ToldTicket({ call, fresh, onReveal }: { call: ScoreCall; /** Revealed on this visit, so it turns over. */ fresh?: boolean; onReveal: () => void }) {
  const { match, state, called, score, points } = call;
  const over = match.status === "finished";
  const ticket = { "data-sport": match.sport, "data-status": match.status, style: lights(match, over ? 100 : Math.min(100, Math.round(((match.liveMinute ?? 0) / 90) * 100))) };
  const sides = (figures: number | null) => <span className={t.main}><span className={t.side}><Side match={match} side="home" /></span><Figures score={figures} over={over} /><span className={t.side}><Side match={match} side="away" /></span></span>;

  if (state === "ready") {
    return (
      <div className={t.place}>
        <button type="button" {...ticket} className={`${t.ticket} ${s.sealed}`} data-reveal aria-label={`Reveal ${versus(match)}`} onClick={onReveal}>
          <span className={t.top} />{sides(null)}
          <span className={t.stub}><span className={t.tear}><Go>Reveal</Go></span></span>
        </button>
      </div>
    );
  }
  const now = score == null ? "" : ` ${sayScore(score)}`;
  return (
    <div className={t.place}>
      <Link {...ticket} href={`/matches/${match.id}`} className={`${t.ticket} ${s.told}`} data-points={over && called != null ? points : undefined} data-fresh={fresh || undefined}
        aria-label={`${versus(match)}${now}, ${over ? "full time" : "live"}. ${called == null ? "You did not call this one" : `You called ${sayScore(called)}${over ? `: ${points} points` : points ? ", on track" : ", off track"}`}`}>
        <span className={t.top}>{over ? <em>Full time</em> : <em data-kind="live">{match.liveMinute == null ? "Live" : `${match.liveMinute}′`}</em>}</span>
        {sides(score)}
        <span className={t.stub}>
          {called == null ? <span className={s.none}>No call</span> : <>
            <span className={s.you}><Coin small mark={over ? (points ? "right" : "wrong") : points ? "on" : "off"} label="Your score" /><span>You</span> <b>{sayScore(called)}</b></span>
            {over ? <b className={s.points} data-none={!points || undefined}>{points ? `+${points}` : "0"}</b> : null}
          </>}
        </span>
      </Link>
    </div>
  );
}
