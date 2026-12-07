"use client";

import { useRef, useState, type CSSProperties, type PointerEvent } from "react";

import type { CricketWorm, SportMatch } from "@/domain/matches";

import { traceIndexForKey } from "../stats-presentation";
import { reportColors } from "./football-momentum-chart";
import styles from "./match-stats.module.css";

/**
 * Cricket's worm: each innings' runs after every legal ball, in its side's
 * colour, with a dot on the ball each wicket fell and the chase's target as a
 * dashed line. Hover, drag or arrow along it to compare both innings at the
 * same ball.
 */

const viewWidth = 1000;
const viewHeight = 200;
const top = 8;

const overText = (ball: number) => `${Math.floor(ball / 6)}.${ball % 6}`;

export function CricketWormChart({ match, worm }: { match: SportMatch; worm: CricketWorm }) {
  const canvas = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const colors = reportColors(match);
  const { maxBalls } = worm;
  const highest = Math.max(1, ...worm.innings.flatMap((innings) => [innings.runs.at(-1) ?? 0, innings.target ?? 0]));
  const step = highest > 250 ? 100 : 50;
  const ceiling = Math.ceil((highest * 1.05) / step) * step;
  const x = (ball: number) => (ball / maxBalls) * viewWidth;
  const y = (runs: number) => viewHeight - (runs / ceiling) * (viewHeight - top);
  const pct = (value: number, whole: number) => `${(value / whole) * 100}%`;
  const overStep = maxBalls > 120 ? 60 : 30;

  const at = (innings: CricketWorm["innings"][number], ball: number) => {
    const reached = Math.min(ball, innings.runs.length);
    const runs = reached ? innings.runs[reached - 1] : 0;
    const wickets = innings.wickets.filter((wicket) => wicket.ball <= reached).length;
    return { reached, runs, wickets };
  };
  const longest = Math.max(1, ...worm.innings.map((innings) => innings.runs.length));
  const total = (innings: CricketWorm["innings"][number]) => `${innings.runs.at(-1) ?? 0}/${innings.wickets.length} (${overText(innings.runs.length).replace(/\.0$/, "")})`;
  const sideColor = (side: "home" | "away") => colors[side];
  const short = (side: "home" | "away") => match[side].shortName;

  const ballAt = (clientX: number) => {
    const rect = canvas.current?.getBoundingClientRect();
    if (!rect) return null;
    const ball = Math.round(Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width))) * maxBalls);
    return Math.min(longest, Math.max(1, ball));
  };
  const scrub = (event: PointerEvent<HTMLDivElement>) => setActive(ballAt(event.clientX));
  const describe = (ball: number) => `Over ${overText(ball)}: ${worm.innings.map((innings) => {
    const now = at(innings, ball);
    return `${short(innings.side)} ${now.runs}/${now.wickets}`;
  }).join(", ")}`;
  const ordered = (["home", "away"] as const).flatMap((side) => worm.innings.filter((innings) => innings.side === side));
  const chase = worm.innings.find((innings) => innings.target);

  return (
    <section className={styles.momentumPanel} data-compact aria-label="Run worm">
      <header className={styles.momentumHead}>
        <h3 className={styles.sectionHeading}>RUN WORM</h3>
        <span className={styles.momentumLegend}>
          <span><i style={{ background: colors.home }} />{match.home.shortName}</span>
          <span><i style={{ background: colors.away }} />{match.away.shortName}</span>
        </span>
      </header>

      <p className={styles.momentumReadout} aria-live="polite">
        {active === null ? (
          <>
            {ordered[0] ? <span style={{ color: sideColor(ordered[0].side) }}>{short(ordered[0].side)} {total(ordered[0])}</span> : <span />}
            <small>{chase?.target ? `TARGET ${chase.target}` : "RUNS BY BALL"}</small>
            {ordered[1] ? <span style={{ color: sideColor(ordered[1].side) }}>{short(ordered[1].side)} {total(ordered[1])}</span> : <span />}
          </>
        ) : (
          <>
            <b className="ds-tabular">OVER {overText(active)}</b>
            <span className="ds-tabular">
              {ordered.map((innings) => {
                const now = at(innings, active);
                return <span key={innings.side} style={{ color: sideColor(innings.side), marginRight: 10 }}>{short(innings.side)} {now.runs}/{now.wickets}</span>;
              })}
            </span>
            <small>{chase && active <= chase.runs.length ? `NEED ${Math.max(0, chase.target! - at(chase, active).runs)} OFF ${maxBalls - active}` : " "}</small>
          </>
        )}
      </p>

      <div
        ref={canvas}
        className={styles.momentumCanvas}
        role="slider"
        tabIndex={0}
        aria-label="Runs by ball, both innings"
        aria-valuemin={1}
        aria-valuemax={longest}
        aria-valuenow={active ?? longest}
        aria-valuetext={describe(active ?? longest)}
        onPointerMove={scrub}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          scrub(event);
        }}
        onPointerLeave={(event) => { if (event.pointerType === "mouse") setActive(null); }}
        onBlur={() => setActive(null)}
        onKeyDown={(event) => {
          if (event.key === "Escape") { setActive(null); return; }
          const next = traceIndexForKey(event.key, (active ?? longest) - 1, longest);
          if (next === null) return;
          event.preventDefault();
          setActive(next + 1);
        }}
      >
        <svg viewBox={`0 0 ${viewWidth} ${viewHeight}`} preserveAspectRatio="none" aria-hidden="true">
          {Array.from({ length: Math.floor(ceiling / step) + 1 }, (_, index) => index * step).map((runs) => (
            <line key={runs} x1={0} x2={viewWidth} y1={y(runs)} y2={y(runs)} className={styles.wormGrid} vectorEffect="non-scaling-stroke" />
          ))}
          {chase?.target ? <line x1={0} x2={viewWidth} y1={y(chase.target)} y2={y(chase.target)} className={styles.wormTargetLine} vectorEffect="non-scaling-stroke" /> : null}
          {worm.innings.map((innings) => (
            <polyline key={innings.side} className={styles.wormLine} stroke={sideColor(innings.side)} vectorEffect="non-scaling-stroke"
              points={[`0,${y(0)}`, ...innings.runs.map((runs, index) => `${x(index + 1).toFixed(1)},${y(runs).toFixed(1)}`)].join(" ")} />
          ))}
          {match.status === "live" && longest < maxBalls ? <line x1={x(longest)} x2={x(longest)} y1={4} y2={viewHeight} className={styles.momentumNow} vectorEffect="non-scaling-stroke" /> : null}
        </svg>
        <div className={styles.chartLayer}>
        {Array.from({ length: Math.floor(ceiling / step) }, (_, index) => (index + 1) * step).map((runs) => (
          <span key={runs} className={styles.wormGridLabel} style={{ top: pct(y(runs), viewHeight) }} aria-hidden="true">{runs}</span>
        ))}
        {chase?.target ? <span className={styles.wormTarget} style={{ top: pct(y(chase.target), viewHeight) }} aria-hidden="true">Target {chase.target}</span> : null}
        {worm.innings.flatMap((innings) => innings.wickets.map((wicket) => (
          <span key={`${innings.side}-${wicket.ball}-${wicket.player}`} className={styles.wormDot} title={`${wicket.player} ${wicket.score} (${wicket.over})`}
            style={{ left: pct(x(wicket.ball), viewWidth), top: pct(y(innings.runs[wicket.ball - 1] ?? 0), viewHeight), "--event-color": sideColor(innings.side) } as CSSProperties} />
        )))}
        </div>
        {active !== null ? <span className={styles.momentumGuide} style={{ left: pct(x(active), viewWidth) }} aria-hidden="true" /> : null}
      </div>

      <footer className={styles.flowAxis} aria-hidden="true">
        {Array.from({ length: maxBalls / overStep + 1 }, (_, index) => index * overStep).map((ball) => (
          <span key={ball} style={{ left: pct(x(ball), viewWidth), transform: ball === 0 ? "none" : ball === maxBalls ? "translateX(-100%)" : undefined }}>{ball / 6}</span>
        ))}
      </footer>
      <p className={styles.momentumNote}>Overs along the bottom; dots mark wickets.</p>
    </section>
  );
}
