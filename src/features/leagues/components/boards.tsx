"use client";

import { useState } from "react";

import { ChevronLeftIcon, ChevronRightIcon } from "@statoz/design-system/web";
import type { LeagueBoard, LeagueEntry, LeaguePageData } from "@/domain/leagues";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { shortTeamName } from "@/features/matches/short-names";
import { PlayerFace } from "@/features/players/components/face";
import { Chips, Podium, Quiet, Row } from "@/shared/ui";

import { RaceChart } from "./charts";
import s from "./leagues.module.css";

type Props = { data: Pick<LeaguePageData, "sport" | "teams" | "faces" | "players" | "sides" | "race" | "everyone"> };

export const hasBoards = ({ players, sides, race }: Props["data"]) => players.length + sides.length > 0 || race !== undefined;

/** The best of a league: its players, its sides, and the race for the title. */
export function Boards({ data }: Props) {
  const views = [
    ...(data.players.length ? [{ id: "players" as const, label: data.sport === "motorsport" ? "Drivers" : "Players" }] : []),
    ...(data.sides.length ? [{ id: "sides" as const, label: "Teams" }] : []),
    ...(data.race ? [{ id: "race" as const, label: "Title race" }] : []),
  ];
  const [chosen, setChosen] = useState<(typeof views)[number]["id"]>();
  const view = views.find(({ id }) => id === chosen)?.id ?? views[0].id;
  return (
    <>
      {views.length > 1 ? <Chips label="Whose figures" items={views} selected={view} onSelect={setChosen} /> : null}
      {view === "race" ? <RaceChart race={data.race!} sport={data.sport} teams={data.teams} faces={data.faces} /> : <Board key={view} data={data} boards={data[view]} />}
      {view === "players" && data.everyone ? <p className={s.foot}><Quiet href={data.everyone}>{data.sport === "motorsport" ? "All drivers" : "All players"}</Quiet></p> : null}
    </>
  );
}

/** One figure at a time, its name between two arrows: the first three on the podium, the rest under it. */
function Board({ data, boards }: Props & { boards: LeagueBoard[] }) {
  const [at, setAt] = useState(0);
  const board = boards[at], step = (by: number) => setAt((at + by + boards.length) % boards.length);
  const face = (entry: LeagueEntry, size?: number) => (entry.team ? <span className={s.crest}><TeamBadge team={data.teams[entry.team]} size={size ?? 38} /></span> : <PlayerFace face={entry.face!} size={size ? undefined : 42} />);
  const last = ({ name, team }: LeagueEntry) => (team ? shortTeamName(data.sport, data.teams[team]) : name.split(" ").length > 1 && data.sport !== "cricket" ? name.split(" ").slice(1).join(" ") : name);
  return (
    <>
      <div className={s.picker}>
        {boards.length > 1 ? <button type="button" aria-label="Previous figure" onClick={() => step(-1)}><ChevronLeftIcon size={26} aria-hidden /></button> : <span />}
        <h2 aria-live="polite">{board.label}</h2>
        {boards.length > 1 ? <button type="button" aria-label="Next figure" onClick={() => step(1)}><ChevronRightIcon size={26} aria-hidden /></button> : <span />}
        {boards.length > 1 ? <p aria-hidden>{boards.map(({ id }, index) => <i key={id} data-on={index === at || undefined} />)}</p> : null}
      </div>
      <Podium key={board.id} people={board.top.slice(0, 3).map((entry) => ({ key: entry.name, name: last(entry), value: entry.value, href: entry.href, face: (size: number) => face(entry, size) }))} />
      <ul className={s.ladder}>
        {board.top.slice(3).map((entry, index) => <Row key={entry.name} mark={<span className={s.rung}><b>{index + 4}</b>{face(entry)}</span>} title={entry.name} note={entry.note} value={entry.value} href={entry.href} />)}
      </ul>
    </>
  );
}
