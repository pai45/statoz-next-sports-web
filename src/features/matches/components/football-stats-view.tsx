"use client";
import { typography } from "@statoz/design-system/web/tokens/typography";

import { useState } from "react";

import { BoltIcon, ShowChartIcon, accentVar } from "@statoz/design-system/web";
import type { MatchDetailScoreboard, SportMatch } from "@/domain/matches";

import { CommentaryView } from "./match-report-parts";
import { MatchPitchView } from "./match-pitch-view";
import {
  EmptyPanel,
  SectionHeading,
  StatsRow,
} from "./match-stats-shell";
import { MatchTraceChart } from "./match-trace-chart";
import { FootballMomentumChart } from "./football-momentum-chart";
import { FootballOverview } from "./football-overview";
import { TeamStatGroups } from "./report-overview";
import { FootballShotMap } from "./football-shot-map";
import styles from "./match-stats.module.css";
import { MatchStatsLayout } from "./match-stats-layout";

/**
 * The football report.
 *
 * OVERVIEW tells the match the way a match centre does (report, momentum and
 * top stats, events, then form, meetings and the table), TEAM STATS holds every
 * figure with the full momentum chart and shot map, LINEUPS the pitch, and
 * COMMENTARY the play-by-play.
 */

const tabs = ["OVERVIEW", "TEAM STATS", "LINEUPS", "COMMENTARY"];

export function FootballStatsView({
  match,
  scoreboard,
}: {
  match: SportMatch;
  scoreboard: MatchDetailScoreboard;
}) {
  const [tab, setTab] = useState(tabs[0]);

  return (
    <MatchStatsLayout match={match} sections={tabs} selected={tab} onSelect={setTab}>
        {tab === "OVERVIEW" ? <FootballOverview match={match} scoreboard={scoreboard} onAllStats={() => setTab("TEAM STATS")} /> : null}
        {tab === "TEAM STATS" ? <TeamStats match={match} scoreboard={scoreboard} /> : null}
        {tab === "LINEUPS" ? <MatchPitchView match={match} scoreboard={scoreboard} /> : null}
        {tab === "COMMENTARY" ? <CommentaryView match={match} commentary={scoreboard.commentary} /> : null}
    </MatchStatsLayout>
  );
}

function TeamStats({ match, scoreboard }: { match: SportMatch; scoreboard: MatchDetailScoreboard }) {
  const figures = scoreboard.statGroups?.length || scoreboard.stats.length;
  return (
    <div className={styles.stack}>
      {figures ? (
        <section className={`${styles.tight} spanFull`}>
          <SectionHeading label="TEAM STATS" />
          <TeamStatGroups match={match} scoreboard={scoreboard} />
        </section>
      ) : null}
      <Momentum match={match} scoreboard={scoreboard} />
    </div>
  );
}

function Momentum({ match, scoreboard }: { match: SportMatch; scoreboard: MatchDetailScoreboard }) {
  if (!scoreboard.trace && !scoreboard.momentum) {
    return (
      <EmptyPanel
        icon={ShowChartIcon}
        spark={BoltIcon}
        title="Pressure feed offline"
        message="Momentum will map the match once enough live actions arrive."
      />
    );
  }
  return (
    <>
      <div className="spanFull">
        {scoreboard.momentum ? <FootballMomentumChart match={match} momentum={scoreboard.momentum} /> : scoreboard.trace ? <MatchTraceChart match={match} trace={scoreboard.trace} /> : null}
      </div>
      <div className="spanFull">
        <FootballShotMap match={match} shots={scoreboard.shots ?? []} />
      </div>
      {scoreboard.momentum ? null : (
        <section className={`${styles.tight} spanFull`}>
          <SectionHeading label="PRESSURE READ" />
          <StatsRow accent={accentVar("cyan")}>
            <p style={{ margin: 0, color: "var(--ds-color-text-muted)", fontSize: typography.sizeRem.p12 }}>
              Drag the trace to read either side&rsquo;s pressure at any point. Goals ride the plot as
              markers, and the one that decided it carries the halo.
            </p>
          </StatsRow>
        </section>
      )}
    </>
  );
}
