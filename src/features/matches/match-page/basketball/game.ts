import type { MatchDetailScoreboard, MatchScoreFlow } from "@/domain/matches";
import { gameClock } from "@/domain/predictions";

type Side = "home" | "away";

/** "Q3 4:18" as game seconds, or null when the game has not reached it. */
export function secondOf(flow: MatchScoreFlow, stamp: string): number | null {
  if (stamp === "FT") return flow.t[flow.t.length - 1];
  const [label, clock] = stamp.split(" ");
  const period = flow.periods.find((entry) => entry.label === label);
  const [minutes, seconds] = (clock ?? "").split(":").map(Number);
  return period && Number.isFinite(minutes) && Number.isFinite(seconds) ? period.end - minutes * 60 - seconds : null;
}

/** The score after the last basket by this second. */
function scoreAt(flow: MatchScoreFlow, second: number) {
  const index = flow.t.findLastIndex((time) => time <= second);
  return `${flow.home[Math.max(0, index)]} – ${flow.away[Math.max(0, index)]}`;
}

export type GameMoment = { side: Side; second: number; clock: string; kind: "run" | "lead"; who: string; score: string };
const mostRuns = 3;

/** What turned the game: its longest runs, and the basket that last changed the lead. */
export function gameMoments({ flow, timeline }: MatchDetailScoreboard): GameMoment[] {
  if (!flow) return [];
  const runs = [...flow.runs].sort((a, b) => b.points - a.points).slice(0, mostRuns).map((run): GameMoment => ({
    side: run.side, second: run.end, clock: gameClock(flow, run.end), kind: "run", who: `${run.points}–0 run`, score: scoreAt(flow, run.end),
  }));
  const last = timeline.findLast((event) => event.type === "score" && event.side && !event.marker);
  const second = last && secondOf(flow, last.minute);
  const shooter = last?.secondary && /^(.+?) makes? /.exec(last.secondary)?.[1];
  const lead: GameMoment[] = last?.side && second != null && shooter ? [{ side: last.side, second, clock: last.minute, kind: "lead", who: shooter, score: last.player.replace(/\s*-\s*/, " – ") }] : [];
  return [...runs, ...lead].sort((a, b) => a.second - b.second);
}
