"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";

import { GroupsIcon } from "@statoz/design-system/web";
import type { FantasyContest } from "@/domain/fantasy";
import type { SportMatch } from "@/domain/matches";
import { isQuizSettleable, type PredictionQuiz } from "@/domain/predictions";
import { AuthBoundary } from "@/features/auth";
import type { DuelResult } from "@/features/games/duel/engine/duel";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { AskGlyph } from "@/features/matches/match-page/glyphs";
import { useKickoff } from "@/features/matches/match-page/hero";
import { raceName } from "@/features/matches/short-names";
import { ticketSession } from "@/features/matches/ticket";
import { predictionFor, settlePrediction, usePredictions } from "@/features/predictions/state/prediction-store";
import { usePlayerStanding } from "@/features/profile/state/player-standing";
import { rivalSeedByName } from "@/mocks/leaderboard";
import { quizForMatch, quizMarkerFor } from "@/mocks/matches";
import { holdFullScreenMoment, usePrefersReducedMotion } from "@/shared/hooks";
import { Empty, Face, Head, Key, Page, Quiet } from "@/shared/ui";

import { endMatchDuel } from "../book";
import { matchSides, quizShort, resultOfPoints, type DuelAnswer, type DuelAsk } from "../play";
import { duelIdFor, pastDuels, tallyWith, useDuelRecord, type DuelOn } from "../store";
import { DuelChooser } from "./duel-chooser";
import { FantasyDuel } from "./fantasy-duel";
import { Figure, friendFace, friendLevel, Live, MatchScore, verdict, Vs } from "./parts";
import s from "./match-duel.module.css";

/** `/matches/<id>/duel?with=<friend>&quiz=<quiz or fantasy>`: two sets of answers on one match. */
export function MatchDuelScreen({ match, contest, fantasy }: { match: SportMatch; contest?: FantasyContest; fantasy: readonly string[] }) {
  return (
    <AuthBoundary intent="open your duel" message="Log in to see your duel" returnTo="/friends">
      <WhichDuel match={match} contest={contest} fantasy={fantasy} />
    </AuthBoundary>
  );
}

function WhichDuel({ match, contest, fantasy }: { match: SportMatch; contest?: FantasyContest; fantasy: readonly string[] }) {
  const params = useSearchParams(), friend = params.get("with") ?? "", quizId = params.get("quiz") ?? "";
  const [again, setAgain] = useState(false);
  const quiz = useMemo(() => quizForMatch(match, quizId), [match, quizId]);
  const known = rivalSeedByName(friend) !== undefined, shared = { match, friend, onAgain: () => setAgain(true) };
  const body = !known ? null : quizId === "fantasy" ? (contest ? <FantasyDuel key={friend} {...shared} contest={contest} /> : null) : quiz ? <MatchDuel key={friend + quizId} {...shared} quiz={quiz} /> : null;
  return (
    <>
      {body ?? <Page center><Empty icon={<GroupsIcon size={36} />} action={<Key href="/friends">Your friends</Key>}>This duel isn’t here any more</Empty></Page>}
      {again ? <DuelChooser friend={friend} fantasy={fantasy} onClose={() => setAgain(false)} /> : null}
    </>
  );
}

const beatMs = 520;

function MatchDuel({ match, quiz, friend, onAgain }: { match: SportMatch; quiz: PredictionQuiz; friend: string; onAgain: () => void }) {
  const predictions = usePredictions(), record = useDuelRecord(), calm = usePrefersReducedMotion();
  const entry = predictionFor(predictions, match.id, quiz.id);
  const on = useMemo<DuelOn>(() => ({ kind: "match", matchId: match.id, quizId: quiz.id }), [match.id, quiz.id]);
  const { asks } = useMemo(() => matchSides(friend, match, quiz, entry, quizMarkerFor(match)), [friend, match, quiz, entry]);
  const over = record.others.some(({ id, end }) => end && id === duelIdFor(friend, on));
  /** How many answers have been told, while it is being revealed. */
  const [told, setTold] = useState<number | null>(null);

  const before = match.status === "scheduled", sealed = !before && isQuizSettleable(quiz) && !over && told === null, live = !before && !sealed && !over && told === null;
  const count = before || sealed ? 0 : told ?? asks.length, done = (over && told === null) || (told !== null && told > asks.length);
  const sum = (side: "mine" | "theirs") => asks.slice(0, count).reduce((total, ask) => total + (ask[side]?.points ?? 0), 0);
  const mine = sum("mine"), theirs = sum("theirs"), result = resultOfPoints(mine, theirs);

  // One answer after the other, and the prediction itself is opened with the last.
  useEffect(() => {
    if (told === null || told > asks.length) return;
    const timer = window.setTimeout(() => {
      if (told === asks.length) settlePrediction(match, quiz);
      setTold(told + 1);
    }, calm ? 0 : beatMs);
    return () => window.clearTimeout(timer);
  }, [told, asks.length, calm, match, quiz]);
  const opening = told !== null && !done;
  useEffect(() => (opening ? holdFullScreenMoment() : undefined), [opening]);

  function reveal() {
    const all = (side: "mine" | "theirs") => asks.reduce((total, ask) => total + (ask[side]?.points ?? 0), 0);
    endMatchDuel(friend, on, { mine: String(all("mine")), theirs: String(all("theirs")), result: resultOfPoints(all("mine"), all("theirs")) });
    setTold(0);
  }

  const ready = quiz.questions.every(({ id }) => entry?.answers[id] != null), edit = `/matches/${match.id}/predict/${quiz.id}`;
  return (
    <Page wide>
      <div className={s.duel}>
        <Head title={quizShort(quiz)} back="/friends" backLabel="Back to your friends" />
        <Players friend={friend} result={done ? result : undefined}
          mine={before ? (ready ? "Ready" : null) : sealed ? "?" : mine} theirs={before ? "Ready" : sealed ? "?" : theirs} lead={before || sealed ? 0 : mine - theirs} />
        <Scoreboard match={match} sealed={sealed && entry?.status !== "settled"} />
        <ul className={s.asks}>{asks.map((ask, index) => <Ask key={ask.id} ask={ask} told={index < count} hidden={before} />)}</ul>
        <div className={s.foot}>
          {before ? (ready ? <Quiet href={edit}>Change your answers</Quiet> : <Key href={edit}>Answer</Key>)
            : sealed ? <Key onPress={reveal}>Reveal</Key>
            : done ? <Key onPress={onAgain}>Duel again</Key> : live ? null : <span />}
        </div>
      </div>
    </Page>
  );
}

/** The two of you, leaning towards whoever is ahead. */
export function Players({ friend, mine, theirs, lead, result }: { friend: string; mine: ReactNode; theirs: ReactNode; lead: number; result?: DuelResult }) {
  const { avatarSrc, level } = usePlayerStanding(), record = useDuelRecord();
  const { won, lost } = tallyWith(pastDuels(record), friend);
  const side = (name: string, face: ReactNode, score: ReactNode, tone?: "you" | "them", dim?: boolean) => (
    <span className={s.player} data-tone={tone} data-dim={dim || undefined}>{face}<b>{name}</b><strong data-word={score === "Ready" || undefined}>{score ?? "–"}</strong></span>
  );
  return (
    <div className={s.players}>
      <span className={s.lean} style={{ "--lean": `${Math.max(-26, Math.min(26, lead / 6))}px` } as CSSProperties} aria-hidden />
      {side("You", <Face src={avatarSrc} size={104} you level={level} className={s.face} />, mine, lead > 0 || mine === "?" ? "you" : undefined, result === "lost")}
      {result
        ? <span className={s.verdict} role="status"><strong>{verdict(result, friend)}</strong>{won + lost > 1 ? <small><Figure a={won} b={lost} size={17} /> duels</small> : null}</span>
        : <span className={s.middle}><Vs size={34} /></span>}
      {side(friend, <Face src={friendFace(friend)} size={104} level={friendLevel(friend)} className={s.face} />, theirs, lead < 0 ? "them" : theirs === "?" ? "you" : undefined, result === "won")}
    </div>
  );
}

/** The stadium scoreboard, or the time it starts. Its gold stripes come off with the reveal. */
function Scoreboard({ match, sealed }: { match: SportMatch; sealed: boolean }) {
  const { time, day } = useKickoff(match);
  const race = match.sport === "motorsport", before = match.status === "scheduled", tiles = !before && !race && (match.sport === "football" || sealed);
  const [home, away] = sealed ? ["?", "?"] : [match.homeScore ?? 0, match.awayScore ?? 0];
  const session = race ? ticketSession(match) : null;
  return (
    <div className={s.board}>
      {match.status === "live" ? <Live match={match} /> : <em>{before ? day : match.sport === "football" || match.sport === "basketball" ? "Full time" : "Finished"}</em>}
      <div data-sealed={sealed || undefined}>
        <TeamBadge team={match.home} size={52} />
        {race ? <span><strong>{raceName(match.home.name)}</strong>{before ? <time dateTime={match.kickoff}>{time}</time> : session?.winner && !sealed ? <small>{session.winner} won</small> : null}</span>
          : before ? <time dateTime={match.kickoff}>{time}</time>
          : tiles ? <span className={s.tiles} aria-label={sealed ? "Result ready" : `${match.home.name} ${home}, ${match.away.name} ${away}`} role="img"><b key={`h${home}`}>{home}</b><u /><b key={`a${away}`}>{away}</b></span>
          : <MatchScore match={match} size={32} />}
        {race ? null : <TeamBadge team={match.away} size={52} />}
      </div>
    </div>
  );
}

const toneOfMark = (answer: DuelAnswer | null, told: boolean): "hit" | "miss" | undefined => (!answer || !told ? undefined : answer.mark === "right" || answer.mark === "on" ? "hit" : answer.mark === "wrong" || answer.mark === "off" ? "miss" : undefined);

/** One question: your answer, what it is about, and theirs. */
function Ask({ ask: { glyph, label, mine, theirs }, told, hidden }: { ask: DuelAsk; told: boolean; hidden: boolean }) {
  const [a, b] = [toneOfMark(mine, told), toneOfMark(theirs, told)];
  return (
    <li className={s.ask} data-ahead={a === "hit" && b !== "hit" ? "you" : b === "hit" && a !== "hit" ? "them" : undefined}>
      <p>{label}</p>
      <Plate answer={mine} tone={a} side="you" />
      <i aria-hidden><AskGlyph name={glyph} /></i>
      <Plate answer={theirs} tone={b} side="them" hidden={hidden} />
    </li>
  );
}

function Plate({ answer, tone, side, hidden }: { answer: DuelAnswer | null; tone?: "hit" | "miss"; side: "you" | "them"; hidden?: boolean }) {
  return (
    <span className={s.answer} data-side={side} data-tone={tone}>
      {hidden ? <span className={s.shutter} role="img" aria-label="Hidden until the start"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 10.5h13V20h-13zM8.5 10.5v-3a3.5 3.5 0 0 1 7 0v3" /></svg></span>
        : <><b>{answer?.score ? <Figure a={answer.score[0]} b={answer.score[1]} size={22} /> : answer?.said ?? "–"}</b>{tone === "hit" && answer ? <em>+{answer.points}</em> : tone === "miss" ? <span className="sr-only">wrong</span> : null}</>}
    </span>
  );
}
