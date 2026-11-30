"use client";

import { Fragment, useState, type CSSProperties } from "react";
import { Glyph, Monogram } from "@statoz/design-system/web";

import { placementLockMs } from "../constants";
import { bingoCareerFor } from "../data/careers";
import { clubAccent } from "../data/club-colours";
import { cellAt } from "../data/puzzles";
import type { BingoAxis, BingoCell, BingoPuzzle } from "../types";
import styles from "./football-bingo.module.css";

export type BingoPlacement = { cellId: string; rowId?: string; columnId?: string };

export function BingoGrid({ puzzle, solved, revealAnswers = false, blocked = false, wrongCellId, placement, onPlace, onOpenRoute }: {
  puzzle: BingoPuzzle;
  solved: ReadonlySet<string>;
  revealAnswers?: boolean;
  blocked?: boolean;
  wrongCellId?: string;
  placement?: BingoPlacement;
  onPlace?: (cell: BingoCell) => void;
  onOpenRoute: (cell: BingoCell) => void;
}) {
  const [hovered, setHovered] = useState<BingoCell | null>(null);
  const [focused, setFocused] = useState<BingoCell | null>(null);
  const intersection = hovered ?? focused;

  return (
    <div className={styles.board} role="group" aria-label={revealAnswers ? "Bingo answers" : "Bingo grid"}
      style={{ "--bingo-lock-duration": placementLockMs + "ms" } as CSSProperties}>
      <span className={styles.corner} aria-hidden="true"><Glyph name="sports_soccer" size={19} /></span>
      {puzzle.columns.map(column => (
        <AxisBadge key={column.id} axis={column} highlighted={column.id === intersection?.columnId} pulse={column.id === placement?.columnId} />
      ))}
      {puzzle.rows.map((row, rowIndex) => (
      <Fragment key={row.id}>
        <AxisBadge axis={row} highlighted={row.id === intersection?.rowId} pulse={row.id === placement?.rowId} />
        {puzzle.columns.map((column, columnIndex) => {
          const cell = cellAt(puzzle, rowIndex, columnIndex);
          const placed = solved.has(cell.id);
          const revealed = placed || revealAnswers;
          const career = revealed ? bingoCareerFor(cell.playerId) : null;
          const clubs = row.label + " and " + column.label;
          const wrong = wrongCellId === cell.id;
          const state = placed ? "placed" : revealAnswers ? "answer" : wrong ? "missed" : "empty";
          const label = career
            ? career.name + ", " + (placed ? "placed" : "answer") + " for " + clubs + ". View career route."
            : "Place at " + clubs;
          return (
            <button
              key={cell.id}
              type="button"
              aria-label={label}
              disabled={!revealed && blocked}
              title={career?.name}
              className={styles.plate + " " + styles.cell}
              data-cell-id={cell.id}
              data-cell-state={state}
              data-intersection={intersection?.id === cell.id || undefined}
              data-lock-in={cell.id === placement?.cellId || undefined}
              data-line={cell.rowId === placement?.rowId || cell.columnId === placement?.columnId || undefined}
              onPointerEnter={event => { if (event.pointerType === "mouse" || event.pointerType === "pen") setHovered(cell); }}
              onPointerLeave={() => setHovered(null)}
              onFocus={() => setFocused(cell)}
              onBlur={() => setFocused(null)}
              onClick={event => {
                if (revealed) {
                  event.currentTarget.focus({ preventScroll: true });
                  onOpenRoute(cell);
                } else if (!blocked) {
                  onPlace?.(cell);
                }
              }}
            >
              {state === "empty"
                ? <span className={styles.emptyMark} aria-hidden="true">+</span>
                : <Glyph name={placed ? "check" : revealAnswers ? "visibility" : "close"} size={19} aria-hidden="true" />}
              {career && <strong>{career.shortName}</strong>}
            </button>
          );
        })}
      </Fragment>
      ))}
    </div>
  );
}

function AxisBadge({ axis, highlighted, pulse }: { axis: BingoAxis; highlighted: boolean; pulse: boolean }) {
  const badgeAccent = "color-mix(in srgb, " + clubAccent(axis.id) + " 40%, var(--ds-color-text-default))";
  return (
    <span className={styles.axis} title={axis.label} data-highlighted={highlighted || undefined} data-pulse={pulse || undefined}>
      <Monogram name={axis.label} initials={axis.shortLabel} accent={badgeAccent} size={39} />
    </span>
  );
}
