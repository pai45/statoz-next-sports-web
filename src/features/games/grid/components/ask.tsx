"use client";

import type { Ref } from "react";

import { Pair } from "../../shared/stage/club-board";
import { fly } from "../../shared/stage/effects";
import { clubKits } from "../../shared/data/club-kits";
import { careerName, type GridClub, type GridPuzzle } from "../engine/grid";
import styles from "./football-grid.module.css";

/** How long the shirt is in the air. */
const flightMs = 400;

/** A shirt sewn from two: one club's half, the other club's half. */
export function Shirt({ row, col, blank = false }: { row: GridClub; col: GridClub; blank?: boolean }) {
  const [left, leftSleeve] = clubKits[row.id] ?? ["#8a97b5", "#ffffff"];
  const [right, rightSleeve] = clubKits[col.id] ?? ["#5b6785", "#ffffff"];
  return (
    <svg className={styles.shirt} viewBox="0 0 48 44" aria-hidden>
      <path d="M16 3 8 6 2 17l8 4.5 3-4.5Z" fill={leftSleeve} />
      <path d="m32 3 8 3 6 11-8 4.5-3-4.5Z" fill={rightSleeve} />
      <path d="M24 8.5c-3.5 0-6.5-2-8-5.5l-4 2 1 12v23.5h11Z" fill={left} />
      <path d="M24 8.5c3.5 0 6.5-2 8-5.5l4 2-1 12v23.5H24Z" fill={right} />
      <path d="M16 3 8 6 2 17l8 4.5 3-4.5v23.5h22V17l3 4.5 8-4.5L40 6l-8-3c-3 7.3-13 7.3-16 0Z" fill="none" stroke="#0a1020" strokeWidth="1.8" strokeLinejoin="round" />
      {blank ? (
        <>
          <circle cx="24" cy="25" r="9" fill="#0a1020" />
          <text x="24" y="30" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="900">?</text>
        </>
      ) : null}
    </svg>
  );
}

/** What is being asked: two clubs in lights, and the shirt nobody is in yet on top of them. */
export function Ask({ row, col, shirt, thrown }: { row: GridClub; col: GridClub; shirt: Ref<HTMLSpanElement>; thrown: boolean }) {
  return (
    <section className={styles.ask} aria-live="polite">
      <span key={`${row.id}-${col.id}`} ref={shirt} className={styles.top} data-gone={thrown || undefined}>
        <Shirt row={row} col={col} blank />
      </span>
      <h2 key={`${row.id}+${col.id}`}>
        <Pair row={row} col={col} />
      </h2>
    </section>
  );
}

/** Sends the shirt to its square, once a phone's keyboard is out of the way and the board is back. */
export function throwShirt(shirt: HTMLElement | null, cell: number, landing: () => void): void {
  const wait = window.matchMedia("(pointer: coarse)").matches ? 340 : 50;
  window.setTimeout(() => {
    fly(shirt, shirt?.closest("[data-phase]")?.querySelectorAll("[data-square]")[cell], flightMs);
    landing();
  }, wait);
}

/** Everyone who fits a square, the one that was named first. */
export function Fits({ puzzle, cell, named, taken }: { puzzle: GridPuzzle; cell: number; named?: string; taken?: string }) {
  const most = 8;
  const others = puzzle.answers[cell].filter((id) => id !== named);
  return (
    <div className={styles.fits} role="status">
      <Pair row={puzzle.rows[Math.floor(cell / 3)]} col={puzzle.cols[cell % 3]} />
      <p>
        {named ? <b>{careerName(named)}</b> : null}
        {others.slice(0, named ? most - 1 : most).map((id) => (
          <span key={id}>{careerName(id)}</span>
        ))}
        {others.length > most ? <span>{others.length - most} more</span> : null}
      </p>
      {taken ? <small>{taken}</small> : null}
    </div>
  );
}
