"use client";

import { useState } from "react";

import { ArrowRightIcon } from "@statoz/design-system/web";
import { Oz } from "@/features/matches/match-page/covers";
import { formatInt } from "@/shared/utils";

import { Crest } from "./guide-pictures";
import s from "./how-to-play.module.css";

/** What it takes to win 100, which is also how likely it is. */
const chance = { yes: 41, no: 59 };
const most = 20;

/** A pick to play with: no coins leave anybody's wallet here. */
export function TryPick() {
  const [side, setSide] = useState<"yes" | "no">("yes"), [steps, setSteps] = useState(4);
  const into = chance[side] * steps, out = 100 * steps;
  return (
    <div className={s.try}>
      <p><Crest of="epl/liv" size={34} />Will Liverpool win?</p>
      <div className={s.sides} role="group" aria-label="Your answer">{(["yes", "no"] as const).map((one) => <button key={one} type="button" aria-pressed={one === side} onClick={() => setSide(one)}>{one === "yes" ? "Yes" : "No"}<b>{chance[one]}%</b></button>)}</div>
      <input type="range" min={1} max={most} value={steps} aria-label="How many coins" aria-valuetext={`${into} coins`} style={{ "--at": `${((steps - 1) / (most - 1)) * 100}%` } as React.CSSProperties} onChange={(event) => setSteps(Number(event.target.value))} />
      <div className={s.pays} aria-live="polite">
        <span><small>You put in</small><b><Oz />{formatInt(into)}</b></span>
        <ArrowRightIcon size={24} aria-hidden />
        <span><small>If you’re right</small><b data-gold><Oz />{formatInt(out)}</b></span>
      </div>
    </div>
  );
}
