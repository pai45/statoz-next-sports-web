"use client";

import { useId } from "react";

import type { MatchMomentum, SportMatch } from "@/domain/matches";

import { Hero, Score } from "../hero";
import { Graph, SideFills, within } from "../graph";
import type { HeaderProps } from "../match-page";
import { Ball } from "../parts";
import type { YourAnswer } from "../your-match";
import s from "../match-page.module.css";

/** The score, over the match's own momentum. Who scored is told once, in the key moments. */
export function FootballHeader({ match, scoreboard, answers, innerRef }: HeaderProps) {
  return (
    <Hero match={match} scoreboard={scoreboard} innerRef={innerRef} score={<Score match={match} />} status={match.status === "live" ? (match.liveMinute == null ? "Live" : `${match.liveMinute}′`) : "Full time"}>
      {scoreboard.momentum ? <Wave match={match} momentum={scoreboard.momentum} answers={answers} /> : null}
    </Hero>
  );
}

/** A live wave stops at now, with room left for the rest of the match. */
const fullMatch = 101;

/** Home pressure rises, away pressure falls; your decided answers sit on the time line. */
function Wave({ match, momentum, answers }: { match: SportMatch; momentum: MatchMomentum; answers: YourAnswer[] }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const { values, labels, events, halfIndex } = momentum;
  const live = match.status === "live";
  const span = live ? Math.max(fullMatch, values.length) : values.length - 1;
  const x = (index: number) => (index / span) * 100;
  const area = (sign: 1 | -1) => {
    const points = values.map((value, index) => [x(index) * 10, 100 - sign * Math.max(0, value * sign) * 0.9] as const);
    const curve = points.slice(1).map(([px, py], index) => {
      const [fromX, fromY] = points[index], middle = (fromX + px) / 2;
      return `C${middle} ${fromY} ${middle} ${py} ${px} ${py}`;
    }).join("");
    return `M0 100L${points[0].join(" ")}${curve}L${points[points.length - 1][0]} 100Z`;
  };
  return (
    <Graph
      label={`Momentum through the match: ${match.home.name} above the line, ${match.away.name} below`}
      seams={halfIndex > 0 && halfIndex < values.length ? [x(halfIndex)] : []}
      now={live ? x(values.length - 1) : undefined}
      answers={answers}
      placeOf={(at) => { const index = labels.indexOf(at); return index < 0 ? null : x(index); }}
      marks={events.map((event) => (
        <span key={`${event.index}${event.side}${event.kind}`} className={s.mark} data-kind={event.kind} data-side={event.side} style={{ left: within(x(event.index)) }} title={event.label}>
          {event.kind === "goal" ? <Ball /> : null}
        </span>
      ))}
    >
      <SideFills id={id} />
      <g className={s.draw}><path d={area(1)} fill={`url(#${id}h)`} /><path d={area(-1)} fill={`url(#${id}a)`} /></g>
    </Graph>
  );
}
