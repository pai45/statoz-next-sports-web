"use client";

import { useState } from "react";

import type { LeagueTableExcerpt, MatchDetailScoreboard, MatchDetailStat, SportMatch } from "@/domain/matches";

import { fallbackTopStats } from "../components/report-overview";
import { TeamBadge } from "../components/team-badge";
import { FormRow, Section, Tugs } from "./parts";
import s from "./match-page.module.css";

/** The panels of figures every sport's tabs are built from. Each one is only there when its data is. */

type Panel = { match: SportMatch; scoreboard: MatchDetailScoreboard };
const sides = ["home", "away"] as const;
const namesOf = (match: SportMatch) => ({ home: match.home.name, away: match.away.name });

/** A match opens on three figures; the rest are one tab away. */
const headline = 3;

export function TopStats({ match, scoreboard }: Panel) {
  const top = (scoreboard.topStats?.length ? scoreboard.topStats : fallbackTopStats(scoreboard.stats)).slice(0, headline);
  return top.length ? <Section title="Top stats"><Tugs rows={top} names={namesOf(match)} /></Section> : null;
}

export function Form({ match, scoreboard: { form } }: Panel) {
  if (!form) return null;
  return (
    <Section title="Form">
      <div className={s.form}>
        {sides.map((side) => <FormRow key={side} team={match[side]} order=", latest on the right" games={[...form[side]].reverse().map((game) => ({ result: game.result, about: `${game.opponentName} ${game.score}` }))} />)}
      </div>
    </Section>
  );
}

/** A side's season in the few figures worth a look before the start. */
export const seasonGroup = (scoreboard: MatchDetailScoreboard, labels: string[]) => [{ title: "Season", stats: labels.flatMap((label) => scoreboard.stats.filter((stat) => stat.label === label)) }];

/** One choice of a few, all in sight. */
export function Switch<Id extends string | number>({ label, options, value, onChange, fill }: { label: string; options: Array<{ id: Id; label: string }>; value: Id; onChange: (id: Id) => void; fill?: boolean }) {
  return (
    <div className={s.switch} data-fill={fill || undefined} data-many={options.length > 5 || undefined} role="group" aria-label={label}>
      {options.map((option) => <button key={option.id} type="button" aria-pressed={option.id === value} onClick={() => onChange(option.id)}>{option.label}</button>)}
    </div>
  );
}

const shortTitle = (title: string) => title.replace(/ stats$/i, "").replace(/^Set pieces & /i, "").replace(/^./, (letter) => letter.toUpperCase());

/** Every team figure, one group on show. */
export function Figures({ groups, names, wide }: { groups: Array<{ title: string; stats: MatchDetailStat[] }>; names: { home: string; away: string }; wide: boolean }) {
  const [shown, setShown] = useState(0);
  const group = groups[shown] ?? groups[0];
  if (!group) return null;
  return (
    <Section title={groups.length > 1 ? "Stats" : group.title} wide={wide}>
      {groups.length > 1 ? (
        <Switch label="Stats shown" fill options={groups.map(({ title }, id) => ({ id, label: shortTitle(title) }))} value={shown} onChange={setShown} />
      ) : null}
      <Tugs key={group.title} rows={group.stats} names={names} />
    </Section>
  );
}

const windowSize = 5;

/** The rows around both sides, whichever tables they are in. The one that puts a side where it is stands out: its points, or in basketball its wins. */
export function Table({ match, table, show, by }: { match: SportMatch; table: LeagueTableExcerpt; show?: string[]; by?: string }) {
  const sideOf = (teamId: string) => (teamId === match.home.id ? "home" : teamId === match.away.id ? "away" : undefined);
  return table.groups.map((group) => {
    const at = group.rows.flatMap((row, index) => (sideOf(row.teamId) ? [index] : []));
    if (!at.length) return null;
    const from = Math.max(0, Math.min(at[0], at[at.length - 1] - windowSize + 1, group.rows.length - windowSize));
    const rows = group.rows.slice(from, Math.max(from + windowSize, at[at.length - 1] + 1));
    const last = group.columns.length - 1;
    const columns = show ? show.map((name) => group.columns.indexOf(name)).filter((index) => index >= 0) : [last];
    const key = by ? group.columns.indexOf(by) : last;
    return (
      <table key={group.title} className={s.table} aria-label={group.title}>
        <thead><tr><td /><th scope="col"><span className="sr-only">Team</span></th>{columns.map((index) => <th key={index} scope="col">{group.columns[index]}</th>)}</tr></thead>
        <tbody>
          {rows.map((row) => {
            const side = sideOf(row.teamId);
            return (
              <tr key={row.teamId} data-side={side}>
                <td>{row.position}</td>
                <th scope="row"><span>{side ? <TeamBadge team={match[side]} size={26} /> : null}<span>{row.name}</span></span></th>
                {columns.map((index) => <td key={index} data-key={index === key || undefined}>{row.values[index]}</td>)}
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  });
}

export type Duel = { label: string; home?: { name: string; value: string }; away?: { name: string; value: string }; /** Who comes out on top, when it is clear. */ lead?: "home" | "away" };

/** The best of each side, face to face. */
export function Duels({ title, rows, match, wide }: { title: string; rows: Duel[]; match: SportMatch; wide?: boolean }) {
  const shown = rows.filter((row) => row.home || row.away);
  if (!shown.length) return null;
  return (
    <Section title={title} wide={wide}>
      <ul className={s.duels}>
        {shown.map((row) => (
          <li key={row.label} data-lead={row.lead}>
            {sides.map((side) => <div key={side} data-side={side}>{row[side] ? <><b>{row[side].value}</b><span><i className="sr-only">{match[side].name}: </i>{row[side].name}</span></> : <span>–</span>}</div>)}
            <em>{row.label}</em>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/** Who leads one figure on each side, from lines that say whose they are. */
export function duelOf(label: string, home: { name: string; value: string; worth: number } | undefined, away: { name: string; value: string; worth: number } | undefined): Duel {
  return { label, home, away, lead: home && away && home.worth !== away.worth ? (home.worth > away.worth ? "home" : "away") : undefined };
}
