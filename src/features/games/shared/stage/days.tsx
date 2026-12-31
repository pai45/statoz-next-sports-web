"use client";

import type { CSSProperties, ReactNode } from "react";

import { parseDayKey } from "../../daily/day";
import styles from "./days.module.css";

export type DayCoin = {
  dayKey: string;
  /** `won` is gold, `lost` red, `part` begun but not finished; `none` was never played. */
  state: "won" | "lost" | "part" | "none" | "today";
  /** Read out after the date. */
  label: string;
  onPress?: () => void;
};

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const long = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" });
const month = new Intl.DateTimeFormat("en-GB", { month: "long" });

/** Past days on a calendar: a coin a day, under its weekday, oldest first. A coin that can be opened stands up; the rest lie flat. */
export function Days({ days, children }: { days: readonly DayCoin[]; children?: ReactNode }) {
  const dated = days.map((day) => ({ ...day, date: parseDayKey(day.dayKey) })).filter((day): day is typeof day & { date: Date } => day.date !== null);
  const groups: { name: string; days: typeof dated }[] = [];
  for (const day of dated) {
    const name = month.format(day.date);
    if (groups.at(-1)?.name !== name) groups.push({ name, days: [] });
    groups.at(-1)?.days.push(day);
  }
  return (
    <div className={styles.calendar}>
      {children}
      <p className={styles.week} aria-hidden>
        {weekdays.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </p>
      {groups.map((group) => (
        <section key={group.name} aria-label={group.name}>
          <h2>{group.name}</h2>
          <ol>
            {group.days.map((day, index) => (
              <li key={day.dayKey} style={index === 0 ? ({ gridColumnStart: ((day.date.getDay() + 6) % 7) + 1 } as CSSProperties) : undefined}>
                <button type="button" className={styles.day} data-state={day.state} disabled={!day.onPress} aria-label={`${long.format(day.date)}, ${day.label}`} onClick={day.onPress}>
                  <span>{day.date.getDate()}</span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
