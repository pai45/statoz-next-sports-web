"use client";

import type { ReactNode } from "react";

// Direct paths, not the games barrel, which would import the profile barrel
// back through the game screens it loads.
import { dayKeyFor, parseDayKey, todayKey } from "@/features/games/daily/day";

import s from "./history.module.css";

const dayName = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" });

/** "Today", "Yesterday", "Mon, 28 Dec". The year is only said of a day that is long gone. */
export function sayDay(dayKey: string, today: string): string {
  if (dayKey === today) return "Today";
  const day = parseDayKey(dayKey), now = parseDayKey(today);
  if (!day || !now) return dayKey;
  if (dayKey === dayKeyFor(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))) return "Yesterday";
  return now.getTime() - day.getTime() < 180 * 86_400_000 ? dayName.format(day) : `${dayName.format(day)} ${day.getFullYear()}`;
}

export const DayHead = ({ children, end }: { children: ReactNode; end?: ReactNode }) => <h2 className={s.day}>{children}{end ? <small>{end}</small> : null}</h2>;

/** Tickets a day at a time, the latest day first. */
export function Days<Item>({ items, dayOf, children }: { items: Item[]; /** The day of each, as an ISO time or a day key. */ dayOf: (item: Item) => string; children: (item: Item) => ReactNode }) {
  const today = todayKey();
  const keyed = items.map((item) => { const day = dayOf(item); return { item, key: day.length > 10 ? dayKeyFor(new Date(day)) : day }; });
  return [...new Set(keyed.map(({ key }) => key))].sort((a, b) => b.localeCompare(a)).map((key) => (
    <section key={key}>
      <DayHead>{sayDay(key, today)}</DayHead>
      <ul className={s.tickets}>{keyed.filter((one) => one.key === key).map(({ item }) => children(item))}</ul>
    </section>
  ));
}
