"use client";

import { useId, useRef, useState, type CSSProperties, type PointerEvent } from "react";

import type { MatchScoreFlow, SportMatch } from "@/domain/matches";

import { traceIndexForKey } from "../stats-presentation";
import { reportColors } from "./football-momentum-chart";
import styles from "./match-stats.module.css";

/**
 * Basketball's game flow, drawn like the football momentum chart: the margin
 * after every basket, the home side's leads above the line and the away
 * side's below, quarters split by dotted seams, the biggest unanswered runs
 * shaded, and each side's largest lead tagged. A live game keeps room for the
 * rest of regulation. Hover, drag or arrow along it to read the score.
 */

const viewWidth = 1000;
const viewHeight = 200;
const middle = viewHeight / 2;
const amplitude = 88;

const clockText = (seconds: number) => {
  const whole = Math.max(0, Math.round(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
};

export function BasketballLeadTracker({ match, flow }: { match: SportMatch; flow: MatchScoreFlow }) {
  const canvas = useRef<HTMLDivElement>(null);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [active, setActive] = useState<number | null>(null);
  const colors = reportColors(match);
  const count = flow.t.length;
  const live = match.status === "live";
  const played = flow.periods.at(-1)?.end ?? flow.regulation;
  const span = Math.max(flow.regulation, played);
  const end = live ? flow.t[count - 1] : played;
  const quarter = flow.regulation / 4;
  // Every regulation quarter is labelled, played or not, so a live game shows what is left.
  const periods = [...flow.periods];
  for (let start = played; start < flow.regulation; start += quarter) periods.push({ label: `Q${Math.round(start / quarter) + 1}`, start, end: start + quarter });

  const margins = flow.t.map((_, index) => flow.home[index] - flow.away[index]);
  const peak = Math.max(5, Math.ceil(Math.max(flow.largestLead.home, flow.largestLead.away) / 5) * 5);
  const x = (seconds: number) => (seconds / span) * viewWidth;
  const y = (margin: number) => middle - (margin / peak) * amplitude;
  const percentX = (seconds: number) => `${(x(seconds) / viewWidth) * 100}%`;
  const percentY = (margin: number) => `${(y(margin) / viewHeight) * 100}%`;

  // A step line: the margin holds until the next basket changes it.
  let line = `M 0 ${middle}`;
  for (let index = 1; index < count; index += 1) line += ` L ${x(flow.t[index]).toFixed(1)} ${y(margins[index - 1]).toFixed(1)} L ${x(flow.t[index]).toFixed(1)} ${y(margins[index]).toFixed(1)}`;
  line += ` L ${x(end).toFixed(1)} ${y(margins[count - 1] ?? 0).toFixed(1)}`;
  const area = `${line} L ${x(end).toFixed(1)} ${middle} Z`;

  const leadAt = (side: "home" | "away") => {
    const best = flow.largestLead[side];
    if (best <= 0) return undefined;
    const index = margins.findIndex((margin) => (side === "home" ? margin : -margin) === best);
    return index >= 0 ? { index, best } : undefined;
  };
  const tags = (["home", "away"] as const).map((side) => ({ side, lead: leadAt(side) })).filter((tag) => tag.lead);

  const indexAt = (clientX: number) => {
    const rect = canvas.current?.getBoundingClientRect();
    if (!rect) return null;
    const seconds = Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width))) * span;
    let found = 0;
    for (let index = 0; index < count; index += 1) if (flow.t[index] <= seconds) found = index;
    return found;
  };
  const scrub = (event: PointerEvent<HTMLDivElement>) => setActive(indexAt(event.clientX));

  const periodOf = (seconds: number) => periods.find((period) => seconds < period.end) ?? periods.at(-1)!;
  const stamp = (index: number) => {
    if (index === 0) return "Tip-off";
    const period = periodOf(flow.t[index]);
    return `${period.label} ${clockText(period.end - flow.t[index])}`;
  };
  const leaderText = (index: number) => {
    const margin = margins[index];
    return margin === 0 ? "TIED" : `${(margin > 0 ? match.home : match.away).shortName} +${Math.abs(margin)}`;
  };
  const describe = (index: number) => `${stamp(index)}: ${match.home.shortName} ${flow.home[index]}, ${match.away.shortName} ${flow.away[index]}, ${leaderText(index).toLowerCase()}`;
  const runLine = flow.runs.map((run) => `${(run.side === "home" ? match.home : match.away).shortName} ${run.points}-0 (${periodOf(run.start).label})`).join(" · ");

  return (
    <section className={styles.momentumPanel} data-compact aria-label="Game flow">
      <header className={styles.momentumHead}>
        <h3 className={styles.sectionHeading}>GAME FLOW</h3>
        <span className={styles.momentumLegend}>
          <span><i style={{ background: colors.home }} />{match.home.shortName}</span>
          <span><i style={{ background: colors.away }} />{match.away.shortName}</span>
        </span>
      </header>

      <p className={styles.momentumReadout} aria-live="polite">
        {active === null ? (
          <>
            <span style={{ color: colors.home }}>Largest lead {flow.largestLead.home}</span>
            <small>{flow.leadChanges} LEAD CHANGES · {flow.ties} TIES</small>
            <span style={{ color: colors.away }}>Largest lead {flow.largestLead.away}</span>
          </>
        ) : (
          <>
            <b className="ds-tabular">{stamp(active)}</b>
            <span className="ds-tabular">{match.home.shortName} {flow.home[active]} - {flow.away[active]} {match.away.shortName}</span>
            <small style={margins[active] ? { color: margins[active] > 0 ? colors.home : colors.away } : undefined}>{leaderText(active)}</small>
          </>
        )}
      </p>

      <div
        ref={canvas}
        className={styles.momentumCanvas}
        role="slider"
        tabIndex={0}
        aria-label="Score margin through the game"
        aria-valuemin={0}
        aria-valuemax={count - 1}
        aria-valuenow={active ?? count - 1}
        aria-valuetext={describe(active ?? count - 1)}
        onPointerMove={scrub}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          scrub(event);
        }}
        onPointerLeave={(event) => { if (event.pointerType === "mouse") setActive(null); }}
        onBlur={() => setActive(null)}
        onKeyDown={(event) => {
          if (event.key === "Escape") { setActive(null); return; }
          const next = traceIndexForKey(event.key, active ?? count - 1, count);
          if (next === null) return;
          event.preventDefault();
          setActive(next);
        }}
      >
        <svg viewBox={`0 0 ${viewWidth} ${viewHeight}`} preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <clipPath id={`${uid}-top`}><rect x={0} y={0} width={viewWidth} height={middle} /></clipPath>
            <clipPath id={`${uid}-bottom`}><rect x={0} y={middle} width={viewWidth} height={middle} /></clipPath>
            <linearGradient id={`${uid}-home`} gradientUnits="userSpaceOnUse" x1={0} y1={middle - amplitude} x2={0} y2={middle}>
              <stop offset="0" stopColor={colors.home} />
              <stop offset="1" stopColor={colors.home} stopOpacity={0.45} />
            </linearGradient>
            <linearGradient id={`${uid}-away`} gradientUnits="userSpaceOnUse" x1={0} y1={middle + amplitude} x2={0} y2={middle}>
              <stop offset="0" stopColor={colors.away} />
              <stop offset="1" stopColor={colors.away} stopOpacity={0.45} />
            </linearGradient>
          </defs>
          {flow.runs.map((run) => (
            <rect key={`${run.side}-${run.start}`} x={x(run.start)} width={Math.max(2, x(run.end) - x(run.start))} y={run.side === "home" ? 0 : middle} height={middle}
              fill={run.side === "home" ? colors.home : colors.away} opacity={0.1} />
          ))}
          <path d={area} fill={`url(#${uid}-home)`} clipPath={`url(#${uid}-top)`} />
          <path d={area} fill={`url(#${uid}-away)`} clipPath={`url(#${uid}-bottom)`} />
          <line x1={0} x2={viewWidth} y1={middle} y2={middle} className={styles.momentumMidline} vectorEffect="non-scaling-stroke" />
          {periods.slice(1).map((period) => (
            <line key={period.label} x1={x(period.start)} x2={x(period.start)} y1={4} y2={viewHeight - 4} className={styles.momentumSeam} vectorEffect="non-scaling-stroke" />
          ))}
          {live && end < span ? <line x1={x(end)} x2={x(end)} y1={4} y2={viewHeight - 4} className={styles.momentumNow} vectorEffect="non-scaling-stroke" /> : null}
        </svg>

        <div className={styles.chartLayer}>
        {tags.map(({ side, lead }) => (
          <span key={side} className={styles.flowTag} data-side={side}
            style={{ left: percentX(flow.t[lead!.index]), top: percentY(margins[lead!.index]), "--event-color": side === "home" ? colors.home : colors.away } as CSSProperties}
            title={`${(side === "home" ? match.home : match.away).shortName} largest lead`}>
            +{lead!.best}
          </span>
        ))}
        </div>
        {active !== null ? <span className={styles.momentumGuide} style={{ left: percentX(flow.t[active]) }} aria-hidden="true" /> : null}
      </div>

      <footer className={styles.flowAxis} aria-hidden="true">
        {periods.map((period) => (
          <span key={period.label} style={{ left: percentX((period.start + period.end) / 2) }}>{period.label}</span>
        ))}
      </footer>
      {runLine ? <p className={styles.momentumNote}>Biggest runs: {runLine}</p> : null}
    </section>
  );
}

