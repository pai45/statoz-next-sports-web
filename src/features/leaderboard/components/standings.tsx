"use client";

import { memo, type CSSProperties } from "react";

import { formatInt } from "@/shared/utils";

import { amountIn } from "../scoring";
import type { BoardMeta, LeaderboardEntry } from "../types";
import { EntryFace, entryName, type OwnLook } from "./entry-face";
import styles from "./board.module.css";

/** Places won or lost. Nothing is shown for somebody who stayed where they were. */
function Move({ movement, isNew, comparison }: { movement: number; isNew: boolean; comparison: string }) {
  if (isNew) return <span className={styles.move} data-way="new">New<span className="sr-only"> since {comparison}</span></span>;
  if (movement === 0) return <span className={styles.move} />;
  return (
    <span className={styles.move} data-way={movement > 0 ? "up" : "down"}>
      <svg width="11" height="9" viewBox="0 0 11 9" aria-hidden><path d={movement > 0 ? "M5.500 0 11 9H0z" : "M5.500 9 0 0h11z"} fill="currentColor" /></svg>
      <span className="sr-only">{movement > 0 ? "Up " : "Down "}</span>{Math.abs(movement)}<span className="sr-only"> since {comparison}</span>
    </span>
  );
}

/** Everyone else, rung by rung. The player's own rung is gold. */
export const Standings = memo(function Standings({ entries, meta, own, onOpen }: {
  entries: readonly LeaderboardEntry[];
  meta: BoardMeta;
  own: OwnLook;
  onOpen?: (entry: LeaderboardEntry) => void;
}) {
  return (
    <ol className={styles.ladder} aria-label="Standings">
      {entries.map((entry, index) => {
        const cells = (
          <>
            <b><span className="sr-only">Place </span>{entry.rank}</b>
            <EntryFace entry={entry} own={own} size={42} />
            <strong>{entryName(entry)}</strong>
            <Move movement={entry.movement} isNew={entry.isNew} comparison={meta.comparison} />
            <em aria-hidden>{formatInt(entry.score)}</em>
            <span className="sr-only">{amountIn(meta.unit, entry.score)}</span>
          </>
        );
        return (
          <li key={entry.name} value={entry.rank} data-place={entry.rank} data-self={entry.isUser || undefined} data-entry={entry.name} style={{ "--i": Math.min(index, 9) } as CSSProperties}>
            {onOpen ? <button type="button" onClick={() => onOpen(entry)}>{cells}</button> : <div>{cells}</div>}
          </li>
        );
      })}
    </ol>
  );
});
