"use client";

import { useState, type CSSProperties, type ReactNode } from "react";

import { InteractiveLineChart } from "@statoz/design-system/web";
import { Section, css } from "@/features/matches/match-page/parts";
import { useBrowserTimeZone } from "@/features/matches/use-browser-time-zone";
import chart from "@/features/picks/components/market-detail.module.css";

import { niceScale, type Step } from "./record";
import s from "./history.module.css";

/**
 * How you have done so far, on the panel and the graph of a pick's page. Each
 * match or pick holds the line until the next one; slide along it to see them.
 */
export function RunGraph({ title, steps, color, from, least, limits, format, says, waiting }: {
  title: string;
  steps: Step[];
  color: string;
  /** Where the line starts before the first of them, for a sum. A share has no such place. */
  from?: number;
  /** The smallest spread worth the full height, so a small move does not look like a leap. */
  least: number;
  limits?: [number, number];
  format: (value: number) => string;
  /** How it stands now, in words. */
  says: string;
  /** Said in its place while there is nothing to draw. */
  waiting: string;
}) {
  const timeZone = useBrowserTimeZone();
  const [at, setAt] = useState<number | null>(null);
  const day = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone }).format(new Date(iso));
  const first = from === undefined ? 0 : 1;
  // The last one holds its value up to now, so it is a step like the others and not a dot.
  const values = steps.length ? [...(from === undefined ? [] : [from]), ...steps.map(({ value }) => value), steps.at(-1)!.value] : [];
  const nice = values.length ? niceScale(values, least) : niceScale(limits ?? [0, least], least);
  const scale = { min: Math.max(limits?.[0] ?? -Infinity, nice.min), max: Math.min(limits?.[1] ?? Infinity, nice.max) };
  const top = (value: number) => (100 * (scale.max - value)) / (scale.max - scale.min);
  const ticks = nice.ticks.filter((tick) => tick >= scale.min && tick <= scale.max);
  const now = values.length - 1, shown = at === null ? now : Math.min(at, now);
  const step = shown < now ? steps[shown - first] : undefined;

  const end: ReactNode = step
    ? <p className={s.says} role="status"><span>{step.label}</span><b data-tone={step.tone}>{step.result}</b></p>
    : <p className={s.says} role="status"><span>{steps.length ? says : waiting}</span></p>;
  return (
    <div className={s.graph} style={css({ "--tint": color })}>
      <Section title={title} end={end}>
        <div className={chart.chart} data-looking={step ? true : undefined}>
          <div className={chart.traces} style={css({ "--intervals": Math.max(1, now) })}>
            <div className={chart.guides} aria-hidden="true">{ticks.map((tick) => <span key={tick} style={{ top: `${top(tick)}%` }}>{format(tick)}</span>)}</div>
            {values.length ? (
              <InteractiveLineChart
                className={chart.plot}
                series={[{ id: "run", label: title, values, color, fill: true }]}
                stepped
                scale={scale}
                selectedIndex={step ? shown : null}
                onSelectedIndexChange={(index) => setAt(index >= now ? null : Math.max(first, index))}
                label={`${title}, one step for each`}
                valueText={(value, index) => { const one = steps[index - first]; return index < now && one ? `${one.label}, ${one.result}. ${format(value)}` : `Now ${format(value)}`; }}
                height="100%"
              />
            ) : null}
          </div>
          {values.length ? (
            <ul className={chart.ends} aria-hidden="true">
              <li key={steps.length} className={s.tag} style={{ "--line": color, top: `${top(values[shown])}%` } as CSSProperties}><b>{format(values[shown])}</b></li>
            </ul>
          ) : null}
        </div>
        {steps.length ? (
          <div className={chart.axis}>
            <time dateTime={steps[0].at}>{day(steps[0].at)}</time>
            {step ? <button className={chart.reset} type="button" onClick={() => setAt(null)} aria-label={`${day(step.at)}, back to now`}><time dateTime={step.at}>{day(step.at)}</time><span aria-hidden="true">×</span></button> : null}
            <span>Now</span>
          </div>
        ) : null}
      </Section>
    </div>
  );
}
