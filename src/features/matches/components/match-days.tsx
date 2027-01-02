"use client";

import { useRef, useState, type CSSProperties } from "react";

import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from "@statoz/design-system/web";

import { dayTile, shiftDay, type SportDay } from "../sport-days";
import { DayCalendar } from "./day-calendar";
import s from "./match-days.module.css";

/** A week on desktop. A phone leaves out the two at the ends. */
const around = [-3, -2, -1, 0, 1, 2, 3];
const countOf = ({ matches, live }: SportDay) => `${matches.length} ${matches.length === 1 ? "match" : "matches"}${live ? ", live now" : ""}`;

/**
 * The day you are on stands in the middle and opens the calendar; its week runs
 * past on either side. The arrows go to the next day with a match, however far
 * off, so nobody lands on an empty page.
 */
export function MatchDays({ days, today, current, waiting, onChoose }: { days: SportDay[]; today: string; current: string; /** Days with a result of yours to open. */ waiting?: readonly string[]; onChoose: (day: string) => void }) {
  const [calendar, setCalendar] = useState(false);
  const [from, setFrom] = useState(0);
  const chosen = useRef<HTMLButtonElement>(null);
  const touch = useRef<number | null>(null);
  const at = days.findIndex(({ key }) => key === current);

  function go(day: SportDay | undefined) {
    if (!day || day.key === current) return;
    setFrom(day.key > current ? 1 : -1);
    onChoose(day.key);
  }
  const arrow = (day: SportDay | undefined, way: "Previous" | "Next") => (
    <button type="button" className={s.arrow} aria-disabled={!day || undefined} onClick={() => go(day)}
      aria-label={day ? `${way} day with matches: ${dayTile(day.key, today).full}` : `${way} day: no more matches`}>
      {way === "Next" ? <ChevronRightIcon size={28} /> : <ChevronLeftIcon size={28} />}
    </button>
  );

  return (
    <div className={s.strip} role="group" aria-label="Day" style={{ "--from": from } as CSSProperties}
      onTouchStart={(event) => { touch.current = event.touches[0].clientX; }}
      onTouchEnd={(event) => {
        const moved = event.changedTouches[0].clientX - (touch.current ?? event.changedTouches[0].clientX);
        if (Math.abs(moved) > 40) go(days[at + (moved < 0 ? 1 : -1)]);
      }}>
      {arrow(days[at - 1], "Previous")}
      {around.map((offset) => {
        const key = shiftDay(current, offset), day = days.find((entry) => entry.key === key), here = offset === 0;
        const { over, weekday, date, full } = dayTile(key, today);
        return (
          <button key={offset} ref={here ? chosen : undefined} type="button" className={s.day} data-far={Math.abs(offset) > 1 ? Math.abs(offset) : undefined} data-live={day?.live || undefined} data-waiting={(!here && waiting?.includes(key)) || undefined}
            aria-label={here ? `${full}: ${countOf(days[at])}. Open the calendar` : `${full}: ${day ? countOf(day) : "no matches"}${waiting?.includes(key) ? ", results to reveal" : ""}`}
            aria-current={here ? "date" : undefined} aria-haspopup={here ? "dialog" : undefined} aria-expanded={here ? calendar : undefined}
            aria-disabled={!day || undefined} tabIndex={day ? undefined : -1} onClick={() => here ? setCalendar(true) : go(day)}>
            <span key={key} className={from ? s.moved : undefined}>{here ? over : key === today ? "Today" : weekday}<b>{date}</b></span>
            {here && <CalendarIcon size={20} />}
          </button>
        );
      })}
      {arrow(days[at + 1], "Next")}
      {calendar && <DayCalendar days={days} today={today} current={current} anchor={chosen} onChoose={(key) => go(days.find((day) => day.key === key))} onClose={() => setCalendar(false)} />}
    </div>
  );
}
