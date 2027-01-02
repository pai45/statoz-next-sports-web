"use client";

import { useState } from "react";

import type { SportTeam } from "@/domain/matches";

import { mostGoals } from "../calls";
import s from "./score-tiles.module.css";

/** set: yours, not submitted · gold: yours, and in · plain: nobody's, or the real score · sealed: a result to open. */
export type TileTone = "empty" | "set" | "gold" | "plain" | "sealed";

const face = (goals: number | null) => goals ?? "?";

/** One half of a scoreboard. Another figure drops over the old one. */
export function Tile({ goals, tone, late }: { goals: number | null; tone: TileTone; /** Comes a moment after the other side's. */ late?: boolean }) {
  const [flap, setFlap] = useState({ now: goals, was: goals, turn: 0 });
  if (flap.now !== goals) setFlap({ now: goals, was: flap.now, turn: flap.turn + 1 });
  const { now, was, turn } = flap;
  return (
    <span className={s.tile} data-tone={tone} data-late={late || undefined} data-long={(goals ?? 0) > 9 || undefined} aria-hidden="true">
      <span className={s.top}><b>{face(now)}</b></span>
      <span className={s.low}><b>{face(turn ? was : now)}</b></span>
      {turn ? <span key={`t${turn}`} className={`${s.top} ${s.falls}`}><b>{face(was)}</b></span> : null}
      {turn ? <span key={`l${turn}`} className={`${s.low} ${s.lands}`}><b>{face(now)}</b></span> : null}
    </span>
  );
}

const Chevron = ({ up }: { up?: boolean }) => <svg viewBox="0 0 24 12" aria-hidden="true"><path d={up ? "M3 10 12 2.5l9 7.5" : "M3 2l9 7.5L21 2"} /></svg>;

/** A side's goals: a tap above the tile adds one, a tap below takes one away. Without `onStep` it can only be read. */
export function Stepper({ team, goals, tone, late, onStep }: { team: SportTeam; goals: number | null; tone: TileTone; late?: boolean; onStep?: (by: 1 | -1) => void }) {
  return (
    <span className={s.step}>
      {onStep ? <button type="button" className={s.up} disabled={goals != null && goals >= mostGoals} aria-label={`Add a goal for ${team.name}`} onClick={() => onStep(1)}><Chevron up /></button> : null}
      <Tile goals={goals} tone={tone} late={late} />
      {onStep ? <button type="button" className={s.down} disabled={goals === 0} aria-label={`Take a goal from ${team.name}`} onClick={() => onStep(-1)}><Chevron /></button> : null}
    </span>
  );
}
