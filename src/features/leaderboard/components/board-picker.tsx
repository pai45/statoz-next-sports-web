"use client";

import { Fragment, useRef, useState, type CSSProperties } from "react";

import { ChevronLeftIcon, ChevronRightIcon } from "@statoz/design-system/web";

import { boardTypeNames, isOpen, neighbours, type Board } from "../boards";
import { leaderboardTypeOrder } from "../scoring";
import type { LeaderboardSelection } from "../selection";
import { closeSheet, Sheet } from "./sheet";
import sheet from "./sheet.module.css";
import styles from "./board.module.css";

/**
 * Which board this is, in lights. The arrows, and a swipe, go to the one beside
 * it; the name opens all of the sport's boards. The same hand as the day in Matches.
 */
export function BoardPicker({ selection, onOpen }: { selection: LeaderboardSelection; onOpen: (board: Board) => void }) {
  const [choosing, setChoosing] = useState(false);
  const [from, setFrom] = useState(0);
  const name = useRef<HTMLButtonElement>(null);
  const touch = useRef<number | null>(null);
  const { boards, current, previous, next } = neighbours(selection);

  function go(way: 1 | -1) {
    setFrom(way);
    onOpen(way === 1 ? next : previous);
  }

  return (
    <div className={styles.picker} style={{ "--from": from, "--letters": current.name.length } as CSSProperties}
      onTouchStart={(event) => { touch.current = event.touches[0].clientX; }}
      onTouchEnd={(event) => {
        const moved = event.changedTouches[0].clientX - (touch.current ?? event.changedTouches[0].clientX);
        // The chooser is in here too, and a finger on its list is not a swipe.
        if (!choosing && Math.abs(moved) > 40) go(moved < 0 ? 1 : -1);
      }}>
      <button type="button" className={styles.arrow} onClick={() => go(-1)} aria-label={`Previous board: ${previous.name}, ${boardTypeNames[previous.type]}`}><ChevronLeftIcon size={30} /></button>
      <h2>
        <button ref={name} type="button" className={styles.name} onClick={() => setChoosing(true)} aria-haspopup="dialog" aria-expanded={choosing}
          aria-label={`${current.name}, ${boardTypeNames[current.type]}. Choose a board`}>
          <span key={`${current.type}:${current.id}`} className={from ? styles.moved : undefined}>
            <strong>{current.name}</strong>
            <small>{boardTypeNames[current.type]}<svg width="11" height="7" viewBox="0 0 11 7" aria-hidden><path d="M0 0h11L5.500 7z" fill="currentColor" /></svg></small>
          </span>
        </button>
      </h2>
      <button type="button" className={styles.arrow} onClick={() => go(1)} aria-label={`Next board: ${next.name}, ${boardTypeNames[next.type]}`}><ChevronRightIcon size={30} /></button>

      {choosing ? (
        <Sheet label="Choose a board" anchor={name} onClose={() => setChoosing(false)}>
          {leaderboardTypeOrder.map((type) => {
            const these = boards.filter((board) => board.type === type);
            return these.length ? (
              <Fragment key={type}>
                <h3 className={sheet.group}>{boardTypeNames[type]}</h3>
                <ul className={sheet.boards}>
                  {these.map((board) => (
                    <li key={board.id}><button type="button" aria-current={isOpen(board, selection) ? "true" : undefined} onClick={(event) => { setFrom(0); onOpen(board); closeSheet(event); }}>{board.name}</button></li>
                  ))}
                </ul>
              </Fragment>
            ) : null;
          })}
        </Sheet>
      ) : null}
    </div>
  );
}

/** Two or three ways to look at the same board. */
export function Switch<T extends string>({ label, options, value, onChange }: { label: string; options: readonly (readonly [T, string])[]; value: T; onChange: (value: T) => void }) {
  return (
    <div className={styles.switch} role="group" aria-label={label}>
      {options.map(([id, name]) => <button key={id} type="button" aria-pressed={id === value} onClick={() => onChange(id)}>{name}</button>)}
    </div>
  );
}
