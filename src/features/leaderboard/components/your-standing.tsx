"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { amountIn, climbFrom } from "../scoring";
import type { BoardMeta, LeaderboardEntry } from "../types";
import { EntryFace, entryName, type OwnLook } from "./entry-face";
import styles from "./board.module.css";

/** Whether the player's own place on the board is in view. `board` says which board is open. */
function useOwnPlaceInView(board: string): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const row = document.querySelector("[data-leaderboard-workspace] [data-self]");
    // The dock stands over the last of the screen, and on a phone so does the bar.
    // A busy browser hands over several reports at once. The last one is how things are now.
    const watch = new IntersectionObserver((reports) => setSeen(reports[reports.length - 1].isIntersecting), { rootMargin: "-110px 0px -150px" });
    if (row) watch.observe(row);
    return () => { watch.disconnect(); setSeen(false); };
  }, [board]);
  return seen;
}

/**
 * Where you stand, what it takes to pass whoever is above you, and the way to
 * earn it. It stays at the foot of the screen until your own rung comes by.
 */
export function YourStanding({ entry, entries, meta, own, board, play, onShow }: {
  entry: LeaderboardEntry;
  entries: readonly LeaderboardEntry[];
  meta: BoardMeta;
  own: OwnLook;
  board: string;
  /** Where the board's points are earned. Nobody can play for a side on the team board. */
  play?: { label: string; href: string };
  onShow: () => void;
}) {
  const away = useOwnPlaceInView(board);
  const climb = climbFrom(entries, entry.rank);
  const aim = climb ? climb.leading ? `${amountIn(meta.unit, climb.gap)} ahead of ${climb.other.name}` : `${amountIn(meta.unit, climb.gap)} to pass ${climb.other.name}` : null;
  return (
    <div className={styles.dock} data-away={away || undefined} inert={away}>
      <button type="button" className={styles.yours} onClick={onShow}
        aria-label={`${entry.team ? `Your team, ${entry.name}, is` : "You are"} number ${entry.rank} with ${amountIn(meta.unit, entry.score)}. ${aim ? `${aim}. ` : ""}Show on the board`}>
        <b>{entry.rank}</b>
        <EntryFace entry={entry} own={own} size={42} />
        <span><strong>{entryName(entry)}</strong>{aim ? <small>{aim}</small> : null}</span>
      </button>
      {play ? <Link className={styles.key} href={play.href}>{play.label}</Link> : null}
    </div>
  );
}
