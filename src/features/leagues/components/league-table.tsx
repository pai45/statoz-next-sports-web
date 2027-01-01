"use client";

import Link from "next/link";

import type { LeaguePageData, LeagueTable } from "@/domain/leagues";
import { readableOnDark } from "@/features/matches/components/football-momentum-chart";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { kitColors } from "@/features/matches/match-page/colors";
import { shortTeamName } from "@/features/matches/short-names";
import { PlayerFace } from "@/features/players/components/face";
import { Chips } from "@/shared/ui";
import { useState } from "react";

import s from "./leagues.module.css";
import { css, Form, useYours } from "./parts";

type Props = { data: Pick<LeaguePageData, "sport" | "columns" | "zones" | "teams" | "links" | "faces"> };

/** The tables of a league: one at a time, or a World Cup's groups side by side. */
export function LeagueTables({ data, tables }: Props & { tables: LeagueTable[] }) {
  const yours = useYours(data.sport);
  const [chosen, setChosen] = useState<string>();
  const cups = tables.length > 4;
  // Your own side's half of the league is the one to open on.
  const shown = tables.find((table) => table.id === chosen) ?? (tables.length === 2 ? tables.find((table) => table.rows.some((row) => yours(data.teams[row.team]))) : undefined) ?? tables[0];
  const zones = data.zones.filter((_, index) => (cups ? tables : [shown]).some((table) => table.rows.some((row) => row.zone === index)));
  return (
    <>
      {cups ? <div className={s.groups}>{tables.map((table) => <section key={table.id}><h2>{table.label}</h2><Table data={data} table={table} small /></section>)}</div> : (
        <>
          {tables.length > 1 ? <Chips label="Table shown" items={tables} selected={shown.id} onSelect={setChosen} /> : null}
          <Table key={shown.id} data={data} table={shown} />
        </>
      )}
      {zones.length ? <ul className={s.legend}>{zones.map((zone) => <li key={zone.label} data-tone={zone.tone}>{zone.label}</li>)}</ul> : null}
    </>
  );
}

function Table({ data: { sport, columns, zones, teams, links, faces }, table, small }: Props & { table: LeagueTable; small?: boolean }) {
  const yours = useYours(sport);
  const formed = !small && table.rows.some((row) => row.form?.length);
  return (
    <div className={s.board} data-small={small || undefined}>
      <table>
        <caption className="sr-only">{table.label}</caption>
        <thead>
          <tr>
            <th scope="col" colSpan={2}><span className="sr-only">Place and name</span></th>
            {columns.map((column) => <th key={column.id} scope="col" data-wide={column.wide || undefined}><abbr title={column.name}>{column.label}</abbr></th>)}
            {formed ? <th scope="col" data-form><span className="sr-only">Form</span></th> : null}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row) => {
            const team = teams[row.team], top = !small && row.place < 4, face = faces?.[row.team];
            const side = (
              <>
                {face ? <PlayerFace face={face} size={top ? 42 : 34} color={team.color} /> : <TeamBadge team={team} size={faces ? (top ? 42 : 34) : small ? 26 : top ? 38 : 30} />}
                <span><span data-long>{team.name}</span><span data-short>{faces ? team.name.split(" ").slice(1).join(" ") || team.name : shortTeamName(sport, team)}</span></span>
              </>
            );
            return (
              <tr key={row.team} data-place={top ? row.place : undefined} data-yours={yours(team) || undefined} data-tone={row.zone === undefined ? undefined : zones[row.zone].tone} style={css({ "--club": readableOnDark(kitColors(team)[0] ?? "#c4ced4"), "--i": Math.min(row.place, 14) })}>
                <td><b>{row.place}</b>{row.move ? <i data-move={row.move > 0 ? "up" : "down"} title={`${row.move > 0 ? "Up" : "Down"} ${Math.abs(row.move)}`}><span className="sr-only">{row.move > 0 ? "up" : "down"} {Math.abs(row.move)}</span></i> : null}</td>
                <th scope="row">{links[row.team] ? <Link href={links[row.team]} prefetch={false}>{side}</Link> : <span>{side}</span>}</th>
                {row.cells.map((cell, index) => <td key={columns[index].id} data-wide={columns[index].wide || undefined} data-main={index === row.cells.length - 1 || undefined}>{cell}</td>)}
                {formed ? <td data-form>{row.form?.length ? <Form results={row.form} /> : null}</td> : null}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
