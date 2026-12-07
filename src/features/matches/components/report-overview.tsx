"use client";

import type { CSSProperties, ReactNode } from "react";

import type {
  LeagueTableExcerpt,
  MatchDetailScoreboard,
  MatchDetailStat,
  MatchFormGuide,
  MatchHeadToHead,
  SportMatch,
} from "@/domain/matches";

import { editorialPercentageInk } from "../editorial-accent";
import { reportColors } from "./football-momentum-chart";
import styles from "./report-overview.module.css";
import { SectionHeading } from "./match-stats-shell";
import stats from "./match-stats.module.css";

/**
 * The cards every sport's overview is built from, in a match centre's order:
 * where and when, the top stats, then the context (form, meetings, table), and
 * the grouped figures the TEAM STATS section lists. A card with no data is not
 * rendered by its overview.
 */

export type Colors = { home: string; away: string };
type Side = "home" | "away";

export const utcDate = (iso: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(new Date(iso));
const seasonless = (competition: string) => competition.replace(/^\d{4}(?:-\d{2,4})?\s+/, "");

/** One overview card; `full` spans both columns of the report grid. */
export function OverviewCard({ full = false, children }: { full?: boolean; children: ReactNode }) {
  return <section className={`${stats.tight} ${styles.card} ${full ? "spanFull" : ""}`}>{children}</section>;
}

/** Fixtures without the grouped figures still lead with their first four. */
export function fallbackTopStats(rows: MatchDetailStat[]): MatchDetailStat[] {
  return rows.slice(0, 4).map((row) => ({ ...row, label: row.label.charAt(0) + row.label.slice(1).toLowerCase() }));
}

/** "Stamford Bridge // London, England" reads as "Stamford Bridge, London". */

/** "Stamford Bridge // London, England" reads as "Stamford Bridge, London". */
const venueLine = (venue?: string) => {
  if (!venue) return undefined;
  const [ground, place] = venue.split(/\s*\/\/\s*/);
  const city = place?.split(",")[0]?.trim();
  return city && !ground.includes(city) ? `${ground}, ${city}` : ground;
};

/* ---- Where and when ------------------------------------------------------- */

/** Cricket's toss: "Gulf Giants, elected to field first" reads as "Toss: Gulf Giants, elected to field first". */
const toss = (facts: Array<{ label: string; value: string }>) => {
  const fact = facts.find((item) => item.label === "TOSS");
  return fact ? `Toss: ${fact.value}` : undefined;
};

export function MatchInfoStrip({ match, scoreboard }: { match: SportMatch; scoreboard: MatchDetailScoreboard }) {
  const { intel } = scoreboard;
  const when = match.playedAt ?? (match.status === "scheduled" ? match.kickoff : undefined);
  const parts = [
    intel.competition,
    when ? <time key="when" dateTime={when}>{utcDate(when, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</time> : undefined,
    venueLine(intel.venue),
    intel.attendance ? `${intel.attendance} attendance` : undefined,
    toss(intel.facts),
  ].filter(Boolean);
  return (
    <p className={`${styles.infoStrip} spanFull`}>
      {parts.map((part, index) => <span key={index}>{part}</span>)}
    </p>
  );
}

/* ---- Top stats ------------------------------------------------------------ */

export function TopStats({ match, rows, colors, onAllStats }: { match: SportMatch; rows: MatchDetailStat[]; colors: Colors; onAllStats?: () => void }) {
  const possession = rows.find((row) => /possession/i.test(row.label));
  const rest = rows.filter((row) => row !== possession);
  return (
    <>
      <SectionHeading label="TOP STATS" />
      {possession ? (
        <div className={styles.possession}>
          <small>{possession.label}</small>
          <div className={styles.possessionBar} role="img" aria-label={`${possession.label}: ${match.home.name} ${possession.home}, ${match.away.name} ${possession.away}`}>
            <span style={{ flexGrow: Math.max(possession.homeValue, 1), background: colors.home, color: editorialPercentageInk(colors.home) }}>{possession.home}</span>
            <span style={{ flexGrow: Math.max(possession.awayValue, 1), background: colors.away, color: editorialPercentageInk(colors.away) }}>{possession.away}</span>
          </div>
        </div>
      ) : null}
      <ul className={styles.topRows}>
        {rest.map((row) => {
          const lead: Side | undefined = row.homeValue > row.awayValue ? "home" : row.awayValue > row.homeValue ? "away" : undefined;
          return (
            <li key={row.label} aria-label={`${row.label}: ${match.home.name} ${row.home}, ${match.away.name} ${row.away}`}>
              <StatValue value={row.home} color={lead === "home" ? colors.home : undefined} />
              <span>{row.label}</span>
              <StatValue value={row.away} color={lead === "away" ? colors.away : undefined} />
            </li>
          );
        })}
      </ul>
      {onAllStats ? (
        <button type="button" className={styles.allStats} onClick={onAllStats}>
          ALL TEAM STATS <span aria-hidden="true">→</span>
        </button>
      ) : null}
    </>
  );
}

/** The leading figure sits in a pill of its side's colour, as a match centre marks it. */
export function StatValue({ value, color }: { value: string; color?: string }) {
  return (
    <b className={`${styles.statValue} ds-tabular`} data-lead={color ? true : undefined} style={color ? { background: color, color: editorialPercentageInk(color) } : undefined} aria-hidden="true">
      {value}
    </b>
  );
}

/* ---- Form, meetings, table ------------------------------------------------ */

const resultWord = { W: "Won", D: "Drew", L: "Lost" } as const;

export function FormCard({ match, form, colors }: { match: SportMatch; form: MatchFormGuide; colors: Colors }) {
  return (
    <>
      <SectionHeading label="TEAM FORM" />
      <div className={styles.formGrid}>
        {(["home", "away"] as const).map((side) => {
          const team = match[side];
          return (
            <div key={side} className={styles.formTeam}>
              <b style={{ color: colors[side] }}>{team.shortName}</b>
              {form[side].length ? (
                <ol>
                  {form[side].map((result) => (
                    <li key={`${result.date}-${result.opponent}`} title={[result.opponentName, result.competition && seasonless(result.competition)].filter(Boolean).join(" · ")}>
                      <span className={`${styles.formChip} ds-tabular`} data-result={result.result} aria-label={`${resultWord[result.result]} ${result.score}`}>{result.score}</span>
                      <span className={styles.formOpponent}>{result.venue === "home" ? "vs" : "at"} <b>{result.opponent}</b></span>
                      <time dateTime={result.date}>{utcDate(result.date, { day: "numeric", month: "short" })}</time>
                    </li>
                  ))}
                </ol>
              ) : <p className={styles.cardNote}>No recent results.</p>}
            </div>
          );
        })}
      </div>
      <p className={styles.cardNote}>Last five matches before this one, latest first.</p>
    </>
  );
}

/** `draws` is off where a game cannot be drawn; `note` says which meetings these are. */
export function HeadToHeadCard({ match, record, colors, draws = true, note }: { match: SportMatch; record: MatchHeadToHead; colors: Colors; draws?: boolean; note?: string }) {
  const total = record.homeWins + record.draws + record.awayWins;
  const short = (side: Side) => match[side].shortName;
  return (
    <>
      <SectionHeading label="HEAD-TO-HEAD" />
      <div className={styles.h2hSummary} data-columns={draws ? 3 : 2}>
        <span><b className="ds-tabular" style={{ color: colors.home }}>{record.homeWins}</b><small>{short("home")} wins</small></span>
        {draws ? <span><b className="ds-tabular">{record.draws}</b><small>Draws</small></span> : null}
        <span><b className="ds-tabular" style={{ color: colors.away }}>{record.awayWins}</b><small>{short("away")} wins</small></span>
      </div>
      <div className={styles.h2hBar} aria-hidden="true">
        <i style={{ flexGrow: record.homeWins, background: colors.home }} />
        <i style={{ flexGrow: record.draws }} data-draw />
        <i style={{ flexGrow: record.awayWins, background: colors.away }} />
      </div>
      <ol className={styles.h2hList}>
        {record.meetings.map((meeting) => {
          const guest: Side = meeting.host === "home" ? "away" : "home";
          const name = (side: Side) => <b style={meeting.winner === side ? { color: colors[side] } : undefined} data-won={meeting.winner === side || undefined}>{short(side)}</b>;
          const goals = (side: Side) => (side === "home" ? meeting.homeGoals : meeting.awayGoals);
          return (
            <li key={meeting.date}>
              <time dateTime={meeting.date}>{utcDate(meeting.date, { day: "numeric", month: "short", year: "numeric" })}</time>
              <span className={styles.h2hScore}>
                {name(meeting.host)}
                <strong className="ds-tabular">{goals(meeting.host)} - {goals(guest)}</strong>
                {name(guest)}
              </span>
              <small>{seasonless(meeting.competition)}{meeting.note ? ` · ${meeting.note}` : ""}</small>
            </li>
          );
        })}
      </ol>
      <p className={styles.cardNote}>{note ?? `Last ${total} meetings in all competitions.`}</p>
    </>
  );
}

export function TableCard({ match, table, colors }: { match: SportMatch; table: LeagueTableExcerpt; colors: Colors }) {
  const sideOf = (teamId: string): Side | undefined => (teamId === match.home.id ? "home" : teamId === match.away.id ? "away" : undefined);
  const sharedSides = (group: LeagueTableExcerpt["groups"][number]) => group.rows.filter((row) => sideOf(row.teamId)).length;
  return (
    <>
      <SectionHeading label={table.groups.length > 1 ? "STANDINGS" : "LEAGUE TABLE"} />
      {/* The group holding both sides leads, then one side's, then the rest; the feed's order breaks ties. */}
      {table.groups.slice().sort((a, b) => sharedSides(b) - sharedSides(a)).map((group) => (
        <table key={group.title} className={styles.table}>
          <caption>{group.title}</caption>
          <thead>
            <tr><th scope="col">#</th><th scope="col">Team</th>{group.columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr>
          </thead>
          <tbody>
            {group.rows.flatMap((row, index) => {
              const previous = index ? group.rows[index - 1].position : 0;
              const side = sideOf(row.teamId);
              const cells = (
                <tr key={row.teamId} data-side={side} style={side ? ({ "--row-color": colors[side] } as CSSProperties) : undefined}>
                  <td className="ds-tabular">{row.position}</td>
                  <th scope="row">{row.name}</th>
                  {row.values.map((value, at) => <td key={group.columns[at]} className="ds-tabular">{at === row.values.length - 1 ? <b>{value}</b> : value}</td>)}
                </tr>
              );
              return row.position - previous > 1 ? [<tr key={`gap-${row.teamId}`} className={styles.tableGap} aria-hidden="true"><td colSpan={group.columns.length + 2}>···</td></tr>, cells] : [cells];
            })}
          </tbody>
        </table>
      ))}
      <p className={styles.cardNote}>As of {utcDate(table.asOf, { day: "numeric", month: "short", year: "numeric" })} · ESPN</p>
    </>
  );
}

/* ---- Team stats (the second section) -------------------------------------- */

/** Every published figure in its group, each row a split bar between the two sides. */
export function TeamStatGroups({ match, scoreboard }: { match: SportMatch; scoreboard: MatchDetailScoreboard }) {
  const colors = reportColors(match);
  const groups = scoreboard.statGroups?.length ? scoreboard.statGroups : [{ title: "Team stats", stats: fallbackTopStats(scoreboard.stats).concat(scoreboard.stats.slice(4).map((row) => ({ ...row, label: row.label.charAt(0) + row.label.slice(1).toLowerCase() }))) }];
  return (
    <>
      <div className={styles.statsLegend}>
        <b style={{ color: colors.home }}>{match.home.name}</b>
        <b style={{ color: colors.away }}>{match.away.name}</b>
      </div>
      {groups.map((group) => (
        <div key={group.title} className={styles.statGroup}>
          <h4>{group.title}</h4>
          <ul>
            {group.stats.map((row) => {
              const total = row.homeValue + row.awayValue;
              const lead: Side | undefined = row.homeValue > row.awayValue ? "home" : row.awayValue > row.homeValue ? "away" : undefined;
              return (
                <li key={row.label} aria-label={`${row.label}: ${match.home.name} ${row.home}, ${match.away.name} ${row.away}`}>
                  <span className={styles.statLine} aria-hidden="true">
                    <StatValue value={row.home} color={lead === "home" ? colors.home : undefined} />
                    <span>{row.label}</span>
                    <StatValue value={row.away} color={lead === "away" ? colors.away : undefined} />
                  </span>
                  <span className={styles.statSplit} aria-hidden="true">
                    <i style={{ width: `${total ? (row.homeValue / total) * 100 : 0}%`, background: colors.home }} />
                    <i style={{ width: `${total ? (row.awayValue / total) * 100 : 0}%`, background: colors.away }} />
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </>
  );
}
