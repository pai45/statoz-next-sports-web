"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { Oz } from "@/features/matches/match-page/covers";
import { sideColors } from "@/features/matches/match-page/colors";
import { inningsOf } from "@/features/matches/match-page/cricket/innings";
import { useKickoff } from "@/features/matches/match-page/hero";
import { css } from "@/features/matches/match-page/parts";
import { readableOnDark } from "@/features/matches/components/football-momentum-chart";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { labelFor } from "@/features/matches/components/sport-hub-tabs";
import { raceName, shortTeamName } from "@/features/matches/short-names";
import { ticketClock, ticketSession } from "@/features/matches/ticket";
import { settlePrediction, usePredictions } from "@/features/predictions/state/prediction-store";
import type { Sport } from "@/domain/sports";
import { matchDetailFor, motorsportWeekendFor } from "@/mocks/matches";
import { publicAsset } from "@/shared/config/base-path";
import { holdFullScreenMoment } from "@/shared/hooks";
import { Chips, Key, SmallKey } from "@/shared/ui";

import { answersRun, dayOf, isRevealed, marksOf, matchName, playedMatches, rightBySport, type PlayedMatch } from "./record";
import { DayHead, Days } from "./days";
import { RunGraph } from "./run-graph";
import { Lights, Ticket, Who } from "./ticket";
import s from "./history.module.css";

/** One answer lights, then the next. A long list goes quicker, so that it is never a wait. */
const beatFor = (answers: number) => Math.min(420, 2600 / Math.max(1, answers));

export function Predictions() {
  const { hydrated, predictions } = usePredictions();
  const everything = useMemo(() => playedMatches(predictions), [predictions]);
  const [sport, setSport] = useState<Sport | "all">("all");
  const played = useMemo(() => (sport === "all" ? everything : everything.filter(({ match }) => match.sport === sport)), [everything, sport]);
  // What you reveal here stays where it is until you leave, so its ticket does not jump away from under you.
  const [opened, setOpened] = useState<string[]>([]);
  const [opening, setOpening] = useState<string | null>(null);
  const told = useCallback(() => setOpening(null), []);
  // A level reached with this waits until the last answer has been read.
  useEffect(() => {
    if (!opening) return;
    const release = holdFullScreenMoment();
    return () => void window.setTimeout(release, 1100);
  }, [opening]);
  if (!hydrated) return null;

  const isOpen = (one: PlayedMatch) => !isRevealed(one) || opened.includes(one.match.id);
  const open = played.filter(isOpen).sort((a, b) => order(a, opened) - order(b, opened));
  // The line moves once the last answer has lit.
  const { steps, right, of } = answersRun(played.filter(({ match }) => match.id !== opening));
  const bySport = rightBySport(everything.filter(({ match }) => match.id !== opening));
  const reveal = ({ match, sealed }: PlayedMatch) => {
    setOpened((all) => [...all, match.id]);
    setOpening(match.id);
    // Paid at once, so leaving half way through loses nothing.
    for (const { quiz } of sealed) settlePrediction(match, quiz);
  };

  return (
    <div className={s.layout}>
      {bySport.length > 1 ? <div className={s.pickers}><Chips label="Sport" items={[{ id: "all" as const, label: "All" }, ...bySport.map((one) => ({ id: one.sport, label: [one.sport === "motorsport" ? "F1" : labelFor(one.sport), one.percent === null ? "" : `${one.percent}%`].filter(Boolean).join(" ") }))]} selected={sport} onSelect={setSport} /></div> : null}
      <RunGraph key={sport} title="Answers right" steps={steps} color="#5cdfff" least={20} limits={[0, 100]} format={(value) => `${Math.round(value)}%`} says={`${right} of ${of}`} waiting={played.length ? "Your first result starts the line" : ""} />
      <div className={s.list}>
        {played.length ? (
          <>
            {open.length ? (
              <section>
                <DayHead>Open</DayHead>
                <ul className={s.tickets}>{open.map((one) => <MatchPlayed key={one.match.id} played={one} opening={one.match.id === opening} opened={opened.includes(one.match.id)} onReveal={() => reveal(one)} onDone={told} />)}</ul>
              </section>
            ) : null}
            <Days items={played.filter((one) => !isOpen(one))} dayOf={({ match }) => dayOf(match)}>{(one) => <MatchPlayed key={one.match.id} played={one} />}</Days>
          </>
        ) : <div className={s.nothing}><p>Your first match starts the line</p><Key href="/">Predict a match</Key></div>}
      </div>
    </div>
  );
}

/** What can be revealed, then what is on, then what is still to come. */
const order = ({ state, match, sealed }: PlayedMatch, opened: string[]) => (sealed.length || opened.includes(match.id) ? 0 : state === "playing" ? 1 : state === "ready" ? 3 : 2);

function MatchPlayed({ played, opening = false, opened = false, onReveal, onDone }: { played: PlayedMatch; opening?: boolean; opened?: boolean; onReveal?: () => void; onDone?: () => void }) {
  const { match, state, quizzes, good, total, xp, prize, upTo, sealed } = played;
  const marks = marksOf(played);
  const lit = useLights(opening, marks.length, onDone);
  const done = isRevealed(played) && !opening;
  const perfect = done && total > 0 && good === total;
  const kind = done ? perfect ? "perfect" : "done" : sealed.length || opening ? "ready" : state === "playing" ? "live" : "open";
  const colors = match.sport === "motorsport" ? { home: readableOnDark(match.home.color), away: undefined } : sideColors({ match });
  const given = marks.filter((mark) => mark !== "todo").length, gaps = given < marks.length;
  const unfinished = quizzes.find((one) => one.state === "started");
  const name = matchName(match);

  const stub = sealed.length && !opening ? <SmallKey gold onPress={onReveal!} label={`Reveal ${name}`}>Reveal</SmallKey>
    : opening ? <Lights marks={marks.map((mark, index) => (index < lit ? mark : "sealed"))} label={`${marks.slice(0, lit).filter((mark) => mark === "right").length} right`} />
    : done ? <><Lights marks={marks} label={`${good} of ${total} right`} />{xp ? <b data-tone="xp" data-lands={opened || undefined}>+{xp} XP</b> : <small>No XP</small>}{prize ? <b data-tone="gold" data-lands={opened || undefined}><Oz />+{prize.toLocaleString("en-GB")}</b> : null}</>
    : state === "ready" ? <><Lights marks={marks.map(() => "in" as const)} label={`${given} answers in`} /><small>Result soon</small></>
    : <><Lights marks={marks} label={state === "playing" ? `${good} of ${total} on track` : `${given} of ${marks.length} answers in`} />{unfinished && gaps ? <SmallKey href={`/matches/${match.id}/predict/${unfinished.quiz.id}`} label={`Finish ${name}`}>Finish</SmallKey> : <small>up to {upTo} XP</small>}</>;

  return (
    <Ticket kind={kind} torn={done} wash={[colors.home, colors.away]} href={kind === "ready" ? undefined : `/matches/${match.id}`} label={name} stub={stub}>
      {match.sport === "motorsport" ? <Race match={match} sealed={kind === "ready" && !lit} /> : <Sides match={match} sealed={kind === "ready" && !lit} />}
    </Ticket>
  );
}

/** How many answers have lit so far. */
function useLights(opening: boolean, count: number, onDone?: () => void): number {
  const [lit, setLit] = useState(0);
  useEffect(() => {
    if (!opening) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => (lit >= count || still ? onDone?.() : setLit(lit + 1)), still ? 0 : lit >= count ? 300 : beatFor(count));
    return () => window.clearTimeout(timer);
  }, [opening, lit, count, onDone]);
  return opening ? lit : 0;
}

function Sides({ match, sealed }: { match: PlayedMatch["match"]; sealed: boolean }) {
  return (
    <div className={s.sides}>
      <span className={s.side}><TeamBadge team={match.home} size={42} /><b>{shortTeamName(match.sport, match.home)}</b></span>
      <Score match={match} sealed={sealed} />
      <span className={s.side}><TeamBadge team={match.away} size={42} /><b>{shortTeamName(match.sport, match.away)}</b></span>
    </div>
  );
}

/** The score, both innings, or the time it starts, drawn as on the match card. */
function Score({ match, sealed }: { match: PlayedMatch["match"]; sealed: boolean }) {
  const kickoff = useKickoff(match);
  if (match.status === "scheduled") return <span className={s.score}><time dateTime={match.kickoff}>{kickoff.time}</time><small>{kickoff.day}</small></span>;
  const cricket = match.sport === "cricket", over = match.status === "finished";
  const tag = over ? <em>{match.sport === "football" || match.sport === "basketball" ? "Full time" : "Finished"}</em> : <em data-live>{ticketClock(match, matchDetailFor(match).scoreboard).text}</em>;
  if (sealed) return <span className={s.score} data-sealed><strong aria-label="Result ready"><i>?</i><u /><i>?</i></strong>{tag}</span>;
  const [home, away] = (["home", "away"] as const).map((side) => (cricket ? inningsOf(match, side) : { score: String(match[`${side}Score`] ?? 0), runs: Number(match[`${side}Score`] ?? 0) }));
  const lost = (one: typeof home, other: typeof home) => (over && one && other && one.runs < other.runs) || undefined;
  return (
    <span className={s.score} data-innings={cricket || undefined} data-long={(!cricket && Math.max(home!.runs, away!.runs) > 99) || undefined}>
      <strong><i data-lost={lost(home, away)}>{home?.score ?? "–"}</i>{cricket ? null : <u />}<i data-lost={lost(away, home)}>{away?.score ?? "–"}</i></strong>
      {tag}
    </span>
  );
}

function Race({ match, sealed }: { match: PlayedMatch["match"]; sealed: boolean }) {
  const session = ticketSession(match), kickoff = useKickoff(match), track = motorsportWeekendFor(match)?.track;
  return (
    <Who name={raceName(match.home.name)} picture={track ? <span className={s.circuit} style={css({ "--track": `url("${publicAsset(track)}")` })} /> : <TeamBadge team={match.home} size={42} />}>
      {match.status === "scheduled" ? `${session.label}, ${[kickoff.day, kickoff.time].filter(Boolean).join(" ")}` : session.winner && !sealed ? `${session.winner} won` : session.label}
    </Who>
  );
}
