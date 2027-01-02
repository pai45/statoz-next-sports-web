"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { LockIcon } from "@statoz/design-system/web";
import type { SportMatch } from "@/domain/matches";
import { RivalAvatar } from "@/features/leaderboard/components/rank-parts";
import { usePlayerStanding } from "@/features/profile/state/player-standing";
import { boardPlaceFor } from "@/features/predictions/state/prediction-store";
import { lockCountdown } from "@/features/predictions/lock-countdown";
import { matchDemoAnchor } from "@/mocks/matches/anchor";
import { useDemoNow } from "@/shared/hooks";

import { TeamBadge } from "../components/team-badge";
import { Go, coverStyles as c } from "./covers";
import { ordinal } from "./labels";
import { Coin } from "./parts";
import type { YourMatch } from "./your-match";
import s from "./match-page.module.css";

type Props = { match: SportMatch; next?: SportMatch; yours: YourMatch; hydrated: boolean; onPlayTab: boolean; onPlay: () => void; onReveal: (quizId: string) => void };

/**
 * Your plate, under the header on every tab: how your answers are doing and the
 * one thing to do next. A match you did not play has nothing of yours to show,
 * so the plate offers the next one you still can.
 */
export function YourMatchStrip({ match, next, yours, hydrated, onPlayTab, onPlay, onReveal }: Props) {
  const { displayName, avatarSrc } = usePlayerStanding();
  const { state, ready, ranked } = yours;
  if (hydrated && state === "missed") return next ? <NextMatch match={next} /> : <NoPlate />;
  const told = state === "playing" || state === "settled";
  const place = told && ranked ? boardPlaceFor(match, ranked.quiz, ranked.good, ranked.answers.filter((answer) => answer.answer != null).length) : null;
  // A quiz nobody can enter any more has nothing to show, so only the ones you played keep their coins.
  const shown = yours.quizzes.filter((entry) => entry.state !== "missed");
  const entered = yours.quizzes.filter((entry) => entry.state === "in").length;
  // Looking back at your answers is the Play tab's job; the plate only ever offers the next move.
  const action = onPlayTab ? null
    : state === "ready" && ready ? { label: "Reveal", run: () => onReveal(ready.quiz.id) }
    : state === "open" || state === "started" ? { label: "Play", run: onPlay }
    : null;
  return (
    <Plate label="Your match" ready={hydrated} glow={hydrated && state === "ready"}>
      <div className={s.yoursLead}>
        <RivalAvatar name={displayName} src={avatarSrc} size={40} />
        <strong>
          {!hydrated ? " "
            : told ? <><b>{yours.good}</b> of {yours.total} {state === "playing" ? "on track" : "right"}</>
            : { ready: "Results are in", open: "Make your calls", started: entered ? `${entered} of ${yours.quizzes.length} played` : "Not finished", in: "You’re in", missed: "" }[state]}
        </strong>
      </div>
      <div className={s.coins}>
        {hydrated ? shown.map((entry, group) => (
          <span key={entry.quiz.id}>{entry.answers.map((answer, index) => <Coin key={answer.id} index={index + group * 4} mark={answer.mark} label={`${answer.label}${answer.answer ? `: ${answer.answer}` : ""}`} />)}</span>
        )) : null}
      </div>
      <div className={s.yoursEnd}>
        {match.status === "scheduled" ? <LocksIn match={match} /> : hydrated && told ? <span className={s.gain}>{place ? <span title={`${ordinal(place.rank)} of ${place.fieldSize}`}>{ordinal(place.rank)}</span> : null}<b>+{yours.xp} XP</b></span> : null}
        {hydrated && action ? <button type="button" className={c.play} onClick={action.run}><Go>{action.label}</Go></button> : null}
      </div>
    </Plate>
  );
}

function Plate({ label, ready, glow, next, children }: { label: string; ready: boolean; glow?: boolean; next?: boolean; children: ReactNode }) {
  return <section className={s.yours} aria-label={label} data-ready={ready || undefined} data-glow={glow || undefined} data-next={next || undefined}><div className={s.yoursInner}>{children}</div></section>;
}

const NoPlate = () => <span className={s.noPlate} aria-label="Your match" role="group" data-ready />;

function NextMatch({ match }: { match: SportMatch }) {
  const now = useDemoNow(matchDemoAnchor);
  if (now != null && Date.parse(match.kickoff) <= now) return <NoPlate />;
  // A race has a field, not a second side.
  const race = match.sport === "motorsport";
  return (
    <Plate label="Your match" ready next>
      <div className={s.yoursLead}><strong>{race ? match.home.name : "Next up"}</strong></div>
      {race ? <div /> : <div className={s.nextCrests} role="img" aria-label={`${match.home.name} v ${match.away.name}`}><TeamBadge team={match.home} size={40} /><TeamBadge team={match.away} size={40} /></div>}
      <div className={s.yoursEnd}><LocksIn match={match} /><Link className={c.play} href={`/matches/${match.id}`}><Go>Play</Go></Link></div>
    </Plate>
  );
}

function LocksIn({ match }: { match: SportMatch }) {
  const now = useDemoNow(matchDemoAnchor);
  const left = now == null ? null : Date.parse(match.kickoff) - now;
  const locked = left != null && left <= 0;
  return <span className={s.lock} role="img" aria-label={locked ? "Locked" : left == null ? undefined : `Locks in ${lockCountdown(left)}`}><LockIcon size={15} aria-hidden />{locked ? null : <b>{left == null ? " " : lockCountdown(left)}</b>}</span>;
}
