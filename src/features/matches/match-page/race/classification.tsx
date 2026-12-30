"use client";

import { useState } from "react";

import type { F1ClassificationRow, F1RaceReport, SportMatch } from "@/domain/matches";
import { isRetired } from "@/domain/predictions";

import { css } from "../parts";
import { readableOnDark } from "../../components/football-momentum-chart";
import s from "../match-page.module.css";

/** The order this page is about: the race once it is run, or the session that is on now. */
export function orderNow(match: SportMatch, report: F1RaceReport | undefined): F1ClassificationRow[] {
  if (!report) return [];
  if (match.status === "finished") return report.race;
  return match.status === "live" ? report.sessions.findLast((session) => session.classification.length)?.classification ?? [] : [];
}

/** The gap in as few characters as say it: "+1 lap", "Out". */
export const gapText = (row: F1ClassificationRow) => (isRetired(row) ? "Out" : (row.gap ?? "").replace(/ LAP(S?)$/, (_, many: string) => ` lap${many.toLowerCase()}`));

/** Places won or lost since the start, or null when the grid is not known. */
export const climbed = (row: F1ClassificationRow) => (row.grid > 0 && row.position > 0 && !isRetired(row) ? row.grid - row.position : null);

const firstRows = 10;

/** A list of drivers: the first ten, and the rest on request unless another tab has them. */
export function Drivers({ label, rows, short }: { label: string; short?: boolean; rows: Array<{ id: string; position: number; name: string; color: string; end: string; climb?: number | null }> }) {
  const [all, setAll] = useState(false);
  return (
    <>
      <ol className={s.drivers} aria-label={label}>
        {rows.slice(0, all ? undefined : firstRows).map((row) => (
          <li key={row.id} style={css({ "--team": readableOnDark(row.color) })}>
            <b>{row.position}</b>
            <span>{row.name}</span>
            {row.climb ? <i data-up={row.climb > 0 || undefined} role="img" aria-label={`${Math.abs(row.climb)} ${Math.abs(row.climb) === 1 ? "place" : "places"} ${row.climb > 0 ? "gained" : "lost"}`}>{Math.abs(row.climb)}</i> : <i aria-hidden="true" />}
            <em>{row.end}</em>
          </li>
        ))}
      </ol>
      {!all && !short && rows.length > firstRows ? <button type="button" className={s.more} onClick={() => setAll(true)}>All {rows.length}</button> : null}
    </>
  );
}
