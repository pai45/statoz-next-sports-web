"use client";

import { useState, type MouseEvent, type ReactNode } from "react";

import type { SportMatch } from "@/domain/matches";

import { TeamBadge } from "../components/team-badge";
import { Section } from "./parts";
import s from "./match-page.module.css";

type Side = "home" | "away";
/** One shot, already placed: `left` and `top` in percent of its half, with the goal or the basket at the top. */
export type Spot = {
  id: string;
  side: Side;
  left: number;
  top: number;
  /** goal and made went in, saved was on target, anything else is an outline. */
  outcome: string;
  scored: boolean;
  /** What stands for it, when it is more than a dot. */
  mark?: ReactNode;
  /** When it was and who took it, and what came of it. */
  who: string;
  how: string;
};

type Ground = { /** The lines, drawn from the goal end. */ lines: ReactNode; /** What the drawing is measured in. */ box: string };

/** Where every shot was taken from, a half each. Tap one, or step through them, to see who and when. */
export function ShotMap({ match, spots, ground, count, legend }: { match: SportMatch; spots: Spot[]; ground: Ground; count: (spots: Spot[], side: Side) => ReactNode; legend: ReactNode }) {
  const [picked, setPicked] = useState<string | null>(null);
  const chosen = spots.find((spot) => spot.id === picked);
  return (
    <Section title="Shots" wide>
      <div className={s.halves}>
        {(["home", "away"] as const).map((side) => <Half key={side} team={match[side]} side={side} spots={spots.filter((spot) => spot.side === side)} ground={ground} count={count} picked={picked} onPick={setPicked} />)}
      </div>
      <p className={s.key} aria-live="polite">{chosen ? <strong>{chosen.who} <span>{chosen.how}</span></strong> : legend}</p>
    </Section>
  );
}

function Half({ team, side, spots, ground, count, picked, onPick }: { team: SportMatch["home"]; side: Side; spots: Spot[]; ground: Ground; count: (spots: Spot[], side: Side) => ReactNode; picked: string | null; onPick: (id: string | null) => void }) {
  // The ones that went in are drawn last, so nothing covers them.
  const order = [...spots].sort((a, b) => Number(a.scored) - Number(b.scored));
  const pick = (event: MouseEvent<HTMLButtonElement>) => {
    // From the keyboard there is no point to pick from, so each press moves to the next shot.
    if (event.detail === 0) return onPick(spots[(spots.findIndex((spot) => spot.id === picked) + 1) % spots.length]?.id ?? null);
    const box = event.currentTarget.getBoundingClientRect();
    const away = (spot: Spot) => Math.hypot((spot.left / 100) * box.width - (event.clientX - box.left), (spot.top / 100) * box.height - (event.clientY - box.top));
    const nearest = [...spots].sort((a, b) => away(a) - away(b))[0];
    onPick(nearest && away(nearest) < 32 && nearest.id !== picked ? nearest.id : null);
  };
  return (
    <button type="button" className={s.halfPitch} data-side={side} onClick={pick} aria-label={`${team.name}: ${spots.length} shots, ${spots.filter((spot) => spot.scored).length} scored. Press to step through them.`}>
      <svg viewBox={ground.box} preserveAspectRatio="none" aria-hidden="true">{ground.lines}</svg>
      {order.map((spot) => <span key={spot.id} data-outcome={spot.outcome} data-picked={spot.id === picked || undefined} style={{ left: `${spot.left}%`, top: `${spot.top}%` }}>{spot.mark}</span>)}
      <em aria-hidden="true"><TeamBadge team={team} size={30} />{count(spots, side)}</em>
    </button>
  );
}
