import type { CSSProperties, ReactNode } from "react";

import type { MatchDetailStat, SportMatch } from "@/domain/matches";

import { TeamBadge } from "../components/team-badge";
import type { CoinMark } from "./your-match";
import s from "./match-page.module.css";

export const css = (vars: Record<string, string | number>) => vars as CSSProperties;

/** A side's last five as chips. What each game was is in its tooltip. */
export function FormRow({ team, games, order = "" }: { team: SportMatch["home"]; games: Array<{ result: string; about?: string }>; /** Said only where the feed gives the dates. */ order?: string }) {
  return (
    <div className={s.formRow}>
      <TeamBadge team={team} size={30} />
      <ol aria-label={`${team.name}, last five${order}`}>{games.map(({ result, about }, index) => <li key={index} data-result={result} title={about}>{result}</li>)}</ol>
    </div>
  );
}

export function Section({ title, children, end, wide }: { title: string; children: ReactNode; end?: ReactNode; wide?: boolean }) {
  return <section className={s.section} data-wide={wide || undefined}><header><h3><i aria-hidden="true" />{title}</h3>{end}</header>{children}</section>;
}

export const Ball = () => (
  <svg viewBox="0 0 20 20" aria-hidden="true">
    <circle cx="10" cy="10" r="8.4" fill="#fff" />
    <path d="m10 6.2 3.6 2.6-1.4 4.2H7.8L6.4 8.8Z" fill="#0d111a" />
    <path d="M10 6.2V2M13.6 8.8l4-1.2M12.2 13l2.4 3.4M7.8 13l-2.4 3.4M6.4 8.8l-4-1.2" stroke="#0d111a" strokeWidth="1.3" />
  </svg>
);

export const Back = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>;

export const markText: Record<CoinMark, string> = {
  right: "right", wrong: "wrong", on: "on track", off: "off track", unknown: "not marked", todo: "not answered", in: "answered", sealed: "result ready",
};
export const markIcon: Partial<Record<CoinMark, ReactNode>> = {
  right: <path d="m6 12.5 4 4 8-9" />,
  wrong: <path d="m7 7 10 10M17 7 7 17" />,
  on: <circle cx="12" cy="12" r="3.4" />,
  in: <circle cx="12" cy="12" r="3.4" />,
  off: <path d="M7 12h10" />,
  unknown: <path d="M7 12h10" />,
};

/** One answer, as a coin. The mark says how it stands, in shape as well as colour. */
export function Coin({ mark, small, label, index = 0 }: { mark: CoinMark; small?: boolean; label: string; index?: number }) {
  return (
    <span className={s.coin} data-mark={mark} data-small={small || undefined} title={label} role="img" aria-label={`${label}, ${markText[mark]}`} style={css({ "--i": index })}>
      <svg viewBox="0 0 24 24" aria-hidden="true">{markIcon[mark]}</svg>
    </span>
  );
}

/** The shortest name a figure is still known by. */
const plainLabels: Record<string, string> = {
  "ball possession": "Possession", "expected goals (xg)": "Expected goals", "total shots": "Shots", "touches in opposition box": "Touches in box", "shots on target": "On target", "shots off target": "Off target",
  "blocked shots": "Blocked", "accurate passes": "Passes", "accurate crosses": "Crosses", "accurate long balls": "Long balls", "goalkeeper saves": "Saves", "fouls committed": "Fouls", "3pt %": "3-point %", "dot balls faced": "Dot balls", "league position": "Position", "goal difference": "Goal diff",
};
const labelOf = (label: string) => plainLabels[label.toLowerCase()] ?? (label === label.toUpperCase() ? label[0] + label.slice(1).toLowerCase() : label);

/** Each figure as two power bars that charge outwards from the middle, one a side. */
export function Tugs({ rows, names }: { rows: MatchDetailStat[]; names: { home: string; away: string } }) {
  return (
    <ul className={s.tugs}>
      {rows.map((row) => {
        // A figure can be below zero; the bar cannot.
        const home = Math.max(0, row.homeValue), away = Math.max(0, row.awayValue), total = home + away;
        const short = (value: string) => value.replace(/\s*\(.*\)$/, "");
        return (
          <li key={row.label} style={css({ "--h": total > 0 ? home / total : 0, "--a": total > 0 ? away / total : 0 })} data-lead={row.homeValue > row.awayValue ? "home" : row.homeValue < row.awayValue ? "away" : "even"} aria-label={`${labelOf(row.label)}: ${names.home} ${row.home}, ${names.away} ${row.away}`}>
            <b aria-hidden="true">{short(row.home)}</b><span aria-hidden="true">{labelOf(row.label)}</span><b aria-hidden="true">{short(row.away)}</b>
            <i aria-hidden="true"><u /><u /></i>
          </li>
        );
      })}
    </ul>
  );
}
