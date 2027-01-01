import type { CSSProperties } from "react";

import { formatInt } from "@/shared/utils";

import s from "./pull.module.css";

/** One bar pulled from both ends, in a `dl`: whoever is ahead holds more of it. */
export function Pull({ label, mine, theirs, unit = "", lower = false }: { label: string; mine: number; theirs: number; unit?: string; /** Less is better, as with a place on a board. */ lower?: boolean }) {
  const held = lower ? theirs : mine, share = mine + theirs ? held / (mine + theirs) : 0.5;
  return (
    <div className={s.pull} style={{ "--mine": `${share * 100}%` } as CSSProperties}>
      <dt>{label}</dt>
      <dd data-ahead={(lower ? mine <= theirs : mine >= theirs) || undefined}><span className="sr-only">You </span>{formatInt(mine)}{unit}</dd>
      <dd data-ahead={(lower ? theirs <= mine : theirs >= mine) || undefined}><span className="sr-only">Them </span>{formatInt(theirs)}{unit}</dd>
    </div>
  );
}
