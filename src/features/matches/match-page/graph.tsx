import type { ReactNode } from "react";

import { Coin } from "./parts";
import type { YourAnswer } from "./your-match";
import s from "./match-page.module.css";

/** Keeps anything that sits on the line inside the page. */
export const within = (percent: number) => `clamp(13px, ${percent}%, 100% - 13px)`;

type Props = {
  /** What the drawing shows, for anyone who cannot see it. */
  label: string;
  /** The drawing itself, in a 1000 by 200 box that fills the width. */
  children: ReactNode;
  /** Where the game pauses, in percent: half time, the end of a quarter. */
  seams?: number[];
  /** Where a live match has got to. */
  now?: number;
  /** Goals, cards and wickets, on top of the drawing. */
  marks?: ReactNode;
  answers: YourAnswer[];
  /** Where on the line an answer was decided, in percent, or null when it is not on it. */
  placeOf: (at: string) => number | null;
  /** Both sides from the bottom up, rather than one above and one below. */
  climbs?: boolean;
};

/** The match's own graph, with your decided answers as coins on its time line. */
export function Graph({ label, children, seams = [], now, marks, answers, placeOf, climbs }: Props) {
  const pins = new Map<number, YourAnswer[]>();
  for (const answer of answers) {
    const place = answer.at ? placeOf(answer.at) : null;
    if (place != null) pins.set(place, [...(pins.get(place) ?? []), answer]);
  }
  return (
    <div className={s.wave} data-climbs={climbs || undefined}>
      <div className={s.plot}>
        <svg viewBox="0 0 1000 200" preserveAspectRatio="none" role="img" aria-label={label}>{children}</svg>
        {seams.map((seam) => <span key={seam} className={s.half} style={{ left: `${seam}%` }} />)}
        {now == null ? null : <span className={s.head} style={{ left: `${now}%` }} />}
        {marks}
      </div>
      <div className={s.pins}>
        {[...pins].map(([place, list]) => (
          // Several coins on one moment run back from the end of the line, never past it.
          <span key={place} className={s.pin} data-late={place > 80 || undefined} style={{ left: within(place) }}>
            {list.map((answer) => <Coin key={answer.id} mark={answer.mark} small label={`${answer.label}: ${answer.answer}`} />)}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Each side's colour, strongest furthest from the middle line. */
export function SideFills({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}h`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--home)" /><stop offset="1" stopColor="var(--home)" stopOpacity=".22" /></linearGradient>
      <linearGradient id={`${id}a`} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="var(--away)" /><stop offset="1" stopColor="var(--away)" stopOpacity=".22" /></linearGradient>
    </defs>
  );
}
