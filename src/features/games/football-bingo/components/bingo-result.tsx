"use client";

import { Glyph } from "@statoz/design-system/web";
import { Button } from "@/design-system/components/actions/button/button";

import { ShareButton } from "../../daily/components/daily-kit";
import { gridSize, startingLifelines } from "../constants";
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
  const { remainingMs } = bingoStatus(progress, now);
  // A finished grid always has all nine placed, so the score that varies is the
  // time it took and how many lifelines were left; those lead.
  const time = formatTimer(progress.elapsedSeconds);
  const shareText = `StatOz Football Bingo ⚽ ${formatBingoDate(dayKey)} ${total}/${total}\n⏱ ${time} · ❤️ ${progress.lifelines} left`;

  return (
    <BingoFrame title="Grid complete" subtitle={formatBingoDate(dayKey)} onBack={onBack} backLabel={backLabel}>
      <div className={styles.result} data-celebrate={celebrate || undefined}>
        <section className={styles.plate + " " + styles.resultPlate} aria-label="Grid result">
          <div className={styles.miniGrid} aria-hidden="true">
            {Array.from({ length: total }, (_, index) => (
              <span key={index} style={{ animationDelay: index * 22 + "ms" }}><Glyph name="check" size={17} /></span>
            ))}
          </div>
          <p className={styles.resultScore}>{time}</p>
          <p className={styles.resultCaption}>Time to fill the grid</p>
          <dl className={styles.resultTime}><dt>Lifelines left</dt><dd>{progress.lifelines}/{startingLifelines}</dd></dl>
        </section>
        {remainingMs > 0 && <p className={styles.countdown}>Next grid in {formatCountdown(remainingMs)}</p>}
        <div className={styles.resultActions}>
          <Button accent="var(--bingo-orange)" size="lg" fullWidth onClick={onReview}>Review grid</Button>
          <ShareButton text={shareText} accent="var(--bingo-orange)" />
          <button type="button" className={styles.secondary} onClick={onDone}>Back to Bingo</button>
        </div>
      </div>
    </BingoFrame>
  );
}
