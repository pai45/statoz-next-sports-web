"use client";

import Link from "next/link";

import { accentVar } from "@statoz/design-system/web";
import type { SportMatch } from "@/domain/matches";
import { quizMaxReward, type PredictionQuiz } from "@/domain/predictions";
import type { Sport } from "@/domain/sports";
import { useRequireAuth } from "@/features/auth";
import { GameScene } from "@/features/games/components/game-scenes";
import type { GameId } from "@/features/games/types";
import { gameRegistry } from "@/mocks/games";
import { motorsportWeekendFor } from "@/mocks/matches";
import { publicAsset } from "@/shared/config/base-path";

import { sideColors } from "../match-page/colors";
import { Cover, Go, Prize, coverStyles as c } from "../match-page/covers";
import { useStart } from "../match-page/hero";
import { css } from "../match-page/parts";
import { raceName, shortTeamName } from "../short-names";
import { TeamBadge } from "./team-badge";
import s from "./play-covers.module.css";

/** Three stars are what a perfect set earns. */
const Stars = () => <svg className={s.stars} viewBox="0 0 66 20" aria-hidden="true">{[0, 23, 46].map((x) => <path key={x} transform={`translate(${x} 0)`} d="m10 .8 2.8 6 6.5.8-4.8 4.5 1.3 6.5L10 15.4 4.2 18.6l1.3-6.5L.7 7.6l6.5-.8Z" />)}</svg>;

/** A sport's own quiz, in the colour it wears on the Quiz tab. The whole cover is the way in. */
export function SportQuizCover({ sport, short = false }: { sport: Sport; /** Under a heading that says quiz, its name is only the sport. */ short?: boolean }) {
  const requireAuth = useRequireAuth();
  const game = `${sport}-quiz` as GameId, entry = gameRegistry[game];
  if (!entry) return null;
  const title = entry.title.charAt(0) + entry.title.slice(1).toLowerCase();
  const questions = /^\d+(?= Q\b)/.exec(entry.meta ?? "")?.[0];
  return (
    <Link href={entry.href} className={s.whole} style={css({ "--game": accentVar(entry.accent) })} aria-label={`Play the ${title}`}
      onClick={(event) => { if (!requireAuth({ intent: "play", message: `Log in to play ${title}.`, returnTo: entry.href })) event.preventDefault(); }}>
      <Cover sport={sport} tone="violet" title={short ? title.replace(/ quiz$/, "") : title} name={title} about={questions ? { text: `${questions} questions` } : undefined} foot={<><Stars /><span className={c.play}><Go>Play</Go></span></>}>
        <div className={s.scene}><GameScene game={game} /></div>
      </Cover>
    </Link>
  );
}

/** A match still to predict, as its poster: who meets whom or which race it is, when, and the XP in it. */
export function PredictionCover({ match, quiz }: { match: SportMatch; quiz: PredictionQuiz }) {
  const start = useStart(match.kickoff);
  const race = match.sport === "motorsport";
  const about = race ? raceName(match.home.name) : `${match.home.name} v ${match.away.name}`;
  const xp = quizMaxReward(quiz);
  return (
    <Link href={`/matches/${match.id}/predict/${quiz.id}`} className={s.whole} aria-label={`Predict ${about}, ${start}: ${quiz.title}, up to ${xp} XP`}>
      <Cover sport={match.sport} tone="violet" title={race ? quiz.title : quiz.title.replace(/ Quiz$/, "")} about={{ text: "", starts: match.kickoff }} foot={<><Prize xp={xp} /><span className={c.play}><Go>Play</Go></span></>}>
        {race ? <Circuit match={match} name={about} /> : <Versus match={match} />}
      </Cover>
    </Link>
  );
}

/** Both sides, each lit in its own colour. */
function Versus({ match }: { match: SportMatch }) {
  const colors = sideColors({ match });
  return (
    <div className={s.versus} style={css({ "--a": colors.home, "--b": colors.away })}>
      {[match.home, match.away].map((team) => <span key={team.id}><TeamBadge team={team} size={64} /><b>{shortTeamName(match.sport, team)}</b></span>)}
    </div>
  );
}

function Circuit({ match, name }: { match: SportMatch; name: string }) {
  const track = motorsportWeekendFor(match)?.track;
  return <div className={s.circuit}>{track ? <i style={css({ "--track": `url("${publicAsset(track)}")` })} /> : null}<b>{name}</b></div>;
}
