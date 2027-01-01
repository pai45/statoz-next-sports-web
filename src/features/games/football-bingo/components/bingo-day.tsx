"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { Glyph, StarIcon } from "@statoz/design-system/web";
import { useAuthSession, useRequireAuth } from "@/features/auth";
import { spendCoins, useEconomy } from "@/features/economy";
import { useFullScreenMoment, usePrefersReducedMotion } from "@/shared/hooks";

import { After } from "../../shared/stage/after";
import { ClubBoard, SquareName, clubName, type BoardCell } from "../../shared/stage/club-board";
import { buzz, fly } from "../../shared/stage/effects";
import { Confetti, Cta, Oz, Plate, Quiet, Say, Score, Trail, Ways, type Tone, type TrailCoin } from "../../shared/stage/stage";
import type { GameId } from "../../types";
import { gridSize, lifelineCost, startingLifelines } from "../constants";
import { bingoCareerFor } from "../data/careers";
import { cellAt } from "../data/puzzles";
import { applySelection, completedLinesAt, currentCell, grantLifeline, needsLifeline, puzzleFor, solvedSet } from "../engine/archive";
import { dayKeyFor, formatBingoDate, formatTimer, parseDayKey } from "../engine/day-keys";
import { getBingoProgress, saveBingoElapsed, saveProgress } from "../state/bingo-archive-store";
import type { BingoCell, BingoProgress } from "../types";
import styles from "./football-bingo.module.css";

const total = gridSize ** 2;
/** The ball's flight from the draw to its square. */
const flightMs = 400;
/** The full board stays up this long before the result. */
const lingerMs = 2100;

type Word = { text: string; note?: string; tone?: Tone };

/** One day's grid: being played, just finished, or looked back at. */
export function BingoDay({ game, dayKey, progress, now, playing, today, fresh, bestTime, onSettled, onPast }: {
  game: GameId;
  dayKey: string;
  progress: BingoProgress;
  now: Date;
  playing: boolean;
  today: boolean;
  /** Finished on this visit, so the result celebrates. */
  fresh: boolean;
  bestTime: number | null;
  onSettled: () => void;
  onPast: () => void;
}) {
  const { coins } = useEconomy();
  const requireAuth = useRequireAuth();
  const guest = useAuthSession().status === "guest";
  const reduced = usePrefersReducedMotion();
  const ball = useRef<HTMLSpanElement>(null);
  const [word, setWord] = useState<Word | null>(null);
  const [landed, setLanded] = useState<string | null>(null);
  /** Squares already tried for the player being placed, and how many misses so far, which shakes the last one. */
  const [ruled, setRuled] = useState<{ ids: readonly string[]; count: number }>({ ids: [], count: 0 });
  /** A placed player being looked at. */
  const [recall, setRecall] = useState<string | null>(null);
  const elapsed = useElapsed(dayKey, progress, now, playing && !progress.completed);

  const puzzle = puzzleFor(progress);
  const solved = solvedSet(progress);
  const finishing = playing && progress.completed;
  const active = currentCell(puzzle, progress, !playing);
  const career = active ? bingoCareerFor(active.playerId) : null;
  const blocked = playing && needsLifeline(progress);
  const squares = [0, 1, 2].flatMap((row) => [0, 1, 2].map((col) => cellAt(puzzle, row, col)));
  const lineOf = (cell: BingoCell) => {
    if (!solved.has(cell.id)) return false;
    const lines = completedLinesAt(puzzle, progress, cell);
    return lines.row || lines.column;
  };

  const settled = useRef(onSettled);
  useEffect(() => {
    settled.current = onSettled;
  });
  useEffect(() => {
    if (!finishing) return;
    const id = window.setTimeout(() => settled.current(), reduced ? 1200 : lingerMs);
    return () => window.clearTimeout(id);
  }, [finishing, reduced]);

  function place(cell: BingoCell, square: HTMLElement) {
    if (dayKeyFor(new Date()) !== dayKey) return;
    const saved = getBingoProgress(dayKey);
    if (!saved || saved.puzzleId !== puzzle.id || saved.solvedCellIds.includes(cell.id)) return;
    const result = applySelection(saved, puzzleFor(saved), cell.id, false);
    if (!result) return;
    const next = { ...result.progress, elapsedSeconds: Math.max(saved.elapsedSeconds, elapsed.read()) };
    saveProgress(dayKey, next);
    setRecall(null);

    if (result.outcome === "needed") {
      setWord({ text: "Fits, but someone else needs it", note: "No life lost" });
      return;
    }
    if (result.outcome === "missed") {
      buzz("miss");
      setRuled({ ids: [...ruled.ids, cell.id], count: ruled.count + 1 });
      setWord({ text: next.lifelines === 0 ? "Out of lives" : "Not those two clubs", tone: "miss" });
      return;
    }
    fly(ball.current, square, flightMs);
    buzz("hit");
    setLanded(cell.id);
    setRuled({ ids: [], count: ruled.count });
    const lines = completedLinesAt(puzzle, next, cell);
    const made = linesDone(next);
    setWord(next.completed ? { text: "Full house!", tone: "hit" } : lines.row || lines.column ? { text: made === 1 ? "Line!" : `${made} lines!`, tone: "hit" } : null);
  }

  function buyLife() {
    if (!requireAuth({ intent: "get one more life" })) return;
    if (dayKeyFor(new Date()) !== dayKey) return;
    const saved = getBingoProgress(dayKey);
    if (!saved || !needsLifeline(saved)) return;
    const paid = spendCoins({ id: `football-bingo-lifeline-${dayKey}`, coins: lifelineCost, title: "BINGO LIFELINE", subtitle: "+1 LIFE" });
    if (!paid.ok) {
      setWord({ text: "That didn’t go through. Try again.", tone: "miss" });
      return;
    }
    saveProgress(dayKey, { ...grantLifeline(saved), elapsedSeconds: Math.max(saved.elapsedSeconds, elapsed.read()) });
    setWord({ text: "One more life", tone: "hit" });
  }

  const cells = squares.map((cell): BoardCell => {
    const placed = solved.has(cell.id);
    const player = placed || !playing ? bingoCareerFor(cell.playerId) : null;
    if (player) {
      return {
        label: `${player.name}${placed ? "" : ", not placed"}. See their clubs.`,
        state: placed ? "filled" : "answer",
        face: (
          <>
            {placed ? <Ball small /> : null}
            <SquareName>{player.shortName}</SquareName>
          </>
        ),
        chosen: recall === cell.id,
        fresh: playing && landed === cell.id,
        line: lineOf(cell),
      };
    }
    const tried = ruled.ids.includes(cell.id);
    return {
      label: tried ? "not here" : "empty",
      state: tried ? "ruled" : "empty",
      face: tried ? <Glyph name="close" size={24} aria-hidden /> : <i className={styles.hole} />,
      disabled: tried || blocked,
      shake: tried && ruled.ids.at(-1) === cell.id ? ruled.count : undefined,
    };
  });

  const press = (at: number, square: HTMLElement) => {
    const cell = squares[at];
    if (solved.has(cell.id) || !playing) setRecall(recall === cell.id ? null : cell.id);
    else place(cell, square);
  };
  const looked = squares.find((cell) => cell.id === recall);
  const names = new Map([...puzzle.rows, ...puzzle.columns].map((club) => [club.id, clubName(club)]));
  const board = <ClubBoard rows={puzzle.rows} cols={puzzle.columns} cells={cells} label="Bingo grid" onPress={press} />;
  const coins9 = Array.from({ length: total }, (_, at): TrailCoin => {
    const id = progress.solvedCellIds[at];
    if (id === undefined) return { state: playing && at === solved.size ? "now" : "open", label: `Player ${at + 1}` };
    const name = bingoCareerFor(squares.find((cell) => cell.id === id)?.playerId ?? "")?.name ?? "";
    return { state: "hit", label: `Player ${at + 1}, ${name}`, onPress: playing ? undefined : () => setRecall(id) };
  });

  if (playing) {
    return (
      <>
        <p className={styles.standing}>
          <Lives left={progress.lifelines} />
          <time>{formatTimer(elapsed.seconds)}</time>
        </p>
        <section className={styles.call} aria-live="polite">
          <span key={solved.size} ref={ball} className={styles.drawn} data-gone={finishing || undefined}>
            <Ball />
          </span>
          <h2 key={career?.playerId}>{finishing ? "Full house!" : (career?.name ?? "")}</h2>
        </section>
        {board}
        {looked ? (
          <Route cell={looked} names={names} />
        ) : (
          <Say id={`${solved.size}-${ruled.count}-${word?.text}`} tone={word?.tone} note={word?.note}>
            {finishing ? "" : (word?.text ?? (solved.size === 0 ? "Tap where their two clubs meet" : ""))}
          </Say>
        )}
        {blocked ? (
          <Cta
            title="One more life"
            disabled={!guest && coins < lifelineCost}
            note={
              <span className={styles.price}>
                <Oz amount={lifelineCost} />{guest ? null : <> of your <Oz amount={coins} /></>}
              </span>
            }
            onPress={buyLife}
          />
        ) : null}
        <Trail label={`Players, ${solved.size} of ${total} placed`} coins={[...coins9, { state: "open", label: "Your result", face: <StarIcon size={16} aria-hidden /> }]} reach={Math.min(solved.size, total - 1)} wait={finishing ? lingerMs : null} />
        {finishing ? <Hold /> : null}
      </>
    );
  }

  const newBest = progress.completed && bestTime !== null && progress.elapsedSeconds < bestTime;
  const time = formatTimer(progress.elapsedSeconds);
  return (
    <>
      {looked ? (
        <Plate compact>
          <Route cell={looked} names={names} large />
        </Plate>
      ) : (
        <Plate compact gold={newBest || (progress.completed && progress.lifelines === startingLifelines)}>
          {progress.completed ? <Score value={progress.elapsedSeconds} format={formatTimer} label={`All nine placed in ${time}`} /> : <Score value={solved.size} of={total} label={`${solved.size} of ${total} placed`} />}
          <p className={styles.standing}>
            {today ? null : <span>{formatBingoDate(dayKey)}</span>}
            {progress.completed ? <Lives left={progress.lifelines} /> : null}
            {newBest ? <b>New best</b> : progress.completed && bestTime !== null ? <span>Best {formatTimer(bestTime)}</span> : null}
          </p>
        </Plate>
      )}
      {board}
      {today ? (
        <After sport="football" game={game} again="Next grid in" share={`StatOz Football Bingo ⚽ ${formatBingoDate(dayKey)} ${total}/${total}\n⏱ ${time} · ❤️ ${progress.lifelines} left`}>
          <Quiet onPress={onPast}>Past grids</Quiet>
        </After>
      ) : (
        <Ways>
          <Quiet onPress={onPast}>Past grids</Quiet>
        </Ways>
      )}
      {progress.completed ? <Trail label="The nine players, in the order you placed them" coins={[...coins9, { state: "goal", label: "Your result", onPress: () => setRecall(null) }]} reach={total} shown={recall ? progress.solvedCellIds.indexOf(recall) : total} /> : null}
      {fresh ? <Confetti /> : null}
    </>
  );
}

/** Rows and columns finished so far. */
function linesDone(progress: BingoProgress): number {
  const puzzle = puzzleFor(progress);
  const solved = solvedSet(progress);
  const whole = (key: "rowId" | "columnId", id: string) => puzzle.cells.every((cell) => cell[key] !== id || solved.has(cell.id));
  return puzzle.rows.filter((row) => whole("rowId", row.id)).length + puzzle.columns.filter((column) => whole("columnId", column.id)).length;
}

/** Seconds on the grid: counted while it is open, saved when it is left, and stopped at midnight. */
function useElapsed(dayKey: string, progress: BingoProgress, now: Date, running: boolean): { seconds: number; read: () => number } {
  const [clock] = useState(() => {
    const start = parseDayKey(dayKey) ?? new Date();
    return { openedAt: Date.now(), elapsed: progress.elapsedSeconds, midnight: new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1).getTime() };
  });
  const at = (timestamp: number) => clock.elapsed + Math.max(0, Math.floor((Math.min(timestamp, clock.midnight) - clock.openedAt) / 1000));
  useEffect(() => {
    if (!running) return;
    const flush = () => saveBingoElapsed(dayKey, clock.elapsed + Math.max(0, Math.floor((Math.min(Date.now(), clock.midnight) - clock.openedAt) / 1000)));
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [clock, dayKey, running]);
  return { seconds: running ? Math.max(progress.elapsedSeconds, at(now.getTime())) : progress.elapsedSeconds, read: () => at(Date.now()) };
}

function Hold() {
  useFullScreenMoment();
  return null;
}

function Lives({ left }: { left: number }) {
  return (
    <span className={styles.lives} role="img" aria-label={`${left} ${left === 1 ? "life" : "lives"} left`}>
      {Array.from({ length: startingLifelines }, (_, index) => (
        <i key={index} data-spent={index >= left || undefined}>
          <Glyph name="favorite" size={17} aria-hidden />
        </i>
      ))}
    </span>
  );
}

/** Every club of a career in order, the square's two picked out. */
function Route({ cell, names, large = false }: { cell: BingoCell; names: ReadonlyMap<string, string>; large?: boolean }): ReactNode {
  const career = bingoCareerFor(cell.playerId);
  if (!career) return null;
  return (
    <div className={styles.route} data-large={large || undefined} role="status">
      <p>{career.name}</p>
      <ol>
        {career.clubHistory.map((spell, index) => (
          <li key={`${spell.clubId}-${index}`} data-match={spell.clubId === cell.rowId || spell.clubId === cell.columnId || undefined}>
            {names.get(spell.clubId) ?? spell.label}
          </li>
        ))}
      </ol>
    </div>
  );
}

function Ball({ small = false }: { small?: boolean }) {
  return (
    <svg className={styles.ball} data-small={small || undefined} viewBox="0 0 48 48" aria-hidden>
      <circle cx="24" cy="24" r="22.5" fill="#f4f7fc" />
      <path d="M24 46.5A22.5 22.5 0 0 1 4 34c8 6 24 8 38-3-3 9-10 15.5-18 15.5Z" fill="#b9c6dc" />
      <g fill="#131d35">
        <path d="m24 15 8.6 6.2-3.3 10H18.7l-3.3-10Z" />
        <path d="M24 1.5c3 0 5.8.6 8.3 1.6L24 8.2l-8.3-5.1C18.2 2.1 21 1.5 24 1.5ZM3 16.2c1-2.7 2.5-5.2 4.5-7.2l2 9.3-7.3 5.6c0-2.7.2-5.3.8-7.7ZM45 16.2c.6 2.4.8 5 .8 7.7l-7.3-5.6 2-9.3c2 2 3.5 4.5 4.5 7.2ZM9.5 41l1.7-8.6 9.3 1 2.5 8.9-3.6 3.7C15.5 45 12 43.3 9.5 41ZM38.5 41c-2.5 2.3-6 4-9.9 5L25 42.3l2.5-8.9 9.3-1Z" />
      </g>
      <path d="M24 8.2V15M15.4 21.2l-5.9-2.9M32.6 21.2l5.9-2.9M18.7 31.2l1.8 2.2M29.3 31.2l-1.8 2.2" stroke="#131d35" strokeWidth="1.6" />
    </svg>
  );
}
