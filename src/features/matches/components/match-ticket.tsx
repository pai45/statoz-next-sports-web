"use client";

import Link from "next/link";
import { useId, useMemo, type ReactNode } from "react";

import type { MatchDetailScoreboard, SportMatch } from "@/domain/matches";
import { useAuthSession } from "@/features/auth";
import { usePicks } from "@/features/picks/state/picks-store";
import { predictionFor, usePredictions } from "@/features/predictions/state/prediction-store";
import { matchDetailFor, motorsportWeekendFor, quizMarkerFor } from "@/mocks/matches";
import { publicAsset } from "@/shared/config/base-path";

import { sideColors } from "../match-page/colors";
import { Go, Oz } from "../match-page/covers";
import { inningsOf } from "../match-page/cricket/innings";
import { statusOf } from "../match-page/cricket/header";
import { useKickoff } from "../match-page/hero";
import { picksFor } from "../match-page/match-picks";
import { css } from "../match-page/parts";
import { yourMatch, yourQuiz } from "../match-page/your-match";
import { raceName, shortLeagueName, shortTeamName } from "../short-names";
import { ticketClock, ticketSession, ticketStub, type TicketGame, type TicketWord } from "../ticket";
import { useRevealQuizHref } from "./card-participation";
import { readableOnDark } from "./football-momentum-chart";
import { TeamBadge } from "./team-badge";
import s from "./match-ticket.module.css";

/**
 * One match as a ticket, the same in every sport: both sides in their own
 * colours with the score or the time between them, a tear line that fills as
 * the match goes on, and a stub that says what there is to play and how you
 * are doing. It sizes itself by the room it is given.
 */
export function MatchTicket({ match, placed = false }: { match: SportMatch; /** It stands under its league and its day, so it says neither. */ placed?: boolean }) {
  const { isAuthenticated } = useAuthSession();
  const predictions = usePredictions();
  const picks = usePicks();
  const reveal = useRevealQuizHref(match);
  const kickoff = useKickoff(match);
  const { scoreboard, quizzes } = useMemo(() => matchDetailFor(match), [match]);
  const marker = useMemo(() => quizMarkerFor(match), [match]);

  const race = match.sport === "motorsport";
  const live = match.status === "live", over = match.status === "finished";
  const clock = live ? ticketClock(match, scoreboard) : null;
  const session = race ? ticketSession(match) : null;
  const league = shortLeagueName(match.leagueId, match.leagueLabel);
  const colors = race ? { home: readableOnDark(match.home.color), away: readableOnDark(match.home.secondaryColor ?? match.home.color) } : sideColors({ match });

  const markets = picksFor(match);
  const { games, word } = ticketStub({
    match,
    markets,
    yours: yourMatch(quizzes.map((quiz) => yourQuiz(match, quiz, isAuthenticated ? predictionFor(predictions, match.id, quiz.id) : undefined, marker))),
    positions: isAuthenticated ? picks.positions.filter((position) => markets.some((market) => market.id === position.marketId)) : [],
  });

  // A result you have not opened yet stays sealed, so the ticket never gives it away.
  const sealed = reveal != null;
  const scored = !race && match.status !== "scheduled" && !sealed;
  const name = race ? `${match.home.name}, ${session!.label}` : scored ? `${match.home.name} ${match.homeScore ?? 0}, ${match.away.name} ${match.awayScore ?? 0}` : `${match.home.name} v ${match.away.name}`;
  const when = sealed ? "your result is ready to reveal" : live ? `live, ${clock!.text}` : over ? "finished" : `${kickoff.day}, ${kickoff.time}`;

  return (
    <div className={s.place}>
      <Link href={reveal ?? `/matches/${match.id}`} className={s.ticket} data-sport={match.sport} data-status={match.status} data-reveal={sealed || undefined} data-you={word?.kind === "right" || word?.kind === "coins" || word?.kind === "in" || undefined}
        aria-label={[name, when, league, !sealed && word && wordText(word, live)].filter(Boolean).join(", ")}
        style={css({ "--a": colors.home, "--b": colors.away, "--done": `${over ? 100 : Math.round((clock?.done ?? (live ? 1 : 0)) * 100)}%` })}>
        <span className={s.world} style={css({ "--world": `url("${publicAsset(`/assets/backgrounds/hub/${match.sport}-wide.svg`)}")` })} />
        <span className={s.top}>
          {placed ? null : <span>{league}</span>}
          {clock ? <em data-kind="live">{clock.text}</em> : over ? <em>{match.sport === "football" || match.sport === "basketball" ? "Full time" : "Finished"}</em> : null}
        </span>
        {live ? <Graph scoreboard={scoreboard} /> : null}
        {race ? (
          <span className={s.race}>
            <Circuit match={match} />
            <strong>{raceName(match.home.name)}</strong>
            <small>{session!.winner && !sealed ? `${session!.winner} won` : session!.label}{match.status === "scheduled" ? <b>{kickoff.time}</b> : null}</small>
            {!placed && match.status === "scheduled" && kickoff.day !== "Today" ? <small>{kickoff.day}</small> : null}
          </span>
        ) : (
          <span className={s.main}>
            <Side match={match} side="home" />
            <Figures match={match} scoreboard={scoreboard} sealed={sealed} time={kickoff.time} day={placed ? null : kickoff.day} />
            <Side match={match} side="away" />
          </span>
        )}
        <span className={s.stub}>{sealed ? <span className={s.tear}><Go>Reveal</Go></span> : <><Trail games={games} />{word ? <Word word={word} /> : null}</>}</span>
      </Link>
    </div>
  );
}

const Side = ({ match, side }: { match: SportMatch; side: "home" | "away" }) => <span className={s.side}><TeamBadge team={match[side]} size={60} /><b>{shortTeamName(match.sport, match[side])}</b></span>;

/** The score, both innings, or the time it starts. */
function Figures({ match, scoreboard, sealed, time, day }: { match: SportMatch; scoreboard: MatchDetailScoreboard; sealed: boolean; time: string; day: string | null }) {
  if (match.status === "scheduled") return <span className={s.figures}><time dateTime={match.kickoff}>{time}</time>{day ? <small data-day>{day}</small> : null}</span>;
  if (sealed) return <span className={s.figures}><strong><i>?</i><u /><i>?</i></strong></span>;
  const cricket = match.sport === "cricket";
  const [home, away] = (["home", "away"] as const).map((side) => (cricket ? inningsOf(match, side) : { score: String(match[`${side}Score`] ?? 0), runs: Number(match[`${side}Score`] ?? 0) }));
  const lost = (one: typeof home, other: typeof home) => (match.status === "finished" && one && other && one.runs < other.runs) || undefined;
  return (
    <span className={s.figures} data-innings={cricket || undefined} data-long={(!cricket && Math.max(home!.runs, away!.runs) > 99) || undefined}>
      <strong><i data-lost={lost(home, away)}>{home?.score ?? "–"}</i>{cricket ? null : <u />}<i data-lost={lost(away, home)}>{away?.score ?? "–"}</i></strong>
      {cricket ? <small>{statusOf(match, scoreboard)}</small> : null}
    </span>
  );
}

/** The circuit itself, lit up behind the name of the race. */
function Circuit({ match }: { match: SportMatch }) {
  const track = motorsportWeekendFor(match)?.track;
  return track ? <span className={s.circuit} style={css({ "--track": `url("${publicAsset(track)}")` })} /> : null;
}

/* ---- The stub -------------------------------------------------------------- */

const glyphs: Record<TicketGame["glyph"], ReactNode> = {
  score: <path d="M4 6h7v12H4zM13 6h7v12h-7zM4 12h7M13 12h7" />,
  basics: <><circle cx="12" cy="12" r="7.5" /><circle cx="12" cy="12" r="3" /><path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4" /></>,
  events: <><path d="M10.5 9H21v3.5h-5.2A5.7 5.7 0 1 1 10.5 9Z" /><circle cx="10.5" cy="14.5" r="1.6" /><path d="M12 5.5V3M8 6 6.7 4M16 6l1.3-2" /></>,
  race: <path d="M6 20.5V4l11.5 4.3L6 12.5M3.5 20.5h6" />,
  bonus: <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8Z" />,
  picks: <><circle cx="7.5" cy="7.5" r="3" /><circle cx="16.5" cy="16.5" r="3" /><path d="M18 6 6 18" /></>,
};

/** The games of a match as coins: hollow to play, full once you are in. */
const Trail = ({ games }: { games: TicketGame[] }) => (
  <span className={s.trail}>
    {games.map(({ glyph, tone, state }) => <span key={glyph} data-tone={tone} data-state={state}><svg viewBox="0 0 24 24">{state === "in" ? <path d="m6 12.5 4 4 8-9" /> : glyphs[glyph]}</svg></span>)}
  </span>
);

function Word({ word }: { word: TicketWord }) {
  if (word.kind === "right") return <span className={s.word} data-tone="gold"><b>{word.good}</b> of {word.total}</span>;
  if (word.kind === "coins") return <span className={s.word} data-tone="gold"><Oz /><b>{word.won ? "+" : ""}{word.coins.toLocaleString("en-GB")}</b>{word.won ? null : " in"}</span>;
  if (word.kind === "in") return <span className={s.word} data-tone="gold">You’re in</span>;
  if (word.kind === "prize") return word.coins ? <span className={s.word} data-tone="gold"><Oz /><b>{word.coins.toLocaleString("en-GB")}</b></span> : <span className={s.word} data-tone="violet"><b>+{word.xp}</b> XP</span>;
  return <span className={s.word} data-tone="cyan">{word.text}</span>;
}

function wordText(word: TicketWord, live: boolean): string {
  if (word.kind === "right") return `${word.good} of your ${word.total} ${live ? "on track" : "right"}`;
  if (word.kind === "coins") return word.won ? `${word.coins} coins to collect` : `${word.coins} of your coins in`;
  if (word.kind === "in") return "you’re in";
  if (word.kind === "prize") return word.coins ? `${word.coins} coins to win` : `${word.xp} XP to win`;
  return `open pick: ${word.text}`;
}

/* ---- The match's own graph --------------------------------------------------- */

/** One side above the line, the other below, as far as the match has got. */
function split(values: number[], span: number, sign: 1 | -1): string {
  const points = values.map((value, index) => [(index / span) * 1000, 100 - sign * Math.max(0, value * sign) * 0.9] as const);
  const curve = points.slice(1).map(([x, y], index) => {
    const [fromX, fromY] = points[index], middle = (fromX + x) / 2;
    return `C${middle.toFixed(1)} ${fromY.toFixed(1)} ${middle.toFixed(1)} ${y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join("");
  return `M0 100L0 ${points[0][1].toFixed(1)}${curve}L${points[points.length - 1][0].toFixed(1)} 100Z`;
}

const fullMatch = 101, gameSteps = 72, smallestLead = 8;

/** Pressure by the minute in football, the lead through the game in basketball. */
function Graph({ scoreboard: { momentum, flow } }: { scoreboard: MatchDetailScoreboard }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  let values: number[] = [], span = fullMatch;
  if (momentum) {
    values = momentum.values;
    span = Math.max(fullMatch, values.length);
  } else if (flow && flow.t.length > 1) {
    const now = flow.t[flow.t.length - 1], whole = Math.max(flow.regulation, now);
    const leads = flow.t.map((_, index) => flow.home[index] - flow.away[index]);
    const most = Math.max(smallestLead, ...leads.map(Math.abs));
    span = gameSteps;
    values = Array.from({ length: Math.round((now / whole) * gameSteps) + 1 }, (_, step) => (leads[Math.max(0, flow.t.findLastIndex((second) => second <= (step / gameSteps) * whole))] / most) * 100);
  }
  if (!values.length) return null;
  return (
    <svg className={s.graph} viewBox="0 0 1000 200" preserveAspectRatio="none">
      <defs>
        <linearGradient id={`${id}a`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--a)" /><stop offset="1" stopColor="var(--a)" stopOpacity=".2" /></linearGradient>
        <linearGradient id={`${id}b`} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="var(--b)" /><stop offset="1" stopColor="var(--b)" stopOpacity=".2" /></linearGradient>
      </defs>
      <path d={split(values, span, 1)} fill={`url(#${id}a)`} /><path d={split(values, span, -1)} fill={`url(#${id}b)`} />
    </svg>
  );
}
