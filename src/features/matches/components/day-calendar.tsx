"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type RefObject } from "react";

import { ChevronLeftIcon, ChevronRightIcon } from "@statoz/design-system/web";

import { calendarMonth, dayTile, type SportDay } from "../sport-days";
import s from "./match-days.module.css";

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const wide = "(min-width: 768px)";

/** A month at a time, with a coin for every day that has a match. Hangs under the chosen day; on a phone it comes up from the bottom. */
export function DayCalendar({ days, today, current, anchor, onChoose, onClose }: {
  days: SportDay[]; today: string; current: string; anchor: RefObject<HTMLElement | null>; onChoose: (day: string) => void; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Months without a match are not among them, so the arrows here never lead to an empty one either.
  const months = [...new Set(days.map(({ key }) => key.slice(0, 7)))];
  const [month, setMonth] = useState(current.slice(0, 7));
  const at = months.indexOf(month), { title, blanks, keys } = calendarMonth(month);

  useLayoutEffect(() => {
    const node = dialog.current, tile = anchor.current?.getBoundingClientRect();
    if (!node || node.open) return;
    node.showModal();
    if (tile) {
      node.style.setProperty("--x", `${tile.left + tile.width / 2}px`);
      node.style.setProperty("--y", `${Math.max(12, Math.min(tile.bottom + 10, window.innerHeight - node.offsetHeight - 12))}px`);
    }
    node.querySelector<HTMLElement>("[aria-current]")?.focus({ preventScroll: true });
  }, [anchor]);
  // It hangs from a day on the page, so it goes when the page moves on.
  useEffect(() => {
    const leave = () => { if (window.matchMedia(wide).matches) dialog.current?.close(); };
    window.addEventListener("scroll", leave, { passive: true });
    window.addEventListener("resize", leave);
    return () => { window.removeEventListener("scroll", leave); window.removeEventListener("resize", leave); };
  }, []);

  function choose(key: string) {
    onChoose(key);
    dialog.current?.close();
  }
  function step(event: KeyboardEvent<HTMLOListElement>) {
    const way = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!way) return;
    event.preventDefault();
    const open = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("button")];
    open[open.indexOf(document.activeElement as HTMLButtonElement) + way]?.focus();
  }
  const arrow = (to: string | undefined, way: "Previous" | "Next") => (
    <button type="button" className={s.arrow} data-only={months.length === 1 || undefined} aria-disabled={!to || undefined} onClick={() => to && setMonth(to)}
      aria-label={to ? `${way} month with matches: ${calendarMonth(to).title}` : `${way} month: no more matches`}>
      {way === "Next" ? <ChevronRightIcon size={26} /> : <ChevronLeftIcon size={26} />}
    </button>
  );

  return (
    <dialog ref={dialog} className={s.calendar} aria-label="Choose a day" onClose={onClose} onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className={s.sheet}>
        <header>{arrow(months[at - 1], "Previous")}<h2 aria-live="polite">{title}</h2>{arrow(months[at + 1], "Next")}</header>
        <p aria-hidden="true">{weekdays.map((name) => <span key={name}>{name}</span>)}</p>
        <ol onKeyDown={step}>
          {keys.map((key, index) => {
            const day = days.find((entry) => entry.key === key), { date, full } = dayTile(key, today);
            return (
              <li key={key} style={index === 0 ? { gridColumnStart: blanks + 1 } as CSSProperties : undefined}>
                {day ? (
                  <button type="button" className={s.coin} data-today={key === today || undefined} data-live={day.live || undefined} aria-current={key === current ? "date" : undefined}
                    aria-label={`${full}: ${day.matches.length} ${day.matches.length === 1 ? "match" : "matches"}${day.live ? ", live now" : ""}`} onClick={() => choose(key)}><b>{date}</b></button>
                ) : <span aria-label={`${full}: no matches`} data-today={key === today || undefined}>{date}</span>}
              </li>
            );
          })}
        </ol>
        {current !== today && days.some(({ key }) => key === today) && <button type="button" className={s.back} onClick={() => choose(today)}>Today</button>}
      </div>
    </dialog>
  );
}
