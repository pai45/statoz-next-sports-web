"use client";

import { useState, type CSSProperties } from "react";

import { ChevronLeftIcon, ChevronRightIcon } from "@statoz/design-system/web";

import { monthsOnRecord, streakMonth, streakWeek, type StreakDay } from "../week";
import styles from "./streak-days.module.css";

const initials = ["M", "T", "W", "T", "F", "S", "S"];
const long = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" });
const monthOnly = new Intl.DateTimeFormat("en-GB", { month: "long" });
const monthAndYear = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" });
const said: Record<StreakDay["status"], string> = { complete: "played", pending: "still to play", missed: "missed", upcoming: "to come", empty: "no activity" };

/** A day as a coin. Days played one after the other are joined, so a streak is a chain you can see. */
function Day({ day, face, stamped = false, column }: { day: StreakDay; face: string | number; stamped?: boolean; column?: number }) {
  return (
    <li className={styles.day} data-status={day.status} data-today={day.isToday || undefined} data-joined={day.joined || undefined} data-stamped={stamped || undefined} style={column ? ({ gridColumnStart: column } as CSSProperties) : undefined}>
      <span className="sr-only">{`${long.format(day.date)}${day.isToday ? ", today" : ""}: ${said[day.status]}`}</span>
      <span className={styles.coin} aria-hidden><b>{face}</b></span>
    </li>
  );
}

export function Week({ activeDays, reference, stamp }: { activeDays: readonly string[]; reference: Date; /** The day that has just been earned. */ stamp?: string }) {
  return (
    <ol className={styles.days} aria-label="This week">
      {streakWeek(activeDays, reference).map((day, index) => <Day key={day.key} day={day} face={initials[index]} stamped={stamp === day.key} />)}
    </ol>
  );
}

/** The same coins, a month at a time, as far back as there is anything to see. */
export function Month({ activeDays, reference }: { activeDays: readonly string[]; reference: Date }) {
  const [back, setBack] = useState(0);
  const { first, lead, days } = streakMonth(activeDays, reference, back);
  const name = (first.getFullYear() === reference.getFullYear() ? monthOnly : monthAndYear).format(first);
  const oldest = monthsOnRecord(activeDays, reference);
  return (
    <div className={styles.month}>
      <div className={styles.turn}>
        <button type="button" aria-label="Earlier month" disabled={back >= oldest} onClick={() => setBack(back + 1)}><ChevronLeftIcon size={24} aria-hidden /></button>
        <h2 aria-live="polite">{name}</h2>
        <button type="button" aria-label="Later month" disabled={back === 0} onClick={() => setBack(back - 1)}><ChevronRightIcon size={24} aria-hidden /></button>
      </div>
      <p className={styles.letters} aria-hidden>{initials.map((letter, index) => <span key={index}>{letter}</span>)}</p>
      <ol className={styles.days} aria-label={name}>
        {days.map((day, index) => <Day key={day.key} day={day} face={day.date.getDate()} column={index === 0 ? lead + 1 : undefined} />)}
      </ol>
    </div>
  );
}
