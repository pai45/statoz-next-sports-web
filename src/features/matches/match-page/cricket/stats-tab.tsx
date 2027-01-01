"use client";

import { useState } from "react";

import type { InningsLine, MatchDetailScoreboard, SportMatch } from "@/domain/matches";

import { MatchPlayerSheet } from "../../components/match-player-sheet";
import { Figures, Switch, Table, seasonGroup } from "../figures";
import { initialName } from "../labels";
import type { TabProps } from "../match-page";
import { Section } from "../parts";
import { Waiting } from "../side-column";
import s from "../match-page.module.css";

const seasonFigures = ["WON", "POINTS", "NET RUN RATE"];

/** The numbers: the scorecard an innings at a time, the team figures one group at a time, the table. */
export function StatsTab({ match, scoreboard }: TabProps) {
  const names = { home: match.home.name, away: match.away.name };
  const before = match.status === "scheduled";
  const { table, innings = [] } = scoreboard;
  const groups = (before ? seasonGroup(scoreboard, seasonFigures) : scoreboard.statGroups?.length ? scoreboard.statGroups : [{ title: "Stats", stats: scoreboard.stats }]).filter((group) => group.stats.length);
  const figures = groups.length && (!before || scoreboard.preview) ? <Figures groups={groups} names={names} wide={!table} /> : null;
  if (before && !figures && !table) return <Waiting>Live from the first ball</Waiting>;
  return (
    <div className={s.grid}>
      {innings.length && !before ? <Scorecard match={match} innings={innings} scoreboard={scoreboard} /> : null}
      {figures}
      {table ? <Section title="Table" wide={!figures}><Table match={match} table={table} show={["W", "NRR", "Pts"]} /></Section> : null}
    </div>
  );
}

/** "3.4" overs are three and four sixths. */
const ballsIn = (overs: string) => { const [whole, part = "0"] = overs.split("."); return Number(whole) * 6 + Number(part); };

function Scorecard({ match, innings, scoreboard }: { match: SportMatch; innings: InningsLine[]; scoreboard: MatchDetailScoreboard }) {
  const [shown, setShown] = useState(match.status === "live" ? innings.length - 1 : 0);
  const card = innings[shown];
  const people = scoreboard.players ?? [], [picked, setPicked] = useState<string | null>(null);
  const open = people.find((player) => player.id === picked), side = open && people.filter((player) => player.teamId === open.teamId);
  const named = (name: string) => {
    const player = people.find((entry) => entry.name === name || entry.shortName === name);
    return player ? <button type="button" onClick={() => setPicked(player.id)}>{initialName(name)}</button> : initialName(name);
  };
  const most = Math.max(1, ...card.batting.map((line) => line.runs)), taken = Math.max(1, ...card.bowling.map((line) => line.wickets));
  return (
    <Section title="Scorecard" wide end={innings.length > 1 ? <Switch label="Innings shown" options={innings.map((line, id) => ({ id, label: match[line.side].shortName }))} value={shown} onChange={setShown} /> : null}>
      <div className={s.card}>
        <table className={s.sheet} data-side={card.side}>
          <caption className="sr-only">{card.team}, batting</caption>
          <thead><tr><th scope="col">Batting</th>{["R", "B", "4s", "6s", "SR"].map((name) => <th key={name} scope="col">{name}</th>)}</tr></thead>
          <tbody>
            {card.batting.map((line) => (
              // Still in, or in at the end: the star the scorers use.
              <tr key={line.name}><th scope="row" title={line.dismissal ?? "Not out"}>{named(line.name)}{line.dismissal ? null : <abbr title="Not out">*</abbr>}</th><td data-top={line.runs === most || undefined}>{line.runs}</td><td>{line.balls}</td><td>{line.fours}</td><td>{line.sixes}</td><td>{line.balls ? Math.round((line.runs / line.balls) * 100) : "–"}</td></tr>
            ))}
          </tbody>
        </table>
        <table className={s.sheet} data-side={card.side === "home" ? "away" : "home"}>
          <caption className="sr-only">{match[card.side === "home" ? "away" : "home"].name}, bowling</caption>
          <thead><tr><th scope="col">Bowling</th>{["O", "R", "W", "Econ"].map((name) => <th key={name} scope="col">{name}</th>)}</tr></thead>
          <tbody>
            {card.bowling.map((line) => (
              <tr key={line.name}><th scope="row">{named(line.name)}</th><td>{line.overs}</td><td>{line.runs}</td><td data-top={line.wickets === taken || undefined}>{line.wickets}</td><td>{ballsIn(line.overs) ? ((line.runs / ballsIn(line.overs)) * 6).toFixed(1) : "–"}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      {open && side ? (
        <MatchPlayerSheet
          key={open.id}
          sport="cricket"
          team={open.teamId === match.away.id ? match.away : match.home}
          people={side.map((player) => ({ name: player.name, id: player.id, number: player.number, role: player.role, dossier: player }))}
          opened={side.indexOf(open)}
          onClose={() => setPicked(null)}
        />
      ) : null}
    </Section>
  );
}
