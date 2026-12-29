"use client";

import { useEffect, useRef, useState } from "react";
import { Glyph } from "@statoz/design-system/web";
import { spendCoins, useEconomy } from "@/features/economy";

import { usePrefersReducedMotion } from "../../shared/state/use-reduced-motion";
import { gridSize, lifelineCost, placementLockMs } from "../constants";
import { bingoCareerFor } from "../data/careers";
import { applySelection, completedLinesAt, currentCell, grantLifeline, needsLifeline, puzzleFor, solvedSet } from "../engine/archive";
import { dayKeyFor, formatBingoDate, formatTimer, parseDayKey } from "../engine/day-keys";
import { getBingoProgress, saveBingoElapsed, saveProgress } from "../state/bingo-archive-store";
import type { BingoCell, BingoProgress } from "../types";
import { BingoFrame } from "./bingo-chrome";
import { BingoGrid, type BingoPlacement } from "./bingo-grid";
import { CareerSheet } from "./career-sheet";
import { LifelineDock } from "./lifeline-dock";
import styles from "./football-bingo.module.css";

type DayProps = {
  dayKey: string;
  progress: BingoProgress;
  onBack: () => void;
  backLabel: string;
};

export function BingoPlay({ dayKey, progress, now, onBack, backLabel, onComplete }: DayProps & {
  now: Date;
  onComplete: () => void;
}) {
  const { coins } = useEconomy();
  const reducedMotion = usePrefersReducedMotion();
  const [routeCell, setRouteCell] = useState<BingoCell | null>(null);
  const [wrongCellId, setWrongCellId] = useState<string>();
  const [placement, setPlacement] = useState<(BingoPlacement & { reviewAfter: number })>();
  const [feedback, setFeedback] = useState("");
  const [purchaseError, setPurchaseError] = useState(false);
  const promptHeading = useRef<HTMLHeadingElement>(null);
  const [clock] = useState(() => {
    const start = parseDayKey(dayKey) ?? new Date();
    const midnight = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1).getTime();
    return { openedAt: Date.now(), elapsed: progress.elapsedSeconds, midnight };
  });

  const puzzle = puzzleFor(progress);
  const solved = solvedSet(progress);
  const blocked = needsLifeline(progress);
  const activeCell = currentCell(puzzle, progress, false);
  const career = activeCell ? bingoCareerFor(activeCell.playerId) : null;
  const elapsedFromClock = elapsedAt(clock, now.getTime());
  const elapsed = Math.max(progress.elapsedSeconds, elapsedFromClock);

  useEffect(() => {
    const flush = () => saveBingoElapsed(dayKey, elapsedAt(clock, Date.now()));
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [clock, dayKey]);

  function place(cell: BingoCell) {
    if (dayKeyFor(new Date()) !== dayKey) return;
    const saved = getBingoProgress(dayKey);
    if (!saved || saved.puzzleId !== puzzle.id || saved.solvedCellIds.includes(cell.id)) return;
    const board = puzzleFor(saved);
    const target = currentCell(board, saved, false);
    if (target?.id !== activeCell?.id || target?.playerId !== activeCell?.playerId) return;
    const result = applySelection(saved, board, cell.id, false);
    if (!result) return;

    const next = { ...result.progress, elapsedSeconds: Math.max(saved.elapsedSeconds, elapsedAt(clock, Date.now())) };
    saveProgress(dayKey, next);
    if (result.outcome === "needed") {
      setPlacement(undefined);
      setWrongCellId(undefined);
      setFeedback((career?.name ?? "This player") + " fits here, but is needed in another square. No lifeline lost.");
      return;
    }
    if (result.outcome === "missed") {
      setPlacement(undefined);
      setWrongCellId(cell.id);
      setFeedback(next.lifelines === 0
        ? "Wrong intersection. No lifelines left."
        : "Wrong intersection. " + next.lifelines + (next.lifelines === 1 ? " lifeline left." : " lifelines left."));
      return;
    }

    if (next.completed) {
      onComplete();
      return;
    }

    const { row: rowComplete, column: columnComplete } = completedLinesAt(puzzle, next, cell);
    setWrongCellId(undefined);
    setPlacement({
      cellId: cell.id,
      rowId: rowComplete ? cell.rowId : undefined,
      columnId: columnComplete ? cell.columnId : undefined,
      reviewAfter: Date.now() + (reducedMotion ? 0 : placementLockMs),
    });
    const line = rowComplete && columnComplete ? " Row and column complete." : rowComplete ? " Row complete." : columnComplete ? " Column complete." : "";
    setFeedback((career ? career.name + " placed." : "Player placed.") + line);
  }

  function buyLifeline() {
    if (dayKeyFor(new Date()) !== dayKey) return;
    const saved = getBingoProgress(dayKey);
    if (!saved || !needsLifeline(saved)) return;
    const purchase = spendCoins({
      id: "football-bingo-lifeline-" + dayKey,
      coins: lifelineCost,
      title: "BINGO LIFELINE",
      subtitle: "+1 LIFE",
    });
    if (!purchase.ok) {
      setPurchaseError(true);
      return;
    }
    saveProgress(dayKey, {
      ...grantLifeline(saved),
      elapsedSeconds: Math.max(saved.elapsedSeconds, elapsedAt(clock, Date.now())),
    });
    setWrongCellId(undefined);
    setPurchaseError(false);
    setFeedback("One lifeline added.");
    promptHeading.current?.focus({ preventScroll: true });
  }

  function openRoute(cell: BingoCell) {
    if (placement?.cellId === cell.id && Date.now() < placement.reviewAfter) return;
    setRouteCell(cell);
  }

  return (
    <BingoFrame title="Football Bingo" subtitle={formatBingoDate(dayKey)} onBack={onBack} backLabel={backLabel}>
      <div className={styles.play}>
        <div className={styles.playAside}>
          <dl className={styles.hud} aria-label="Grid progress">
            <div><dt>Placed</dt><dd>{solved.size}/{puzzle.cells.length}</dd></div>
            <div data-out={blocked || undefined}><dt>Lifelines</dt><dd><Glyph name="favorite" size={15} aria-hidden="true" />{progress.lifelines}</dd></div>
            <div><dt>Time</dt><dd>{formatTimer(elapsed)}</dd></div>
          </dl>
          <div className={styles.plate + " " + styles.prompt}>
            <p className={styles.promptLabel}>Place this player</p>
            <h2 ref={promptHeading} tabIndex={-1}>{career?.name ?? "Player unavailable"}</h2>
            <p className={styles.copy}>Tap where two clubs they played for meet.</p>
          </div>
        </div>
        <div className={styles.playBoard}>
          <BingoGrid puzzle={puzzle} solved={solved} blocked={blocked} wrongCellId={wrongCellId}
            placement={placement} onPlace={place} onOpenRoute={openRoute} />
          <p className={styles.feedback} data-missed={wrongCellId ? true : undefined} role="status" aria-atomic="true">{feedback}</p>
          {blocked && <LifelineDock coins={coins} purchaseError={purchaseError} onBuy={buyLifeline} />}
        </div>
      </div>
      <CareerSheet cell={routeCell} onClose={() => setRouteCell(null)} />
    </BingoFrame>
  );
}

function elapsedAt(clock: { openedAt: number; elapsed: number; midnight: number }, timestamp: number): number {
  return clock.elapsed + Math.max(0, Math.floor((Math.min(timestamp, clock.midnight) - clock.openedAt) / 1000));
}

export function BingoReview({ dayKey, progress, onBack, backLabel }: DayProps) {
  const [routeCell, setRouteCell] = useState<BingoCell | null>(null);
  const puzzle = puzzleFor(progress);
  const solved = solvedSet(progress);

  return (
    <BingoFrame title="Grid review" subtitle={formatBingoDate(dayKey)} onBack={onBack} backLabel={backLabel}>
      <div className={styles.review}>
        <div className={styles.reviewMeta}>
          <strong>{solved.size}/{gridSize ** 2} placed</strong>
          <p className={styles.copy}>Choose a player to see their club history.</p>
        </div>
        <BingoGrid puzzle={puzzle} solved={solved} revealAnswers onOpenRoute={setRouteCell} />
      </div>
      <CareerSheet cell={routeCell} onClose={() => setRouteCell(null)} />
    </BingoFrame>
  );
}
