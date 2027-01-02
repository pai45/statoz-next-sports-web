import Link from "next/link";
import type { ReactNode } from "react";

import { css } from "@/features/matches/match-page/parts";

import s from "./dials.module.css";

/** Three of them in a row, as wide as the card they stand in lets them be. */
export const Dials = ({ children, className = "" }: { children: ReactNode; className?: string }) => <ul className={`${s.dials} ${className}`}>{children}</ul>;

const ring = "M50 4H69L96 31V69L69 96H31L4 69V31L31 4Z";

/** How often somebody is right, round the same octagon as every face and medal. With an address it opens all of it. */
export function Dial({ label, tone, good, of, percent = of ? Math.round((100 * good) / of) : 0, word, href }: {
  label: string;
  tone: string;
  good: number;
  of: number;
  /** Where it is known without the two counts. */
  percent?: number;
  /** What the good ones are, for somebody who hears the page: "right", "won". */
  word?: string;
  href?: string;
}) {
  const inside = (
    <>
      <span className={s.dial}>
        <svg viewBox="0 0 100 100" aria-hidden><path d={ring} />{percent ? <path d={ring} pathLength={100} strokeDasharray={`${percent} 100`} /> : null}</svg>
        <b>{of ? <>{percent}<small>%</small></> : "–"}</b>
      </span>
      <strong>{label}</strong>
      <small>{of ? `${good} of ${of}` : "Not yet"}</small>
    </>
  );
  return (
    <li style={css({ "--tone": tone })}>
      {href ? <Link href={href} className={s.one} aria-label={of ? `${label}: ${good} of ${of}${word ? ` ${word}` : ""}, ${percent}%` : `${label}: not yet`}>{inside}</Link> : <div className={s.one}>{inside}</div>}
    </li>
  );
}
