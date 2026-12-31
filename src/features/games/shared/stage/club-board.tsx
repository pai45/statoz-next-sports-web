"use client";

import { Fragment, useState, type CSSProperties, type ReactNode } from "react";

import { publicAsset } from "@/shared/config";

import { clubCrests } from "../data/club-crests.generated";
import { Burst } from "./stage";
import styles from "./club-board.module.css";

/**
 * Three clubs across, three down, and a square where each pair meets. Football
 * Bingo places players on it and Football Grid names them, so what a square
 * shows is the game's; the clubs, the light on a pair and a finished line are
 * the board's.
 */

export type BoardClub = { id: string; label: string };

export type BoardCell = {
  /** Read out after the two clubs. */
  label: string;
  state: "empty" | "filled" | "ruled" | "answer" | "mine" | "theirs";
  face?: ReactNode;
  disabled?: boolean;
  /** Being asked about, or looked back at. */
  chosen?: boolean;
  /** Just filled: it lands. */
  fresh?: boolean;
  /** Just wrong: it shakes. A new number shakes it again. */
  shake?: number;
  /** Part of a finished row, column or diagonal. */
  line?: boolean;
};

export function ClubBoard({ rows, cols, cells, label, onPress }: { rows: readonly BoardClub[]; cols: readonly BoardClub[]; cells: readonly BoardCell[]; label: string; onPress: (cell: number, square: HTMLButtonElement) => void }) {
  const [aim, setAim] = useState<number | null>(null);
  const chosen = cells.findIndex((cell) => cell.chosen);
  const lit = aim ?? (chosen < 0 ? null : chosen);
  return (
    <div className={styles.hold} data-board data-left>
      <div className={styles.board} role="group" aria-label={label} data-lit={lit !== null || undefined}>
        <i aria-hidden />
        {cols.map((club, col) => (
          <Club key={club.id} club={club} lit={lit !== null && lit % 3 === col} line={[0, 1, 2].every((row) => cells[row * 3 + col].line)} />
        ))}
        {rows.map((club, row) => (
          <Fragment key={club.id}>
            <Club club={club} lit={lit !== null && Math.floor(lit / 3) === row} line={[0, 1, 2].every((col) => cells[row * 3 + col].line)} />
            {cols.map((other, col) => {
              const at = row * 3 + col;
              const cell = cells[at];
              return (
                <button
                  key={other.id}
                  type="button"
                  className={styles.cell}
                  data-square
                  data-state={cell.state}
                  data-chosen={cell.chosen || undefined}
                  data-fresh={cell.fresh || undefined}
                  data-line={cell.line || undefined}
                  data-path={(lit !== null && lit !== at && (lit % 3 === col || Math.floor(lit / 3) === row)) || undefined}
                  style={{ "--step": row + col } as CSSProperties}
                  aria-label={`${club.label} and ${other.label}, ${cell.label}`}
                  aria-pressed={cell.chosen ?? false}
                  disabled={cell.disabled}
                  onPointerEnter={(event) => event.pointerType !== "touch" && setAim(at)}
                  onPointerLeave={() => setAim(null)}
                  onFocus={(event) => event.currentTarget.matches(":focus-visible") && setAim(at)}
                  onBlur={() => setAim(null)}
                  onClick={(event) => onPress(at, event.currentTarget)}
                >
                  <span key={`${cell.state}-${cell.shake ?? 0}`} className={styles.face} data-shake={cell.shake ? true : undefined}>
                    {cell.face}
                  </span>
                  {cell.fresh ? <Burst /> : null}
                </button>
              );
            })}
          </Fragment>
        ))}
      </div>
    </div>
  );
}

function Club({ club, lit, line }: { club: BoardClub; lit: boolean; line: boolean }) {
  return (
    <span className={styles.club} data-lit={lit || undefined} data-line={line || undefined}>
      <Crest club={club} />
      <span>{clubName(club)}</span>
    </span>
  );
}

/** A club's crest with a thin white edge, so the dark ones still show at night. */
export function Crest({ club }: { club: BoardClub }) {
  // eslint-disable-next-line @next/next/no-img-element -- static export, small local crests
  return <img className={styles.crest} src={publicAsset(clubCrests[club.id])} alt="" width={64} height={64} decoding="async" draggable={false} />;
}

/** The pair a square stands for, said in crests. */
export function Pair({ row, col }: { row: BoardClub; col: BoardClub }) {
  return (
    <span className={styles.pair}>
      <Crest club={row} />
      <span>{clubName(row)}</span>
      <i aria-hidden>+</i>
      <span className="sr-only"> and </span>
      <span>{clubName(col)}</span>
      <Crest club={col} />
    </span>
  );
}

/** A name as large as its longest word lets it be in a square. */
export function SquareName({ children }: { children: string }) {
  const longest = Math.max(...children.split(/[\s-]/).map((word) => word.length));
  return (
    <span className={styles.name} style={{ "--longest": longest } as CSSProperties}>
      {children}
    </span>
  );
}

/** What fits a square on a phone. */
const shortNames: Record<string, string> = {
  atletico: "Atlético", bayern: "Bayern", boca: "Boca", bremen: "Bremen", crystalpalace: "C. Palace", leicester: "Leicester", leverkusen: "Leverkusen", mancity: "Man City",
  manutd: "Man United", newcastle: "Newcastle", realsociedad: "R. Sociedad", schalke: "Schalke", westbrom: "West Brom", westham: "West Ham", wolfsburg: "Wolfsburg",
};
export const clubName = (club: BoardClub) => shortNames[club.id] ?? club.label;
