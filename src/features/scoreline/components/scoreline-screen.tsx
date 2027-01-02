"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { LockIcon } from "@statoz/design-system/web";
import type { SportMatch } from "@/domain/matches";
import { useAuthSession, useRequireAuth } from "@/features/auth";
import { buzz } from "@/features/games/shared/stage/effects";
import { Cta } from "@/features/games/shared/stage/stage";
import { RivalAvatar } from "@/features/leaderboard/components/rank-parts";
import { fantasyBoard } from "@/features/leaderboard/fantasy-board";
import { leaderboardWindow } from "@/features/leaderboard/periods";
import { Band, Heading, dealt } from "@/features/matches/components/feed-parts";
import f from "@/features/matches/components/home-feed.module.css";
import { MatchDays } from "@/features/matches/components/match-days";
import { useFollows } from "@/features/matches/components/use-follows";
import { ordinal } from "@/features/matches/match-page/labels";
import { Go, coverStyles as c } from "@/features/matches/match-page/covers";
import m from "@/features/matches/match-page/match-page.module.css";
import { Coin } from "@/features/matches/match-page/parts";
import type { CoinMark } from "@/features/matches/match-page/your-match";
import { shortTeamName } from "@/features/matches/short-names";
import { byLeague, dayTile, openingDay, sportDays, todayIn } from "@/features/matches/sport-days";
import { useBrowserTimeZone } from "@/features/matches/use-browser-time-zone";
import { lockCountdown } from "@/features/predictions/lock-countdown";
import { usePlayerStanding } from "@/features/profile/state/player-standing";
import { matchDemoAnchor } from "@/mocks/matches/anchor";
import { holdFullScreenMoment, useDemoNow, useEntrance, usePrefersReducedMotion } from "@/shared/hooks";
import { BackLink } from "@/shared/ui";

import { sayScore, scorelineOf, stepped, type ScoreCall } from "../calls";
import { scorelineRounds } from "../field";
import { revealCall, submitScores, useScoreCalls, useScorelinePoints, useSealAtKickoff } from "../state/use-scoreline";
import { CallTicket, ToldTicket } from "./score-tickets";
import s from "./scoreline.module.css";

/** Results opened together turn over one after the other. */
const betweenMs = 750;
/** Long enough for the page to have moved to the first of them. */
const firstMs = 500;
/** The streak may celebrate the first call of a day; it waits until the gold has been seen. */
const enteredMs = 1200;

const ticketId = (matchId: string) => `scoreline-${matchId}`;
const boardHref = "/leaderboard?type=scoreline&sport=football";
/** Under the matches still to call: yours first, the one being played before the ones that are over. */
const turn = ({ state, match }: ScoreCall) => ({ open: 0, in: 0, playing: 1, ready: 2, settled: 3, missed: match.status === "live" ? 4 : 5 })[state];

/** Every match you can call, a day at a time: set the scores on the tickets and submit them together. */
export function ScorelineScreen() {
  const timeZone = useBrowserTimeZone();
  const today = todayIn(timeZone);
  const days = useMemo(() => sportDays("football", timeZone).map((day) => ({ ...day, matches: day.matches.filter(scorelineOf) })).filter(({ matches }) => matches.length), [timeZone]);
  const [chosen, setChosen] = useState(useSearchParams().get("day"));
  const opening = openingDay(days, today);
  const day = days.find(({ key }) => key === chosen) ?? opening;
  const everyMatch = useMemo(() => days.flatMap(({ matches }) => matches), [days]);
  const calls = useScoreCalls(everyMatch);
  const byId = useMemo(() => new Map(calls.map((call) => [call.match.id, call])), [calls]);
  const now = useDemoNow(matchDemoAnchor);
  useSealAtKickoff(calls, now);

  const { status } = useAuthSession();
  const requireAuth = useRequireAuth();
  const follows = useFollows();
  const entrance = useEntrance();
  const still = usePrefersReducedMotion();
  /** Set here and not submitted yet, by match. */
  const [drafts, setDrafts] = useState<Record<string, number>>({});
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  const [turning, setTurning] = useState(false);
  const [sent, setSent] = useState(false);
  const timers = useRef<number[]>([]);
  useEffect(() => { const running = timers.current; return () => running.forEach((timer) => window.clearTimeout(timer)); }, []);
  const busy = sent || turning;
  useEffect(() => (busy ? holdFullScreenMoment() : undefined), [busy]);
  useEffect(() => {
    if (!sent) return;
    const timer = window.setTimeout(() => setSent(false), enteredMs);
    return () => window.clearTimeout(timer);
  }, [sent]);

  const [shown, setShown] = useState({ key: day?.key, pass: undefined as "next" | "previous" | undefined });
  if (day && shown.key !== day.key) setShown({ key: day.key, pass: !shown.key || day.key > shown.key ? "next" : "previous" });
  const choose = (key: string) => {
    const next = key === opening?.key ? null : key;
    setChosen(next);
    window.history.replaceState(null, "", `${window.location.pathname}${next ? `?day=${next}` : ""}`);
  };

  const left = ({ kickoff }: SportMatch) => (now == null ? null : Date.parse(kickoff) - now);
  const scoreOf = ({ match, called }: ScoreCall) => drafts[match.id] ?? called;
  const unsent = calls.filter((call) => (call.state === "open" || call.state === "in") && (left(call.match) ?? 1) > 0 && drafts[call.match.id] != null && drafts[call.match.id] !== call.called);
  const set = (call: ScoreCall, side: "home" | "away", by: 1 | -1) => {
    if (status === "guest") return requireAuth({ intent: "call the score" });
    setDrafts((old) => ({ ...old, [call.match.id]: stepped(old[call.match.id] ?? call.called, side, by) }));
  };
  const submit = () => {
    if (!submitScores(unsent.map(({ match }) => ({ match, score: drafts[match.id] })))) return;
    buzz("hit");
    setDrafts({});
    setSent(true);
  };

  const shownCalls = (day?.matches ?? []).flatMap((match) => byId.get(match.id) ?? []);
  const sealed = shownCalls.filter(({ state }) => state === "ready");
  const open = (call: ScoreCall) => {
    buzz(call.points ? "hit" : "miss");
    setFresh((old) => new Set(old).add(call.match.id));
    revealCall(call);
  };
  const openAll = () => {
    setTurning(true);
    // The first of them may be further down the page than the button.
    document.getElementById(ticketId(sealed[0].match.id))?.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
    sealed.forEach((call, index) => timers.current.push(window.setTimeout(() => { open(call); if (index === sealed.length - 1) setTurning(false); }, still ? 0 : firstMs + index * betweenMs)));
  };

  return (<>
    <div className={s.room}><div className={`${f.feed} ${s.page}`} data-page="sport" data-enter={entrance} data-pass={shown.pass}>
      <header className={s.head}><BackLink href="/?tab=match&sport=football" label="Go back" /><h1>Scoreline</h1></header>
      {day ? <div className={f.days}><MatchDays days={days} today={today} current={day.key} waiting={days.filter(({ matches }) => matches.some(({ id }) => byId.get(id)?.state === "ready")).map(({ key }) => key)} onChoose={choose} /></div> : null}
      {status === "authenticated" ? <YourPlate calls={shownCalls} now={now} sealed={sealed.length} turning={turning} onReveal={openAll} /> : null}
      {byLeague(day?.matches ?? [], follows).map(({ league, matches }) => {
        const own = matches.flatMap((match) => byId.get(match.id) ?? []);
        const lines = [own.filter((call) => turn(call) === 0), own.filter((call) => turn(call) > 0).sort((a, b) => turn(a) - turn(b))];
        return (
          <Band key={league.id} id={`scoreline:${league.id}`} label={league.name}>
            <Heading>{league.name}</Heading>
            {lines.map((line, at) => line.length ? (
              <ul key={at} className={`${f.row} ${at ? "" : s.calls}`} data-kind="matches">
                {line.map((call, index) => (
                  <li key={call.match.id} id={ticketId(call.match.id)} style={dealt(index)}>
                    {at ? <ToldTicket call={call} fresh={fresh.has(call.match.id)} onReveal={() => open(call)} /> : <CallTicket call={call} score={scoreOf(call)} left={left(call.match)} onStep={(side, by) => set(call, side, by)} />}
                  </li>
                ))}
              </ul>
            ) : null)}
          </Band>
        );
      })}
      <p className="sr-only" aria-live="polite">{day ? dayTile(day.key, today).full : ""}</p>
    </div></div>
    {unsent.length ? <div className={s.dock}><Cta title={`Submit ${unsent.length} ${unsent.length === 1 ? "score" : "scores"}`} onPress={submit} /></div> : null}
  </>);
}

const markOf = (call: ScoreCall): CoinMark => ({
  open: "todo" as const, in: "in" as const, playing: call.points ? "on" as const : "off" as const, ready: "sealed" as const, settled: call.points ? "right" as const : "wrong" as const, missed: "todo" as const,
})[call.state];

/** Where you stand this week, a coin for each match of the day, and the one thing there is to open. */
function YourPlate({ calls, now, sealed, turning, onReveal }: { calls: ScoreCall[]; now: number | null; sealed: number; turning: boolean; onReveal: () => void }) {
  const { displayName, avatarSrc, ready } = usePlayerStanding();
  const own = useScorelinePoints();
  // Changes only when the week turns over, so a ticking clock adds nothing up again.
  const week = now == null ? null : leaderboardWindow("weekly", now).start;
  const you = useMemo(() => (week == null ? undefined : fantasyBoard({ rounds: scorelineRounds, leagueId: "all", period: leaderboardWindow("weekly", week), own, ownName: displayName }).ranked.find(({ isUser }) => isUser)), [week, own, displayName]);
  const marked = calls.filter(({ state }) => state !== "missed");
  const gained = calls.reduce((sum, { state, points }) => sum + (state === "settled" ? points : 0), 0);
  const settled = calls.some(({ state }) => state === "settled");
  const next = calls.filter(({ state }) => state === "open" || state === "in").map(({ match }) => Date.parse(match.kickoff)).sort((a, b) => a - b)[0];
  const waiting = sealed > 0 || turning;
  const lead = !ready || !you ? " "
    : waiting ? (settled ? <><b>+{gained}</b><small>points</small></> : "Results are in")
      : settled ? <><b>+{gained}</b><small>{ordinal(you.rank)} now</small></>
        : Object.keys(own).length ? <><b>{ordinal(you.rank)}</b><small>{you.score} {you.score === 1 ? "point" : "points"}</small></> : "No points yet";
  const inside = (
    <div className={m.yoursInner}>
      <div className={m.yoursLead}><RivalAvatar name={displayName} src={avatarSrc} size={40} /><strong className={s.rank}>{lead}</strong></div>
      <div className={m.coins}>{marked.length ? <span>{marked.map((call, index) => <Coin key={call.match.id} index={index} mark={markOf(call)} label={`${shortTeamName("football", call.match.home)} v ${shortTeamName("football", call.match.away)}${call.called == null ? "" : `: ${sayScore(call.called)}`}`} />)}</span> : null}</div>
      <div className={m.yoursEnd}>
        {waiting ? <button type="button" className={c.play} disabled={turning} onClick={onReveal}><Go>Reveal</Go></button>
          : <>{next && now != null && next > now ? <span className={`${m.lock} ${s.ticks}`}><LockIcon size={15} aria-hidden="true" /><b>{lockCountdown(next - now)}</b></span> : null}<i className={s.go} aria-hidden="true" /></>}
      </div>
    </div>
  );
  return waiting
    ? <section className={`${m.yours} ${s.plate}`} aria-label="Your results" data-ready data-glow>{inside}</section>
    : <Link href={boardHref} className={`${m.yours} ${s.plate}`} aria-label="Your place on the Scoreline board" data-ready>{inside}</Link>;
}
