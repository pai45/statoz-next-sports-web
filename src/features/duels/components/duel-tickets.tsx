"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import type { SportMatch } from "@/domain/matches";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { usePlayerStanding } from "@/features/profile/state/player-standing";
import { Face, SmallKey } from "@/shared/ui";

import type { DuelView } from "../book";
import { FiveLights, friendFace, Live, MatchLine, toneOf, verdict, Vs } from "./parts";
import s from "./duels.module.css";

/** What is under each face: the score as far as it may be known. */
function scoresOf({ state, mine, theirs, result }: DuelView): [string, string] | null {
  if (state === "reveal") return ["?", "?"];
  if (state === "theirs") return [mine ?? "?", "?"];
  return (state === "live" || state === "over") && mine !== undefined && theirs !== undefined && (state === "live" || result) ? [mine, theirs] : null;
}

const stateText = (view: DuelView) => ({ yours: "your turn", theirs: `waiting for ${view.friend}`, sealed: "both in, before the start", live: "the match is on", reveal: "ready to reveal", over: view.result ? verdict(view.result, view.friend) : "over" })[view.state];

/** One or several duels that are not over yet. One alone gets a plate the width of the page. */
export function DuelsNow({ views }: { views: DuelView[] }) {
  if (views.length === 1) return <DuelPlate view={views[0]} />;
  return <ul className={s.tickets}>{views.map((view) => <li key={view.id}><DuelTicket view={view} /></li>)}</ul>;
}

/** Two players either side of a slanted cut, and the one thing to press between them. */
function DuelPlate({ view }: { view: DuelView }) {
  const { friend, name, state, match, marks, result, href, reveal } = view;
  const { avatarSrc } = usePlayerStanding();
  const scores = scoresOf(view), lost = result === "won" ? 1 : result === "lost" ? 0 : undefined;
  const under = (side: 0 | 1) => (scores ? <strong className={s.score} data-open={scores[side] === "?" || undefined} data-lost={lost === side || undefined}>{scores[side]}</strong> : marks ? <FiveLights marks={side ? marks : undefined} /> : null);
  return (
    <section className={s.plate} data-hot={state === "yours" || state === "reveal" || undefined} aria-label={`${name} duel with ${friend}, ${stateText(view)}`}>
      <span className={s.person}><Face src={avatarSrc} size={76} you /><b>You</b>{under(0)}</span>
      <span className={s.between}>
        <small>{name}</small>
        {match ? <MatchLine match={match} sealed={state === "reveal"} /> : <Vs size={30} />}
        {state === "yours" ? <SmallKey gold href={href} label={`Play ${name} against ${friend}`}>Play</SmallKey>
          : state === "reveal" ? (reveal ? <SmallKey gold onPress={reveal} label={`Reveal your duel with ${friend}`}>Reveal</SmallKey> : <SmallKey gold href={href} label={`Reveal your duel with ${friend}`}>Reveal</SmallKey>)
          : state === "over" ? <b data-tone={toneOf(result)} role="status">{verdict(result!, friend)}</b>
          : state === "theirs" ? <b>{friend}’s turn</b>
          : <SmallKey href={href} label={`Open your ${name} duel with ${friend}`}>Open</SmallKey>}
      </span>
      <span className={s.person}><Face src={friendFace(friend)} size={76} /><b>{friend}</b>{under(1)}</span>
    </section>
  );
}

/** The same on a ticket, in the match card's shape, for when there are several. */
function DuelTicket({ view }: { view: DuelView }) {
  const { friend, name, state, match, result, href, reveal } = view;
  const { avatarSrc } = usePlayerStanding();
  const scores = scoresOf(view), lost = result === "won" ? 1 : result === "lost" ? 0 : undefined, size = scores ? 50 : 56;
  const person = (side: 0 | 1) => (
    <span><Face src={side ? friendFace(friend) : avatarSrc} size={size} you={!side} />{scores ? <strong className={s.score} data-open={scores[side] === "?" || undefined} data-lost={lost === side || undefined}>{scores[side]}</strong> : null}</span>
  );
  const body = (
    <>
      <span className={s.top}><span>{name}</span>{!match ? null : state === "live" ? <Live match={match} /> : state === "sealed" ? null : <Sides match={match} />}</span>
      <span className={s.pair}>{person(0)}<i style={{ height: size }}><Vs size={17} /></i>{person(1)}</span>
      <span className={s.stub}>
        {state === "yours" || state === "reveal" ? <span className={s.tear}>{state === "yours" ? "Play" : "Reveal"}<i /></span>
          : state === "over" ? <b data-tone={toneOf(result)} role="status">{verdict(result!, friend)}</b>
          : match ? <MatchLine match={match} />
          : <b>{friend}’s turn</b>}
      </span>
    </>
  );
  const shared = { className: s.ticket, "data-hot": state === "yours" || state === "reveal" || undefined, "aria-label": `${name} duel with ${friend}, ${stateText(view)}` };
  return <Press href={state === "over" || state === "theirs" || reveal ? undefined : href} onPress={state === "reveal" ? reveal : undefined} {...shared}>{body}</Press>;
}

/** Which match it is, where the stub is taken. */
const Sides = ({ match }: { match: SportMatch }) => <span className={s.sides}><TeamBadge team={match.home} size={22} />{match.sport === "motorsport" ? null : <TeamBadge team={match.away} size={22} />}</span>;

/** A link, a button or neither, drawn the same. */
function Press({ href, onPress, children, ...shared }: { href?: string; onPress?: () => void; className: string; "aria-label": string; children: ReactNode }) {
  if (href) return <Link href={href} {...shared}>{children}</Link>;
  return onPress ? <button type="button" onClick={onPress} {...shared}>{children}</button> : <div role="group" {...shared}>{children}</div>;
}
