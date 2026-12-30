"use client";

import type { CricketWorm, MatchDetailScoreboard, SportMatch } from "@/domain/matches";

import { Hero } from "../hero";
import { Graph } from "../graph";
import type { HeaderProps } from "../match-page";
import type { YourAnswer } from "../your-match";
import { InningsScore } from "./innings";
import { css } from "../parts";
import s from "../match-page.module.css";

/** Both innings, over both innings' runs. */
export function CricketHeader({ match, scoreboard, answers, innerRef }: HeaderProps) {
  return (
    <Hero match={match} scoreboard={scoreboard} innerRef={innerRef} score={<InningsScore match={match} />} status={statusOf(match, scoreboard)}>
      {scoreboard.worm?.innings.length ? <Worm match={match} worm={scoreboard.worm} answers={answers} /> : null}
    </Hero>
  );
}

/** What a chase still needs, or how it ended. */
export function statusOf(match: SportMatch, { intel }: MatchDetailScoreboard): string {
  if (match.status === "finished") return (match.resultLine ?? "Full time").replace(/\s*\(.*\)$/, "");
  const need = /need (\d+) from (\d+) balls?/i.exec(intel.resultNote ?? "");
  return need ? `Need ${need[1]} off ${need[2]}` : "Live";
}

/** "2:15.3" as the ball it was in its innings. */
export function ballOf(worm: CricketWorm, stamp: string): number | null {
  if (stamp === "FT") return worm.innings[worm.innings.length - 1].runs.length;
  const parts = /^\d:(\d+)\.(\d)$/.exec(stamp);
  return parts ? Number(parts[1]) * 6 + Number(parts[2]) : null;
}

const floor = 196, tall = 184;

/** Both innings climb from the same ball, so the side ahead is the line on top. A dot is a wicket. */
function Worm({ match, worm, answers }: { match: SportMatch; worm: CricketWorm; answers: YourAnswer[] }) {
  const chase = worm.innings.find((innings) => innings.target);
  const most = Math.max(1, ...worm.innings.flatMap((innings) => [innings.runs[innings.runs.length - 1] ?? 0, innings.target ?? 0]));
  const x = (ball: number) => (ball / worm.maxBalls) * 100;
  const y = (runs: number) => floor - (runs / most) * tall;
  const line = (runs: number[]) => `M0 ${floor}${runs.map((total, index) => `L${(x(index + 1) * 10).toFixed(1)} ${y(total).toFixed(1)}`).join("")}`;
  return (
    <Graph
      climbs
      label={`Runs by ball: ${worm.innings.map((innings) => `${match[innings.side].name} ${innings.runs[innings.runs.length - 1] ?? 0}`).join(", ")}`}
      // The end of the powerplay.
      seams={worm.maxBalls === 120 ? [x(36)] : []}
      now={match.status === "live" ? x(worm.innings[worm.innings.length - 1].runs.length) : undefined}
      answers={answers}
      placeOf={(at) => { const ball = ballOf(worm, at); return ball == null ? null : x(ball); }}
      marks={worm.innings.flatMap((innings) => innings.wickets.map((wicket) => (
        <span key={`${innings.side}${wicket.ball}${wicket.player}`} className={s.fall} data-side={innings.side} title={`${wicket.player}, ${wicket.score}`}
          style={css({ left: `${x(wicket.ball)}%`, top: `${y(innings.runs[wicket.ball - 1] ?? 0) / 2}%` })} />
      )))}
    >
      {chase?.target ? <line className={s.target} x1="0" x2="1000" y1={y(chase.target)} y2={y(chase.target)} /> : null}
      <g className={s.draw}>
        {worm.innings.map((innings) => (
          <g key={innings.side} className={s.runs} data-side={innings.side}>
            <path d={`${line(innings.runs)}V${floor}Z`} /><path d={line(innings.runs)} />
          </g>
        ))}
      </g>
    </Graph>
  );
}
