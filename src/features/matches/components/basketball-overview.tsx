"use client";

import type { CSSProperties } from "react";

import type { MatchDetailScoreboard, SportMatch, StatLeader } from "@/domain/matches";

import { BasketballLeadTracker } from "./basketball-lead-tracker";
import { reportColors } from "./football-momentum-chart";
import stats from "./match-stats.module.css";
import { SectionHeading } from "./match-stats-shell";
import { FormCard, HeadToHeadCard, MatchInfoStrip, OverviewCard as Card, TableCard, TopStats, fallbackTopStats, type Colors } from "./report-overview";
import styles from "./report-overview.module.css";

/**
 * The basketball overview, in the football overview's order: where and when,
 * the game flow beside the four figures that matter, the score by quarter and
 * the game's leaders, then form, this season's meetings and the standings.
 */
export function BasketballOverview({ match, scoreboard, onAllStats }: { match: SportMatch; scoreboard: MatchDetailScoreboard; onAllStats?: () => void }) {
  const colors = reportColors(match);
  const top = scoreboard.topStats?.length ? scoreboard.topStats : fallbackTopStats(scoreboard.stats);
  const { form, headToHead, table, scoreRows } = scoreboard;
  const flow = scoreboard.flow && scoreboard.flow.t.length > 1 ? scoreboard.flow : undefined;
  const leaders = scoreboard.leaders ?? [];

  return (
    <div className={stats.stack}>
      <MatchInfoStrip match={match} scoreboard={scoreboard} />
      {flow ? <Card full={!top.length}><BasketballLeadTracker match={match} flow={flow} /></Card> : null}
      {top.length ? <Card full={!flow}><TopStats match={match} rows={top} colors={colors} onAllStats={onAllStats} /></Card> : null}
      {scoreRows.length ? <Card full={!leaders.length}><LineScore match={match} rows={scoreRows} colors={colors} /></Card> : null}
      {leaders.length ? <Card full={!scoreRows.length}><GameLeaders match={match} leaders={leaders} colors={colors} /></Card> : null}
      {form ? <Card full={!headToHead}><FormCard match={match} form={form} colors={colors} /></Card> : null}
      {headToHead ? <Card full={!form}><HeadToHeadCard match={match} record={headToHead} colors={colors} draws={false} note="Earlier meetings this season." /></Card> : null}
      {table ? <Card full><TableCard match={match} table={table} colors={colors} /></Card> : null}
    </div>
  );
}

/** The box-score line: each quarter's points, the higher one marked, then the total. */
function LineScore({ match, rows, colors }: { match: SportMatch; rows: MatchDetailScoreboard["scoreRows"]; colors: Colors }) {
  const sides = ["home", "away"] as const;
  const winner = Number(match.homeScore) > Number(match.awayScore) ? "home" : Number(match.awayScore) > Number(match.homeScore) ? "away" : undefined;
  return (
    <>
      <SectionHeading label="SCORE BY QUARTER" />
      <table className={styles.lineScore}>
        <thead>
          <tr><th scope="col">Team</th>{rows.map((row) => <th key={row.label} scope="col">{row.label}</th>)}<th scope="col">T</th></tr>
        </thead>
        <tbody>
          {sides.map((side) => {
            const other = side === "home" ? "away" : "home";
            return (
              <tr key={side} style={{ "--row-color": colors[side] } as CSSProperties}>
                <th scope="row"><i aria-hidden="true" />{match[side].shortName}</th>
                {rows.map((row) => <td key={row.label} className="ds-tabular" data-won={Number(row[side]) > Number(row[other]) || undefined}>{row[side]}</td>)}
                <td className="ds-tabular" data-total data-won={winner === side || undefined}>{side === "home" ? match.homeScore : match.awayScore}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}

const categoryOrder = ["POINTS", "REBOUNDS", "ASSISTS"];

/** Each category's leader on both sides, face to face. */
function GameLeaders({ match, leaders, colors }: { match: SportMatch; leaders: StatLeader[]; colors: Colors }) {
  const categories = [...new Set(leaders.map((leader) => leader.note))].sort((a, b) => (categoryOrder.indexOf(a) + 1 || 99) - (categoryOrder.indexOf(b) + 1 || 99));
  const word = (note: string) => note.charAt(0) + note.slice(1).toLowerCase();
  return (
    <>
      <SectionHeading label="GAME LEADERS" />
      <ul className={styles.leaders}>
        {categories.map((note) => {
          const pick = (side: "home" | "away") => leaders.find((leader) => leader.side === side && leader.note === note);
          const cell = (side: "home" | "away") => {
            const leader = pick(side);
            // Older feeds name one leader per category; leave the other side empty rather than dashing it.
            if (!leader) return <span className={styles.leader} data-side={side} />;
            return (
              <span className={styles.leader} data-side={side}>
                <b className="ds-tabular" style={{ color: colors[side] }}>{leader.line}</b>
                <span>{leader.name}</span>
              </span>
            );
          };
          return (
            <li key={note} aria-label={`${word(note)}: ${match.home.shortName} ${pick("home")?.name ?? "none"} ${pick("home")?.line ?? ""}, ${match.away.shortName} ${pick("away")?.name ?? "none"} ${pick("away")?.line ?? ""}`}>
              {cell("home")}
              <small>{word(note)}</small>
              {cell("away")}
            </li>
          );
        })}
      </ul>
    </>
  );
}
