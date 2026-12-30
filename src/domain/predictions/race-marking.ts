import type { F1RaceReport } from "@/domain/matches";

import { bandsTo, markerFrom, yes, type BaseMoment, type QuizMarker, type Rule } from "./marking";

/** Marks a race weekend's quiz answers from the published classification. A race is only marked once it has been run. */

type Moment = BaseMoment & { report: F1RaceReport };

/** The last choice stands for everyone the question does not name. */
export const otherDriver = "Another driver";

export const isRetired = (row: { gap?: string; status: string }) => /^DNF/.test(row.gap ?? "") || row.status === "Retired";
const band = (value: number, tops: number[]) => bandsTo(tops).findIndex(([, to]) => value <= to);

const rules: Record<string, (options: string[]) => Rule<Moment>["stands"]> = {
  q1: (options) => ({ report }) => { const at = options.indexOf(report.winner?.name ?? ""); return at >= 0 ? at : options.indexOf(otherDriver); },
  pole_wins: () => ({ report }) => (report.pole && report.winner ? yes(report.pole.driverId === report.winner.driverId) : null),
  retirements: () => ({ report }) => band(report.race.filter(isRetired).length, [1, 3, 5]),
  // Seconds to second place; a car a lap down is further back than any of them.
  winning_gap: () => ({ report }) => {
    const gap = report.race[1]?.gap ?? "";
    if (/LAP/.test(gap)) return 3;
    const parts = /^\+(?:(\d+):)?(\d+(?:\.\d+)?)/.exec(gap);
    if (!parts) return null;
    const seconds = Number(parts[1] ?? 0) * 60 + Number(parts[2]);
    return seconds < 5 ? 0 : seconds < 10 ? 1 : seconds < 20 ? 2 : 3;
  },
};

export function raceMarker(report: F1RaceReport | undefined): QuizMarker | null {
  if (!report?.winner) return null;
  return markerFrom<Moment>([{ stamp: "FT", over: true, report }], (_, question) => {
    const stands = rules[question.id]?.(question.options);
    return stands && { stands: (moment) => { const at = stands(moment); return at == null || at < 0 ? null : at; }, fixed: () => true };
  });
}
