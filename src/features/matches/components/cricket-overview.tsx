"use client";

import type { CricketWorm, InningsLine, MatchDetailScoreboard, SportMatch } from "@/domain/matches";

import { CricketWormChart } from "./cricket-worm-chart";
import { reportColors } from "./football-momentum-chart";
import stats from "./match-stats.module.css";
import { SectionHeading } from "./match-stats-shell";
import { MatchInfoStrip, OverviewCard as Card, TableCard, TopStats, fallbackTopStats, type Colors } from "./report-overview";
import styles from "./report-overview.module.css";

/**
 * The cricket overview, in the football overview's order: where, when and the
 * toss, the worm beside the four figures that matter, then each innings the
 * way a scorecard summary reads it (top batters, top bowlers, fall of
 * wickets), and the table.
 */
export function CricketOverview({ match, scoreboard, onAllStats }: { match: SportMatch; scoreboard: MatchDetailScoreboard; onAllStats?: () => void }) {
  const colors = reportColors(match);
  const top = scoreboard.topStats?.length ? scoreboard.topStats : fallbackTopStats(scoreboard.stats);
  const worm = scoreboard.worm?.innings.length ? scoreboard.worm : undefined;
  const innings = scoreboard.innings ?? [];

  return (
    <div className={stats.stack}>
      <MatchInfoStrip match={match} scoreboard={scoreboard} />
      {worm ? <Card full={!top.length}><CricketWormChart match={match} worm={worm} /></Card> : null}
      {top.length ? <Card full={!worm}><TopStats match={match} rows={top} colors={colors} onAllStats={onAllStats} /></Card> : null}
      {innings.map((line, index) => (
        <Card key={`${line.side}-${index}`} full={innings.length === 1}>
          <InningsCard match={match} line={line} number={index + 1} wickets={worm?.innings.find((entry) => entry.side === line.side)?.wickets ?? []} colors={colors} />
        </Card>
      ))}
      {scoreboard.table ? <Card full><TableCard match={match} table={scoreboard.table} colors={colors} /></Card> : null}
    </div>
  );
}

/** One innings: its total, the three best innings in it, the two best spells against it, and how the wickets fell. */
function InningsCard({ match, line, number, wickets, colors }: { match: SportMatch; line: InningsLine; number: number; wickets: CricketWorm["innings"][number]["wickets"]; colors: Colors }) {
  const bowlingSide = line.side === "home" ? "away" : "home";
  const batters = line.batting.filter((batter) => batter.balls > 0 || batter.runs > 0).sort((a, b) => b.runs - a.runs || a.balls - b.balls).slice(0, 3);
  const bowlers = line.bowling.slice().sort((a, b) => b.wickets - a.wickets || a.runs - b.runs).slice(0, 2);
  return (
    <>
      <SectionHeading label={`${number === 1 ? "1ST" : "2ND"} INNINGS`} />
      <header className={styles.inningsTop}>
        <b style={{ color: colors[line.side] }}>{line.team}</b>
        <strong className="ds-tabular">{line.score}</strong>
        <small>{line.overs} · RR {line.runRate}{line.target ? ` · Target ${line.target}` : ""}</small>
      </header>
      {batters.length ? (
        <div className={styles.inningsBlock}>
          <h4>Top batters</h4>
          <ul>
            {batters.map((batter) => (
              <li key={batter.name}>
                <span>{batter.name}{batter.dismissal ? "" : <abbr title="not out">*</abbr>}</span>
                <b className="ds-tabular">{batter.runs}</b>
                <small className="ds-tabular">({batter.balls}) · {batter.fours}×4 · {batter.sixes}×6</small>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {bowlers.length ? (
        <div className={styles.inningsBlock}>
          <h4>Top bowlers <small style={{ color: colors[bowlingSide] }}>{match[bowlingSide].shortName}</small></h4>
          <ul>
            {bowlers.map((bowler) => (
              <li key={bowler.name}>
                <span>{bowler.name}</span>
                <b className="ds-tabular">{bowler.wickets}-{bowler.runs}</b>
                <small className="ds-tabular">{bowler.overs} ov{bowler.maidens ? ` · ${bowler.maidens} M` : ""}</small>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {wickets.length ? (
        <div className={styles.inningsBlock}>
          <h4>Fall of wickets</h4>
          <ol className={styles.fallOfWickets}>
            {wickets.map((wicket) => (
              <li key={`${wicket.ball}-${wicket.player}`}>
                <b className="ds-tabular">{wicket.score} <i>{wicket.over} ov</i></b>
                <small title={wicket.player}>{wicket.player}</small>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </>
  );
}
