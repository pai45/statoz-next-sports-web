"use client";

import { Glyph } from "@statoz/design-system/web";

import { gridSize } from "../constants";
import { hasStartedGrid } from "../engine/archive";
import { campaignDayKeys, formatBingoDate } from "../engine/day-keys";
import type { BingoArchive, BingoProgress } from "../types";
import { BingoFrame } from "./bingo-chrome";
import styles from "./football-bingo.module.css";

export function BingoLogs({ archive, todayKey, now, onOpenDay, onBack }: {
  archive: BingoArchive;
  todayKey: string;
  now: Date;
  onOpenDay: (dayKey: string) => void;
  onBack: () => void;
}) {
  const upcoming = campaignDayKeys(archive.firstUnlockDayKey, now).filter(dayKey => dayKey > todayKey);
  const past = Object.keys(archive.progressByDay).filter(dayKey => dayKey < todayKey).sort().reverse();
  const today = archive.progressByDay[todayKey];

  return (
    <BingoFrame title="Bingo archive" onBack={onBack} backLabel="Back to Football Bingo">
      <div className={styles.archive}>
        {today && (
          <section aria-label="Today's grid">
            <ArchiveTile dayKey={todayKey} progress={today} today onOpen={() => onOpenDay(todayKey)} />
          </section>
        )}
        {past.length > 0 && (
          <section aria-labelledby="bingo-past">
            <h2 id="bingo-past">Past grids</h2>
            <ul className={styles.archiveList}>
              {past.map(dayKey => (
                <li key={dayKey}>
                  <ArchiveTile dayKey={dayKey} progress={archive.progressByDay[dayKey]} onOpen={() => onOpenDay(dayKey)} />
                </li>
              ))}
            </ul>
          </section>
        )}
        {upcoming.length > 0 && (
          <details className={styles.upcoming}>
            <summary>Upcoming <span>{upcoming.length}</span></summary>
            <ol className={styles.archiveList}>
              {upcoming.map(dayKey => (
                <li key={dayKey} className={styles.lockedDay}>
                  <Glyph name="lock" size={16} aria-hidden="true" />
                  {formatBingoDate(dayKey)} <span>Locked</span>
                </li>
              ))}
            </ol>
          </details>
        )}
      </div>
    </BingoFrame>
  );
}

function ArchiveTile({ dayKey, progress, today = false, onOpen }: {
  dayKey: string;
  progress: BingoProgress;
  today?: boolean;
  onOpen: () => void;
}) {
  const action = !today ? "View answers" : progress.completed ? "View result" : hasStartedGrid(progress) ? "Resume grid" : "Play grid";
  const score = progress.solvedCellIds.length;
  return (
    <button type="button" className={styles.archiveTile} data-today={today || undefined}
      data-completed={progress.completed || undefined} onClick={onOpen}
      aria-label={[today && "Today", formatBingoDate(dayKey), progress.completed ? "Complete" : "Incomplete", action].filter(Boolean).join(", ")}>
      <span>
        <strong>{today ? "Today" : formatBingoDate(dayKey)}</strong>
        <small>{today ? formatBingoDate(dayKey) : progress.completed ? "Complete" : "Incomplete"}</small>
      </span>
      <span className={styles.archiveAction}>
        <small className={styles.archiveScore}>{score}/{gridSize ** 2} placed</small>
        <span>{action}</span>
      </span>
    </button>
  );
}
