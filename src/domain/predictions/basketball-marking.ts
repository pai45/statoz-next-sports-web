import type { MatchDetailScoreboard, SportMatch } from "@/domain/matches";

import { bandsTo, buckets, atTheEnd, leader, markerFrom, sum, type BaseMoment, type Pair, type QuizMarker, type Rule } from "./marking";

/** Marks basketball quiz answers from the score after every basket. */

type Moment = BaseMoment & { score: Pair };

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/** "Q3 4:18": the quarter and what was left of it. */
export function gameClock(flow: Pick<NonNullable<MatchDetailScoreboard["flow"]>, "periods">, second: number): string {
  const period = flow.periods.find((entry) => second <= entry.end) ?? flow.periods[flow.periods.length - 1];
  return `${period.label} ${clock(Math.max(0, period.end - second))}`;
}

/** The points a night usually brings: an NBA game runs a quarter longer than a WNBA one. */
const totalBands = { short: [149, 164, 179], long: [209, 224, 239] };
export const pointBands = (match: SportMatch) => (match.leagueId === "wnba" ? totalBands.short : totalBands.long);
export const pointOptions = (match: SportMatch) => bandsTo(pointBands(match)).map(([from, to]) => (from === 0 ? `Under ${to + 1}` : to === Infinity ? `${from} or more` : `${from} - ${to}`));

/** Null until both sides have a score. */
export function basketballMarker(match: SportMatch, scoreboard?: Partial<MatchDetailScoreboard>): QuizMarker | null {
  const score = { home: Number(match.homeScore), away: Number(match.awayScore) };
  if (match.homeScore == null || match.awayScore == null || !Number.isFinite(score.home) || !Number.isFinite(score.away)) return null;
  const over = match.status === "finished";
  const flow = scoreboard?.flow;
  const moments: Moment[] = [
    ...(flow ? flow.t.map((second, index) => ({ stamp: gameClock(flow, second), over: false, score: { home: flow.home[index], away: flow.away[index] } })) : []),
    { stamp: over ? "FT" : undefined, over, score },
  ];
  const rules: Record<string, Rule<Moment>> = {
    q1: atTheEnd((moment) => { const ahead = leader(moment.score); return ahead ? (ahead === "home" ? 0 : 1) : null; }),
    q2: buckets((moment) => sum(moment.score), pointBands(match)),
    // A lead comes and goes, so no margin is ever out of reach.
    q3: atTheEnd((moment) => bandsTo([5, 10, 15]).findIndex(([, to]) => Math.abs(moment.score.home - moment.score.away) <= to)),
  };
  return markerFrom(moments, (_, question) => rules[question.id]);
}
