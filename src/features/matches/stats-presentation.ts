import type { MatchDetailScoreboard, SportMatch } from "@/domain/matches";

import { weekendScheduleId } from "./motorsport-weekend";

export function statText(value: string | number | null | undefined): string {
  if (value == null || (typeof value === "number" && !Number.isFinite(value))) return "—";
  return String(value).trim() || "—";
}

/** Amounts, not a judgement about which side performed better. */
export function comparisonShares(home: number | undefined, away: number | undefined) {
  if (home == null || away == null || !Number.isFinite(home) || !Number.isFinite(away) || home < 0 || away < 0) return null;
  const total = home + away;
  return total === 0 ? { home: 0, away: 0 } : { home: home / total, away: away / total };
}

export function tennisSetRows(match: Pick<SportMatch, "tennisSets">, scoreboard: Pick<MatchDetailScoreboard, "scoreRows">) {
  if (match.tennisSets?.length) return match.tennisSets.map((set, index) => ({
    label: `Set ${index + 1}`, home: statText(set.homeScore), away: statText(set.awayScore),
  }));
  return scoreboard.scoreRows.map(row => ({ label: row.label, home: statText(row.home), away: statText(row.away) }));
}

/** Tennis still has the four tabs every sport used to have. */
const matchTabs = ["predict", "picks", "tops", "stats"] as const;
export type MatchTab = (typeof matchTabs)[number];

export function matchTabFromHash(hash: string): MatchTab | null {
  const tab = hash.replace(/^#/, "");
  return (matchTabs as readonly string[]).includes(tab) ? (tab as MatchTab) : null;
}

/** A live fixture has nothing left to predict, so it opens on the scoreboard. */
export function defaultMatchTab(status: SportMatch["status"]): MatchTab {
  return status === "live" ? "stats" : "predict";
}

/** The match page has three tabs. Its fuller play views open inside Play and keep their own links. */
const matchViews = ["match", "play", "stats", "picks", "fantasy", "tops"] as const;
export type MatchView = (typeof matchViews)[number];
export type MatchPageTab = Extract<MatchView, "match" | "play" | "stats">;

export function matchViewFromHash(hash: string): MatchView | null {
  const name = hash.replace(/^#/, "");
  // Quiz screens and player profiles still link to the old tab's name, and race cards to the weekend's sessions.
  if (name === "predict") return "play";
  if (name === weekendScheduleId) return "match";
  return (matchViews as readonly string[]).includes(name) ? (name as MatchView) : null;
}

export function tabOfView(view: MatchView): MatchPageTab {
  return view === "match" || view === "stats" ? view : "play";
}

/** There is only something to play before the start; after it, the match comes first. */
export function openingView(status: SportMatch["status"]): MatchView {
  return status === "scheduled" ? "play" : "match";
}

export function traceIndexForKey(key: string, index: number, points: number): number | null {
  const last = Math.max(0, points - 1);
  if (key === "Home") return 0;
  if (key === "End") return last;
  if (key === "ArrowRight" || key === "ArrowUp") return Math.min(last, index + 1);
  if (key === "ArrowLeft" || key === "ArrowDown") return Math.max(0, index - 1);
  return null;
}
