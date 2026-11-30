"use client";

import { AdaptiveDrawer, Glyph } from "@statoz/design-system/web";

import { bingoCareerFor } from "../data/careers";
import type { BingoCell } from "../types";
import styles from "./football-bingo.module.css";

export function CareerSheet({ cell, onClose }: { cell: BingoCell | null; onClose: () => void }) {
  const career = cell ? bingoCareerFor(cell.playerId) : null;

  return (
    <AdaptiveDrawer open={career !== null} onClose={onClose} title={career?.name ?? "Career route"} className={styles.careerDrawer}>
      {career && cell && (
        <div className={styles.career}>
          <h3>Club history</h3>
          <ol className={styles.careerList}>
            {career.clubHistory.map((spell, index) => {
              const match = spell.clubId === cell.rowId || spell.clubId === cell.columnId;
              return (
                <li key={spell.clubId + "-" + index} data-match={match || undefined}>
                  <span>{spell.label}</span>
                  {match && <span><Glyph name="check" size={15} aria-hidden="true" /> Grid match</span>}
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </AdaptiveDrawer>
  );
}
