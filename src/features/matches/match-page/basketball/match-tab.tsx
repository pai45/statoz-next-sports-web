"use client";

import type { MatchDetailScoreboard, SportMatch } from "@/domain/matches";

import { TeamBadge } from "../../components/team-badge";
import { Duels, Form, TopStats, duelOf } from "../figures";
import { initialName } from "../labels";
import type { TabProps } from "../match-page";
import { Section } from "../parts";
import { Circle, ComeIn } from "../side-column";
import { gameMoments, type GameMoment } from "./game";
import s from "../match-page.module.css";

const sides = ["home", "away"] as const;

/** The story of the game: what turned it, the quarters, and who led it. */
export function MatchTab({ match, scoreboard }: TabProps) {
  if (match.status === "scheduled") {
    return <div className={s.grid}><ComeIn match={match} scoreboard={scoreboard} /><Leaders title="Season leaders" match={match} scoreboard={scoreboard} wide /><Circle match={match} /></div>;
  }
  const moments = gameMoments(scoreboard);
  const form = <Form match={match} scoreboard={scoreboard} />;
  // Form goes under the shorter column.
  const few = moments.length < 3;
  return (
    <div className={s.grid} data-story>
      <div className={s.beside}>
        <Moments played={moments} live={match.status === "live"} />
        {scoreboard.scoreRows.length ? <Quarters match={match} rows={scoreboard.scoreRows} /> : null}
        {few ? form : null}
      </div>
      <div className={s.beside}>
        <Leaders title="Leaders" match={match} scoreboard={scoreboard} />
        <TopStats match={match} scoreboard={scoreboard} />
        {few ? null : form}
      </div>
      <Circle match={match} />
    </div>
  );
}

function Moments({ played, live }: { played: GameMoment[]; live: boolean }) {
  if (!played.length) return null;
  // The latest is what a live game is opened for; a finished one reads from the start.
  const rows = live ? [...played].reverse() : played;
  return (
    <Section title="Key moments">
      <ol className={s.moments}>
        {rows.map((row) => (
          <li key={`${row.kind}${row.second}`} className={s.moment} data-plate data-kind={row.kind} data-side={row.side}>
            <span className={s.who}><strong>{row.kind === "lead" ? <>{initialName(row.who)}<small> (lead)</small></> : row.who}</strong></span>
            <span className={s.min}>{row.clock}</span>
            <b className={s.now}>{row.score}</b>
          </li>
        ))}
      </ol>
    </Section>
  );
}

function Quarters({ match, rows }: { match: SportMatch; rows: MatchDetailScoreboard["scoreRows"] }) {
  return (
    <Section title="Quarters">
      <table className={s.sheet} data-lines>
        <thead><tr><th scope="col"><span className="sr-only">Team</span></th>{rows.map((row) => <th key={row.label} scope="col">{row.label}</th>)}<th scope="col">Total</th></tr></thead>
        <tbody>
          {sides.map((side) => {
            const other = side === "home" ? "away" : "home";
            return (
              <tr key={side}>
                <th scope="row"><span><TeamBadge team={match[side]} size={26} />{match[side].shortName}</span></th>
                {rows.map((row) => <td key={row.label} data-top={Number(row[side]) > Number(row[other]) || undefined}>{row[side]}</td>)}
                <td data-total>{match[`${side}Score`]}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Section>
  );
}

const categories = [["POINTS", "Points"], ["REBOUNDS", "Rebounds"], ["ASSISTS", "Assists"]];

function Leaders({ title, match, scoreboard: { leaders = [] }, wide }: TabProps & { title: string; wide?: boolean }) {
  const best = (note: string, side: "home" | "away") => {
    const leader = leaders.find((entry) => entry.note === note && entry.side === side);
    return leader && { name: initialName(leader.name), value: leader.line, worth: Number.parseFloat(leader.line) };
  };
  return <Duels title={title} match={match} wide={wide} rows={categories.map(([note, label]) => duelOf(label, best(note, "home"), best(note, "away")))} />;
}
