"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import type { SportMatch } from "@/domain/matches";
import { isScoreline } from "@/domain/predictions";
import { sportOrder, type Sport } from "@/domain/sports";
import { useFantasy } from "@/features/fantasy/state/fantasy-store";
import { GameScene } from "@/features/games/components/game-scenes";
import { todayKey } from "@/features/games/daily/day";
import { useDailyBoard, useDailyRecords } from "@/features/games/daily/daily-status";
import { Podium } from "@/features/games/hub/podium";
import { quizTitle } from "@/features/games/hub/rows";
import type { GameId } from "@/features/games/types";
import { gameGlyphs } from "@/features/matches/components/match-ticket";
import matchTicket from "@/features/matches/components/match-ticket.module.css";
import { SportIcon } from "@/features/matches/components/sport-icon";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { sideColors } from "@/features/matches/match-page/colors";
import { useKickoff } from "@/features/matches/match-page/hero";
import { css } from "@/features/matches/match-page/parts";
import { raceName } from "@/features/matches/short-names";
import { glyphOf } from "@/features/matches/ticket";
import { predictionFor, usePredictions } from "@/features/predictions/state/prediction-store";
import { usePlayerStanding } from "@/features/profile/state/player-standing";
import { useProfileIdentity } from "@/features/profile/state/profile-identity";
import { dailyGamesFor, gameRegistry } from "@/mocks/games";
import { quizForMatch, quizzesForMatch, sportFixtures } from "@/mocks/matches";
import { Face, Key, Modal } from "@/shared/ui";

import { fiveHref, matchDuelHref } from "../book";
import { quizShort, yourScore } from "../play";
import { duelIdFor, startDuel, useFriendDuels, type DuelOn } from "../store";
import { friendFace, friendLevel, Vs } from "./parts";
import s from "./duels.module.css";

/** What is chosen. Five Questions is a duel from the start and keeps its own record. */
type Choice = { name: string; on: DuelOn | { kind: "five"; sport: Sport }; art?: GameId; match?: SportMatch };

/** Tennis has no games or matches to duel on here. */
const sports = sportOrder.filter((sport) => sport !== "tennis");
const sportLabel: Record<Sport, string> = { football: "Football", cricket: "Cricket", basketball: "Basketball", motorsport: "F1", tennis: "Tennis" };
/** As many coming matches as one look takes in. */
const shownMatches = 8;

/** What to duel a friend in: any quiz of today, or any match that has not started. Then the two of you, face to face. */
export function DuelChooser({ friend, fantasy, onClose }: { friend: string; /** The matches with a fantasy team still to pick. */ fantasy: readonly string[]; onClose: () => void }) {
  const { primarySport } = useProfileIdentity();
  const [kind, setKind] = useState<"quiz" | "match">("quiz");
  const [sport, setSport] = useState<Sport>(primarySport && primarySport !== "tennis" ? primarySport : "football");
  const [pick, setPick] = useState<Choice | null>(null);
  const Panel = kind === "quiz" ? Quizzes : Matches;
  return (
    <>
      <Modal title={`Duel ${friend}`} size="full" onClose={onClose}>
        <div className={s.choose}>
          <div className={s.switch} role="group" aria-label="Duel in">
            {(["quiz", "match"] as const).map((one) => <button key={one} type="button" aria-pressed={one === kind} onClick={() => setKind(one)}>{one === "quiz" ? "A quiz" : "A match"}</button>)}
          </div>
          <div className={s.sports} role="group" aria-label="Sport">
            {sports.map((one) => <button key={one} type="button" aria-label={sportLabel[one]} aria-pressed={one === sport} onClick={() => setSport(one)}><SportIcon sport={one} size={26} aria-hidden /></button>)}
          </div>
          <Panel key={sport} friend={friend} sport={sport} fantasy={fantasy} onPick={setPick} />
        </div>
      </Modal>
      {pick ? <FaceOff friend={friend} pick={pick} onBack={() => setPick(null)} onSent={onClose} /> : null}
    </>
  );
}

type PanelProps = { friend: string; sport: Sport; fantasy: readonly string[]; onPick: (pick: Choice) => void };

function Quizzes({ friend, sport, onPick }: PanelProps) {
  const day = todayKey(), board = useDailyBoard(day), duels = useFriendDuels();
  // One duel a day on each quiz with the same friend, so those already sent are gone from here.
  const games = dailyGamesFor(sport).filter((game) => gameRegistry[game].format !== "daily-quiz" && !duels.some(({ id }) => id === duelIdFor(friend, { kind: "daily", game, day })));
  const art = dailyGamesFor(sport).find((game) => gameRegistry[game].format === "daily-quiz");
  return (
    <ul className={s.podiums}>
      {art ? <li><Podium game={art} status={{ state: "new" }} title="Five Questions" onPick={() => onPick({ name: "Five Questions", on: { kind: "five", sport }, art })} /></li> : null}
      {games.map((game) => <li key={game}><Podium game={game} status={board.statusOf(game)} title={quizTitle(game)} onPick={() => onPick({ name: quizTitle(game), on: { kind: "daily", game, day }, art: game })} /></li>)}
    </ul>
  );
}

function Matches({ friend, sport, fantasy, onPick }: PanelProps) {
  const matches = useMemo(() => sportFixtures.filter((match) => match.sport === sport && match.status === "scheduled" && quizzesForMatch(match).length).sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff)).slice(0, shownMatches), [sport]);
  if (!matches.length) return <p className={s.none}>No matches coming up</p>;
  return <ul className={s.fixtures}>{matches.map((match) => <li key={match.id}><Fixture match={match} friend={friend} fantasy={fantasy.includes(match.id)} onPick={onPick} /></li>)}</ul>;
}

const shirt = <path d="M8 4 3.5 7l2 4L8 10v10h8V10l2.5 1 2-4L16 4c-1 2-2.3 2.6-4 2.6S9 6 8 4Z" />;

/** The match card with its games on the stub, each to be pressed. */
function Fixture({ match, friend, fantasy, onPick }: { match: SportMatch; friend: string; fantasy: boolean; onPick: (pick: Choice) => void }) {
  const router = useRouter();
  const duels = useFriendDuels();
  const { time, day } = useKickoff(match);
  const race = match.sport === "motorsport", colors = sideColors({ match });
  const name = race ? raceName(match.home.name) : `${match.home.name} v ${match.away.name}`;
  const games = [
    ...quizzesForMatch(match).map((quiz) => ({ id: quiz.id, name: quizShort(quiz), short: quizShort(quiz).replace(/^Match /, ""), tone: isScoreline(quiz) ? "gold" : "violet", glyph: gameGlyphs[glyphOf(match, quiz)], on: { kind: "match", matchId: match.id, quizId: quiz.id } satisfies DuelOn })),
    ...(fantasy ? [{ id: "fantasy", name: "Fantasy", short: "Fantasy", tone: "lime", glyph: shirt, on: { kind: "fantasy", matchId: match.id } satisfies DuelOn }] : []),
  ];
  return (
    <div className={matchTicket.ticket} data-sport={match.sport} role="group" aria-label={name} style={css({ "--a": colors.home, "--b": colors.away, "--stub": "50px", "--done": "0%", height: 142, translate: "none" })}>
      <span className={s.fixture}>
        <TeamBadge team={match.home} size={50} />
        <span className={s.when}>{race ? <strong>{name}</strong> : null}<time dateTime={match.kickoff}>{time}</time><small>{day}</small></span>
        {race ? null : <TeamBadge team={match.away} size={50} />}
      </span>
      <span className={s.games}>
        {games.map((game) => (
          <button key={game.id} type="button" data-tone={game.tone} aria-label={`${game.name}, ${name}`}
            onClick={() => (duels.some(({ id }) => id === duelIdFor(friend, game.on)) ? router.push(matchDuelHref(friend, match.id, game.id)) : onPick({ name: game.name, on: game.on, match }))}>
            <svg viewBox="0 0 24 24" aria-hidden="true">{game.glyph}</svg><span>{game.short}</span>
          </button>
        ))}
      </span>
    </div>
  );
}

/** Where a press on the main key leads, and what it is called. Without an address your score is already in. */
function useWayIn(friend: string, { on, match }: Choice): { word: string; mine?: string; href?: string } {
  const daily = useDailyRecords(), predictions = usePredictions(), { entries } = useFantasy();
  if (on.kind === "five") return { word: "Play", href: fiveHref(friend, on.sport) };
  if (on.kind === "daily") {
    const mine = yourScore(daily, on.game, on.day);
    return mine ? { word: "Send", mine: mine.said } : { word: "Play", href: gameRegistry[on.game].href };
  }
  if (on.kind === "fantasy") return entries[on.matchId]?.team ? { word: "Duel", href: matchDuelHref(friend, on.matchId, "fantasy") } : { word: "Pick your team", href: `/matches/${on.matchId}/fantasy` };
  const quiz = match && quizForMatch(match, on.quizId), entry = predictionFor(predictions, on.matchId, on.quizId);
  return quiz?.questions.every(({ id }) => entry?.answers[id] != null) ? { word: "Duel", href: matchDuelHref(friend, on.matchId, on.quizId) } : { word: "Play", href: `/matches/${on.matchId}/predict/${on.quizId}` };
}

function FaceOff({ friend, pick, onBack, onSent }: { friend: string; pick: Choice; onBack: () => void; onSent: () => void }) {
  const router = useRouter();
  const { avatarSrc, level } = usePlayerStanding();
  const { word, mine, href } = useWayIn(friend, pick);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { const node = dialog.current!; node.showModal(); return () => node.close(); }, []);

  function go() {
    if (pick.on.kind !== "five") startDuel(friend, pick.on);
    if (href) router.push(href);
    else onSent();
  }

  return (
    <dialog ref={dialog} className={s.off} aria-label={`${pick.name} against ${friend}`} onCancel={(event) => { event.preventDefault(); onBack(); }}>
      <div>
        <button type="button" className={s.back} aria-label="Back to the games" onClick={onBack}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg></button>
        <h2>{pick.name}</h2>
        <div className={s.what}>
          {pick.match ? <span><TeamBadge team={pick.match.home} size={92} />{pick.match.sport === "motorsport" ? null : <TeamBadge team={pick.match.away} size={92} />}</span> : <span><GameScene game={pick.art!} animate={false} /></span>}
        </div>
        <div className={s.facing}>
          <span><Face src={avatarSrc} size={124} you level={level} /><b>You</b>{mine ? <strong>{mine}</strong> : null}</span>
          <Vs size={34} />
          <span><Face src={friendFace(friend)} size={124} level={friendLevel(friend)} /><b>{friend}</b>{mine ? <strong>?</strong> : null}</span>
        </div>
        <div className={s.go}><Key onPress={go}>{word}</Key></div>
      </div>
    </dialog>
  );
}
