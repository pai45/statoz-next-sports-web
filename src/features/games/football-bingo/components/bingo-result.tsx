"use client";

import { Glyph } from "@statoz/design-system/web";
import { Button } from "@/design-system/components/actions/button/button";

import { gridSize } from "../constants";
import { bingoStatus, formatBingoDate, formatCountdown, formatTimer } from "../engine/day-keys";
import type { BingoProgress } from "../types";
import { BingoFrame } from "./bingo-chrome";
import styles from "./football-bingo.module.css";

export function BingoResult({ dayKey, progress, now, celebrate, onBack, backLabel, onReview, onDone }: {
  dayKey: string;
  progress: BingoProgress;
  now: Date;
  celebrate: boolean;
  onBack: () => void;
  backLabel: string;
  onReview: () => void;
  onDone: () => void;
}) {
  const total = gridSize ** 2;
  const score = progress.solvedCellIds.length;
  const { remainingMs } = bingoStatus(progress, now);

  return (
    <BingoFrame title="Grid complete" subtitle={formatBingoDate(dayKey)} onBack={onBack} backLabel={backLabel}>
      <div className={styles.result} data-celebrate={celebrate || undefined}>
        <section className={styles.plate + " " + styles.resultPlate} aria-label="Grid result">
          <div className={styles.miniGrid} aria-hidden="true">
            {Array.from({ length: total }, (_, index) => (
              <span key={index} style={{ animationDelay: index * 22 + "ms" }}><Glyph name="check" size={17} /></span>
            ))}
          </div>
          <p className={styles.resultScore}>{score}<span>/{total}</span></p>
          <p className={styles.resultCaption}>Players placed</p>
          <dl className={styles.resultTime}><dt>Elapsed time</dt><dd>{formatTimer(progress.elapsedSeconds)}</dd></dl>
        </section>
        {remainingMs > 0 && <p className={styles.countdown}>Next grid in {formatCountdown(remainingMs)}</p>}
        <div className={styles.resultActions}>
          <Button accent="var(--bingo-orange)" size="lg" fullWidth onClick={onReview}>Review grid</Button>
          <button type="button" className={styles.secondary} onClick={onDone}>Back to Bingo</button>
        </div>
      </div>
    </BingoFrame>
  );
}
