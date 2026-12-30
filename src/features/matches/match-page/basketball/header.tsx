"use client";

import { useId } from "react";

import type { MatchScoreFlow, SportMatch } from "@/domain/matches";
import { gameClock } from "@/domain/predictions";

import { Hero, Score } from "../hero";
import { Graph, SideFills, within } from "../graph";
import type { HeaderProps } from "../match-page";
import type { YourAnswer } from "../your-match";
import { secondOf } from "./game";
import s from "../match-page.module.css";

/** The score, over who was ahead and by how much. */
export function BasketballHeader({ match, scoreboard, answers, innerRef }: HeaderProps) {
  const flow = scoreboard.flow && scoreboard.flow.t.length > 1 ? scoreboard.flow : undefined;
  const status = match.status === "live" ? (flow ? gameClock(flow, flow.t[flow.t.length - 1]) : "Live") : flow && flow.periods.length > 4 ? "After overtime" : "Full time";
  return (
    <Hero match={match} scoreboard={scoreboard} innerRef={innerRef} score={<Score match={match} />} status={status}>
      {flow ? <Lead match={match} flow={flow} answers={answers} /> : null}
    </Hero>
  );
}

/** A close game still fills the graph, but a two-point lead must not look like a rout. */
const smallestPeak = 8;

/** The home side's lead rises, the away side's falls, a step at every basket. */
function Lead({ match, flow, answers }: { match: SportMatch; flow: MatchScoreFlow; answers: YourAnswer[] }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const live = match.status === "live";
  const now = flow.t[flow.t.length - 1];
  const span = Math.max(live ? flow.regulation : 0, live ? flow.periods[flow.periods.length - 1].end : now);
  const x = (second: number) => (second / span) * 100;
  const margins = flow.t.map((_, index) => flow.home[index] - flow.away[index]);
  const peak = Math.max(smallestPeak, ...margins.map(Math.abs));
  const area = (sign: 1 | -1) => {
    const y = (margin: number) => 100 - (sign * Math.max(0, margin * sign) * 90) / peak;
    return `M0 100${margins.map((margin, index) => `H${(x(flow.t[index]) * 10).toFixed(1)}V${y(margin).toFixed(1)}`).join("")}H${(x(now) * 10).toFixed(1)}V100Z`;
  };
  // The quarters still to come have their place on the line too.
  const quarter = flow.regulation / 4;
  const seams = [...new Set([quarter, quarter * 2, quarter * 3, ...flow.periods.map((period) => period.end)])].filter((second) => second < span);
  const furthest = (["home", "away"] as const).flatMap((side) => {
    const sign = side === "home" ? 1 : -1, most = Math.max(...margins.map((margin) => margin * sign));
    return most > 0 ? [{ side, most, second: flow.t[margins.findIndex((margin) => margin * sign === most)] }] : [];
  });
  return (
    <Graph
      label={`The lead through the game: ${match.home.name} above the line, ${match.away.name} below`}
      seams={seams.map(x)}
      now={live ? x(now) : undefined}
      answers={answers}
      placeOf={(at) => { const second = secondOf(flow, at); return second == null ? null : x(second); }}
      marks={furthest.map(({ side, most, second }) => <span key={side} className={s.mark} data-kind="lead" data-side={side} style={{ left: within(x(second)) }} title={`${match[side].name}, biggest lead`}>+{most}</span>)}
    >
      <SideFills id={id} />
      <g className={s.draw}><path d={area(1)} fill={`url(#${id}h)`} /><path d={area(-1)} fill={`url(#${id}a)`} /></g>
    </Graph>
  );
}
