"use client";

import { useState } from "react";
import Link from "next/link";
import boxIds from "@/mocks/players/box-ids.json";

import { FilterChips, GridOnIcon, ShowChartIcon, accentVar } from "@statoz/design-system/web";
import type { MatchDetailScoreboard, SportMatch } from "@/domain/matches";

import { CommentaryView, LineupsView, TimelineList } from "./match-report-parts";
import {
  EmptyPanel,
  SectionHeading,
  StatsRow,
} from "./match-stats-shell";
import { MatchTraceChart } from "./match-trace-chart";
import { BasketballOverview } from "./basketball-overview";
import { TeamStatGroups } from "./report-overview";
import { BasketballShotMap } from "./basketball-shot-map";
import styles from "./match-stats.module.css";
import { MatchStatsLayout } from "./match-stats-layout";

/**
 * The basketball report: OVERVIEW tells the game the way the football one
 * does (flow and top stats, quarters and leaders, form, series, standings),
 * TEAM STATS holds every figure with the score race and shot chart, then the
 * plays, the box score and the two rosters.
 */

const tabs = ["OVERVIEW", "TEAM STATS", "PLAYS", "BOX SCORE", "TEAMS"];

export function BasketballStatsView({
  match,
  scoreboard,
}: {
  match: SportMatch;
  scoreboard: MatchDetailScoreboard;
}) {
  const [tab, setTab] = useState(tabs[0]);

  return (
    <MatchStatsLayout match={match} sections={tabs} selected={tab} onSelect={setTab}>
        {tab === "OVERVIEW" ? <BasketballOverview match={match} scoreboard={scoreboard} onAllStats={() => setTab("TEAM STATS")} /> : null}
        {tab === "TEAM STATS" ? (
          <div className={styles.stack}>
            {scoreboard.statGroups?.length || scoreboard.stats.length ? (
              <section className={`${styles.tight} spanFull`}>
                <SectionHeading label="TEAM STATS" />
                <TeamStatGroups match={match} scoreboard={scoreboard} />
              </section>
            ) : null}
            <Flow match={match} scoreboard={scoreboard} />
          </div>
        ) : null}
        {tab === "PLAYS" ? (
          <div className={styles.stack}>
            <div className="spanFull">
              <TimelineList match={match} events={scoreboard.timeline} />
            </div>
            <div className="spanFull">
              <CommentaryView commentary={scoreboard.commentary} />
            </div>
          </div>
        ) : null}
        {tab === "BOX SCORE" ? <BoxScoreView match={match} scoreboard={scoreboard} /> : null}
        {tab === "TEAMS" ? <LineupsView match={match} scoreboard={scoreboard} heading="TEAM ROSTERS" /> : null}
    </MatchStatsLayout>
  );
}

function Flow({ match, scoreboard }: { match: SportMatch; scoreboard: MatchDetailScoreboard }) {
  const modes = ["GAME", "H1", "H2", "CLUTCH"];
  const [mode, setMode] = useState(modes[0]);
  if (!scoreboard.trace) {
    return (
      <div className="spanFull">
        <EmptyPanel
          icon={ShowChartIcon}
          title="Flow feed unavailable"
          message="Win probability and scoring coordinates have not arrived."
        />
      </div>
    );
  }
  const indices = scoreboard.trace.ticks.map((tick, index) => ({ tick, index })).filter(({ tick }) => {
    const period = Number.parseInt(tick.match(/Q(\d+)/)?.[1] ?? "0", 10);
    if (mode === "H1") return period <= 2;
    if (mode === "H2") return period >= 3;
    if (mode === "CLUTCH") {
      const clock = tick.match(/(\d+):(\d+)/);
      return period === 4 && (Number(clock?.[1] ?? 99) * 60 + Number(clock?.[2] ?? 0)) <= 300;
    }
    return true;
  }).map(({ index }) => index);
  const first = indices[0] ?? 0;
  const last = indices.at(-1) ?? Math.max(0, scoreboard.trace.ticks.length - 1);
  const trace = { ...scoreboard.trace, ticks: scoreboard.trace.ticks.slice(first, last + 1), home: scoreboard.trace.home.slice(first, last + 1), away: scoreboard.trace.away.slice(first, last + 1), markers: scoreboard.trace.markers?.filter((marker) => marker.index >= first && marker.index <= last).map((marker) => ({ ...marker, index: marker.index - first })) };
  return (
    <>
      <div className="spanFull">
        <FilterChips options={modes} selected={mode} onSelect={setMode} label="Score race period" />
        <MatchTraceChart match={match} trace={trace} />
      </div>
      <BasketballShotMap match={match} shots={scoreboard.basketballShots ?? []} />
      <section className={`${styles.tight} spanFull`}>
        <SectionHeading label="SCORING RUNS" />
        {scoreboard.scoreRows.map((row) => (
          <StatsRow key={row.label} accent={accentVar("orange")}>
            <span className={styles.comparisonHead}>
              <b className="ds-tabular">{row.home}</b>
              <small>{row.label}</small>
              <b className="ds-tabular">{row.away}</b>
            </span>
          </StatsRow>
        ))}
      </section>
    </>
  );
}

function BoxScoreView({ match, scoreboard }: { match: SportMatch; scoreboard: MatchDetailScoreboard }) {
  const ids = (boxIds as Record<string,Record<string,string>>)[match.id];
  const box = scoreboard.boxScore;
  if (!box) {
    return (
      <EmptyPanel
        icon={GridOnIcon}
        title="Box score unavailable"
        message="Player totals have not been published for this fixture."
      />
    );
  }
  return (
    <div className={styles.stack}>
      {(["home", "away"] as const).map((side) => (
        <section key={side} className={`${styles.tight} spanFull`}>
          <SectionHeading label={(side === "home" ? match.home.name : match.away.name).toUpperCase()} />
          <StatsRow accent={side === "home" ? match.home.color : match.away.color}>
            <div className={styles.tableScroll} role="region" aria-label={`${side === "home" ? match.home.name : match.away.name} box score`} tabIndex={0}><table className={styles.statTable}>
              <caption className="sr-only">{side === "home" ? match.home.name : match.away.name} player totals</caption>
              <thead>
                <tr>
                  <th className={styles.tableHead}>PLAYER</th>
                  {box.columns.map((column) => (
                    <th key={column}>{column}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {box.rows
                  .filter((row) => row.side === side)
                  .map((row) => (
                    <tr key={row.name}>
                      <td>{ids?.[row.name] ? <Link className="text-cyan hover:underline" href={"/players/basketball/"+ids[row.name]}>{row.name}</Link> : row.name}</td>
                      {row.values.map((value, index) => (
                        <td key={box.columns[index]}>{value}</td>
                      ))}
                    </tr>
                  ))}
              </tbody>
            </table></div>
          </StatsRow>
        </section>
      ))}
    </div>
  );
}
