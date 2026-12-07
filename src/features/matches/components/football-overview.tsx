"use client";

import { useState, type CSSProperties } from "react";

import { FootballIcon, SwapHorizIcon } from "@statoz/design-system/web";
import type { MatchDetailScoreboard, MatchDetailTimelineEvent, SportMatch } from "@/domain/matches";

import { FootballMomentumChart, reportColors } from "./football-momentum-chart";
import stats from "./match-stats.module.css";
import styles from "./report-overview.module.css";
import { SectionHeading } from "./match-stats-shell";
import { FormCard, HeadToHeadCard, MatchInfoStrip, OverviewCard as Card, TableCard, TopStats, fallbackTopStats, type Colors } from "./report-overview";

/**
 * The football overview, ordered the way a match centre tells a match: where
 * and when, how the pressure ran beside the four figures that matter, the
 * events, and then the context (form, meetings, table).
 * Every card leaves the page when its data is missing.
 */

type Side = "home" | "away";

/** "45'+5'" reads as "45+5′". */
export const eventMinute = (minute: string) => minute.replace(/'\+/, "+").replace(/'$/, "′");

export function FootballOverview({ match, scoreboard, onAllStats }: { match: SportMatch; scoreboard: MatchDetailScoreboard; onAllStats?: () => void }) {
  const colors = reportColors(match);
  const top = scoreboard.topStats?.length ? scoreboard.topStats : fallbackTopStats(scoreboard.stats);
  const { momentum, form, headToHead, table } = scoreboard;

  return (
    <div className={stats.stack}>
      <MatchInfoStrip match={match} scoreboard={scoreboard} />
      {momentum ? <Card full={!top.length}><FootballMomentumChart match={match} momentum={momentum} compact /></Card> : null}
      {top.length ? <Card full={!momentum}><TopStats match={match} rows={top} colors={colors} onAllStats={onAllStats} /></Card> : null}
      <Card full><FootballEvents match={match} events={scoreboard.timeline} colors={colors} /></Card>
      {form ? <Card full={!headToHead}><FormCard match={match} form={form} colors={colors} /></Card> : null}
      {headToHead ? <Card full={!form}><HeadToHeadCard match={match} record={headToHead} colors={colors} /></Card> : null}
      {table ? <Card full><TableCard match={match} table={table} colors={colors} /></Card> : null}
    </div>
  );
}

/* ---- Events --------------------------------------------------------------- */

type EventItem =
  | { kind: "divider"; key: string; label: string }
  | { kind: "event"; key: string; event: MatchDetailTimelineEvent; score?: { home: number; away: number } };

/** Goals carry the running score; half and full time become dividers with the score at that point. */
export function footballEventItems(events: MatchDetailTimelineEvent[]): EventItem[] {
  const score = { home: 0, away: 0 };
  const items: EventItem[] = [];
  events.forEach((event, index) => {
    const key = `${index}-${event.minute}-${event.player}`;
    if (event.marker) {
      if (/half/i.test(event.label ?? event.player)) items.push({ kind: "divider", key, label: `HT ${score.home}-${score.away}` });
      else if (/full/i.test(event.label ?? event.player)) items.push({ kind: "divider", key, label: `FT ${score.home}-${score.away}` });
      return;
    }
    if (event.type === "goal" && event.side) {
      score[event.side] += 1;
      items.push({ kind: "event", key, event, score: { ...score } });
      return;
    }
    items.push({ kind: "event", key, event });
  });
  return items;
}

function FootballEvents({ match, events, colors }: { match: SportMatch; events: MatchDetailTimelineEvent[]; colors: Colors }) {
  const items = footballEventItems(events);
  const count = items.filter((item) => item.kind === "event").length;
  return (
    <>
      <SectionHeading label="EVENTS" />
      {count ? (
        <ol className={styles.events}>
          {items.map((item) => item.kind === "divider" ? (
            <li key={item.key} className={styles.eventDivider}><span>{item.label}</span></li>
          ) : (
            <EventRow key={item.key} match={match} event={item.event} score={item.score} colors={colors} />
          ))}
        </ol>
      ) : (
        <p className={styles.cardNote}>No goals, cards or substitutions {match.status === "live" ? "yet" : "were recorded"}.</p>
      )}
    </>
  );
}

function EventRow({ match, event, score, colors }: { match: SportMatch; event: MatchDetailTimelineEvent; score?: { home: number; away: number }; colors: Colors }) {
  const [open, setOpen] = useState(false);
  const side: Side = event.side ?? "home";
  const color = colors[side];
  const detail = event.detail ?? (event.type === "goal" && event.secondary ? `assist ${event.secondary}` : undefined);
  const body = (
    <span className={styles.eventBody} data-side={side}>
      <EventIcon event={event} />
      <span className={styles.eventCopy}>
        {event.type === "substitution" ? (
          <>
            <strong data-in>{event.player}</strong>
            {event.secondary ? <small data-out>{event.secondary}</small> : null}
          </>
        ) : (
          <>
            <strong>
              {event.player}
              {score ? (
                <span className={styles.eventScore}>
                  {" ("}<em style={side === "home" ? { color } : undefined}>{score.home}</em>{" - "}<em style={side === "away" ? { color } : undefined}>{score.away}</em>{")"}
                </span>
              ) : null}
            </strong>
            {detail ? <small>{detail}</small> : null}
          </>
        )}
      </span>
    </span>
  );
  const cells = (
    <>
      <span className={styles.eventHalf}>{side === "home" ? body : null}</span>
      <span className={styles.eventMinute} data-goal={event.type === "goal" || undefined} style={{ "--event-color": color } as CSSProperties}>{eventMinute(event.minute)}</span>
      <span className={styles.eventHalf}>{side === "away" ? body : null}</span>
    </>
  );
  const team = side === "home" ? match.home.name : match.away.name;
  return (
    <li className={styles.event} data-side={side}>
      {event.description ? (
        <button type="button" className={styles.eventMain} aria-expanded={open} aria-label={`${eventMinute(event.minute)} ${eventName(event)}, ${team}: ${event.player}${event.secondary ? ` for ${event.secondary}` : ""}`} onClick={() => setOpen((current) => !current)}>{cells}</button>
      ) : <div className={styles.eventMain}>{cells}</div>}
      {open && event.description ? <p className={styles.eventReport}>{event.description}</p> : null}
    </li>
  );
}

const eventName = (event: MatchDetailTimelineEvent) =>
  event.type === "goal" ? "goal" : event.type === "substitution" ? "substitution" : event.type === "red" ? (/second yellow/i.test(event.detail ?? "") ? "second yellow card" : "red card") : "yellow card";

function EventIcon({ event }: { event: MatchDetailTimelineEvent }) {
  if (event.type === "goal") return <span className={styles.eventIcon} data-kind="goal"><FootballIcon size={14} aria-hidden="true" /></span>;
  if (event.type === "substitution") return <span className={styles.eventIcon} data-kind="sub"><SwapHorizIcon size={15} aria-hidden="true" /></span>;
  const second = event.type === "red" && /second yellow/i.test(event.detail ?? "");
  return <span className={styles.eventIcon} data-kind={second ? "second" : event.type} aria-hidden="true"><i /></span>;
}
