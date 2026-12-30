"use client";

import Link from "next/link";
import { useState } from "react";

import type { BasketballScoringEvent, BoxScore, MatchDetailScoreboard, SportMatch } from "@/domain/matches";
import boxIds from "@/mocks/players/box-ids.json";

import { Figures, Switch, Table, seasonGroup } from "../figures";
import { initialName } from "../labels";
import type { TabProps } from "../match-page";
import { Section } from "../parts";
import { ShotMap, type Spot } from "../shot-map";
import { Waiting } from "../side-column";
import s from "../match-page.module.css";

type Side = "home" | "away";
const seasonFigures = ["POINTS PER GAME", "REBOUNDS PER GAME", "ASSISTS PER GAME", "3PT %"];

/** The numbers: what each player did, where the shots came from, the team figures one group at a time, the table. */
export function StatsTab({ match, scoreboard }: TabProps) {
  const names = { home: match.home.name, away: match.away.name };
  const before = match.status === "scheduled";
  const { table, boxScore, basketballShots: shots = [] } = scoreboard;
  const groups = (before ? seasonGroup(scoreboard, seasonFigures) : scoreboard.statGroups?.length ? scoreboard.statGroups : [{ title: "Stats", stats: scoreboard.stats }]).filter((group) => group.stats.length);
  // A demo fixture still to start has no figures of its own.
  const figures = groups.length && (!before || scoreboard.preview) ? <Figures groups={groups} names={names} wide={!table} /> : null;
  if (before && !figures && !table) return <Waiting>Live from the start</Waiting>;
  return (
    <div className={s.grid}>
      {boxScore?.rows.length ? <Box match={match} box={boxScore} scoreboard={scoreboard} /> : null}
      {shots.length ? <Shots match={match} shots={shots} scoreboard={scoreboard} /> : null}
      {figures}
      {table ? <Section title="Table" wide={!figures}><Table match={match} table={table} show={["W", "L"]} by="W" /></Section> : null}
    </div>
  );
}

/* ---- Box score ------------------------------------------------------------------ */

/** What a box score is opened for comes first, so a phone shows it without a swipe. */
const columnOrder = ["PTS", "REB", "AST", "MIN", "FG", "3PT", "FT", "STL", "BLK", "TO", "+/-"];

function Box({ match, box, scoreboard }: { match: SportMatch; box: BoxScore; scoreboard: MatchDetailScoreboard }) {
  const [side, setSide] = useState<Side>("home");
  const at = (name: string) => box.columns.indexOf(name);
  const columns = columnOrder.filter((name) => at(name) >= 0);
  const figure = (row: BoxScore["rows"][number], name: string) => Number.parseFloat(row.values[at(name)]) || 0;
  const rows = box.rows.filter((row) => row.side === side && figure(row, "MIN") > 0).sort((a, b) => figure(b, "PTS") - figure(a, "PTS") || figure(b, "MIN") - figure(a, "MIN"));
  const best = Object.fromEntries(["PTS", "REB", "AST"].map((name) => [name, Math.max(1, ...rows.map((row) => figure(row, name)))]));
  const lineup = scoreboard[`${side}Lineup`];
  const listed = new Map([...lineup.players, ...lineup.substitutes].filter((player) => player.playerId && !player.noProfile).map((player) => [player.name, player.playerId]));
  const older = (boxIds as Record<string, Record<string, string>>)[match.id] ?? {};
  return (
    <Section title="Box score" wide end={<Switch label="Team shown" options={(["home", "away"] as const).map((id) => ({ id, label: match[id].shortName }))} value={side} onChange={setSide} />}>
      <div className={s.scroll} role="region" aria-label={`${match[side].name} box score`} tabIndex={0}>
        <table className={s.sheet} data-side={side}>
          <thead><tr><th scope="col"><span className="sr-only">Player</span></th>{columns.map((name) => <th key={name} scope="col">{name}</th>)}</tr></thead>
          <tbody>
            {rows.map((row) => {
              const id = listed.get(row.name) ?? older[row.name];
              return (
                <tr key={row.name}>
                  <th scope="row">{id ? <Link href={`/players/basketball/${id}`}>{initialName(row.name)}</Link> : initialName(row.name)}</th>
                  {columns.map((name) => <td key={name} data-top={(name in best && figure(row, name) === best[name]) || undefined}>{row.values[at(name)]}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Section>
  );
}

/* ---- Shots ---------------------------------------------------------------------- */

/** The rim's distance from the end line, how far out the map reaches, and the width of the court, in feet. */
const rim = 5.25, reach = 33, width = 50;
/** The WNBA's line is closer than the NBA's: how far it is in front, and how far in from the sideline in the corner. */
const lines = { nba: { far: 23.75, corner: 3 }, wnba: { far: 22.15, corner: 3.35 } };

function courtFor(match: SportMatch) {
  const { far, corner } = match.leagueId === "wnba" ? lines.wnba : lines.nba;
  const turn = rim + Math.sqrt(far ** 2 - (width / 2 - corner) ** 2);
  return {
    box: `0 0 ${width} ${reach}`,
    lines: <><path d={`M17 0V19H33V0M19 19a6 6 0 0 0 12 0M${corner} 0V${turn}A${far} ${far} 0 0 0 ${width - corner} ${turn}V0M22 4H28`} /><circle cx={width / 2} cy={rim} r=".8" /></>,
  };
}

const spotOf = (shot: BasketballScoringEvent): Spot => ({
  id: shot.id, side: shot.side, outcome: shot.made ? "made" : "missed", scored: shot.made,
  left: Math.min(98, Math.max(2, (shot.x / width) * 100)), top: Math.min(97, Math.max(3, ((shot.y + rim) / reach) * 100)),
  who: `${shot.period > 4 ? `OT${shot.period - 4}` : `Q${shot.period}`} ${shot.clock} ${initialName(shot.player)}`,
  how: `${shot.made ? "" : "missed "}${shot.points === 3 ? "three" : "two"}`,
});

function Shots({ match, shots, scoreboard }: { match: SportMatch; shots: BasketballScoringEvent[]; scoreboard: MatchDetailScoreboard }) {
  // The feed does not place every shot, so the count is the published one: "24-54 - 31-67".
  const [home, away] = (scoreboard.intel.facts.find((fact) => fact.label === "FIELD GOALS")?.value ?? "").split(" - ").map((made) => made.replace("-", "/"));
  const placed = (spots: Spot[]) => `${spots.filter((spot) => spot.scored).length}/${spots.length}`;
  return (
    <ShotMap match={match} spots={shots.map(spotOf)} ground={courtFor(match)} count={(spots, side) => (/^\d+\/\d+$/.test((side === "home" ? home : away) ?? "") ? (side === "home" ? home : away) : placed(spots))}
      legend={<><span data-outcome="saved">Made</span><span data-outcome="missed">Missed</span></>} />
  );
}
