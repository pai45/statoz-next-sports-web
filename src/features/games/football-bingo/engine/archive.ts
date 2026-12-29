import { contentVersion, startingLifelines } from "../constants";
import { bingoCareerFor, bingoCareers, playedFor } from "../data/careers";
import { bingoPuzzleFor, bingoPuzzleForDayIndex } from "../data/puzzles";
import type { BingoArchive, BingoCell, BingoProgress, BingoPuzzle } from "../types";

import { DartRandom, dartShuffle, stableSeed } from "./dart-random";
import { dayIndexFor, dayKeyFor, parseDayKey, unlockedDayKeys } from "./day-keys";

/**
 * The archive's rules — the pure half of `FootballBingoCubit`.
 *
 * The cubit interleaves state, storage and these transitions; here they are
 * separated so the store only has to decide when to persist. Every guard,
 * clamp and repair is the app's, including the ones that exist to survive a
 * save written against different content.
 */

/**
 * The order the nine players are asked for on a given day.
 *
 * Seeded on the puzzle and the day together, so the sequence holds across
 * sessions and differs between days that share a grid. `DartRandom` is a port
 * of Dart's generator rather than a stand-in — the permutation is whatever that
 * generator emits, and any other one would be a different puzzle.
 */
export function cellOrderFor(puzzle: BingoPuzzle, dayKey: string): string[] {
  const ids = puzzle.cells.map((cell) => cell.id);
  return dartShuffle(ids, new DartRandom(stableSeed(`${puzzle.id}:${dayKey}`)));
}

/** A fresh day: full lifelines, nothing solved, the order already drawn. */
export function newProgressForDay(
  firstUnlockDayKey: string,
  dayKey: string,
): BingoProgress {
  const puzzle = bingoPuzzleForDayIndex(dayIndexFor(firstUnlockDayKey, dayKey));
  return {
    puzzleId: puzzle.id,
    startedAt: (parseDayKey(dayKey) ?? new Date()).getTime(),
    solvedCellIds: [],
    currentIndex: 0,
    lifelines: startingLifelines,
    completed: false,
    cellOrderIds: cellOrderFor(puzzle, dayKey),
    movedPlayers: {},
    elapsedSeconds: 0,
  };
}

/** Whether a player turned out for both of a cell's clubs. */
export function fitsCell(playerId: string, cell: BingoCell): boolean {
  const career = bingoCareerFor(playerId);
  return career !== null && playedFor(career, cell.rowId) && playedFor(career, cell.columnId);
}

function withPlayers(puzzle: BingoPuzzle, moved: Readonly<Record<string, string>>): BingoPuzzle {
  return { ...puzzle, cells: puzzle.cells.map((cell) => ({ ...cell, playerId: moved[cell.id] ?? cell.playerId })) };
}

/** The day's grid as it stands: the authored one, with any moved players. */
export function puzzleFor(progress: BingoProgress): BingoPuzzle {
  const puzzle = bingoPuzzleFor(progress.puzzleId);
  return Object.keys(progress.movedPlayers).length === 0 ? puzzle : withPlayers(puzzle, progress.movedPlayers);
}

/** Stored moves, or none if they no longer make a board of nine fitting players. */
function safeMovedPlayers(progress: BingoProgress, puzzle: BingoPuzzle): Readonly<Record<string, string>> {
  const known = new Set(puzzle.cells.map((cell) => cell.id));
  const { cells } = withPlayers(puzzle, progress.movedPlayers);
  const valid =
    Object.keys(progress.movedPlayers).every((id) => known.has(id)) &&
    new Set(cells.map((cell) => cell.playerId)).size === cells.length &&
    cells.every((cell) => fitsCell(cell.playerId, cell));
  return valid ? progress.movedPlayers : {};
}

/**
 * Repairs a stored order: drops ids the puzzle no longer has, drops repeats,
 * and tops up anything missing from a freshly drawn order.
 */
function safeCellOrder(
  progress: BingoProgress,
  puzzle: BingoPuzzle,
  dayKey: string,
): string[] {
  const cellIds = new Set(puzzle.cells.map((cell) => cell.id));
  const seen = new Set<string>();
  const order: string[] = [];
  for (const id of progress.cellOrderIds) {
    if (!cellIds.has(id) || seen.has(id)) continue;
    seen.add(id);
    order.push(id);
  }
  if (order.length === cellIds.size) return order;

  const missing = new Set([...cellIds].filter((id) => !seen.has(id)));
  return [...order, ...cellOrderFor(puzzle, dayKey).filter((id) => missing.has(id))];
}

/**
 * Brings one day's progress back into agreement with the content it claims.
 *
 * A save can outlive the grid it was written against, so solved ids the puzzle
 * no longer holds are dropped and the completed flag is recomputed from what
 * survived rather than trusted.
 */
export function safeProgress(
  progress: BingoProgress,
  dayKey: string,
  firstUnlockDayKey?: string,
): BingoProgress {
  const fallback =
    firstUnlockDayKey === undefined
      ? bingoPuzzleFor(progress.puzzleId)
      : bingoPuzzleForDayIndex(dayIndexFor(firstUnlockDayKey, dayKey));
  const puzzle =
    progress.puzzleId === "" ? fallback : bingoPuzzleFor(progress.puzzleId);

  const known = new Set(puzzle.cells.map((cell) => cell.id));
  const solvedCellIds = progress.solvedCellIds.filter((id) => known.has(id));

  return {
    ...progress,
    puzzleId: puzzle.id,
    startedAt: (parseDayKey(dayKey) ?? new Date(progress.startedAt)).getTime(),
    solvedCellIds,
    currentIndex: solvedCellIds.length,
    lifelines: Math.min(Math.max(progress.lifelines, 0), 99),
    completed: solvedCellIds.length === puzzle.cells.length,
    cellOrderIds: safeCellOrder(progress, puzzle, dayKey),
    movedPlayers: safeMovedPlayers(progress, puzzle),
  };
}

/** Opens every day between the season's first and today, and repairs them all. */
export function withUnlockedDays(archive: BingoArchive, now: Date): BingoArchive {
  const todayKey = dayKeyFor(now);
  const firstKey =
    archive.firstUnlockDayKey === "" ? todayKey : archive.firstUnlockDayKey;

  const progressByDay: Record<string, BingoProgress> = { ...archive.progressByDay };
  for (const dayKey of unlockedDayKeys(firstKey, now)) {
    if (progressByDay[dayKey] === undefined) {
      progressByDay[dayKey] = newProgressForDay(firstKey, dayKey);
    }
  }

  const repaired: Record<string, BingoProgress> = {};
  for (const [dayKey, progress] of Object.entries(progressByDay)) {
    repaired[dayKey] = safeProgress(progress, dayKey, firstKey);
  }

  return {
    contentVersion,
    firstUnlockDayKey: firstKey,
    progressByDay: repaired,
  };
}

/**
 * What to start from, given whatever was in storage.
 *
 * A save from an older content version is not migrated: the first season's
 * grids had intersections that were never career-checked, and attaching those
 * solutions to today's data would credit answers to the wrong players. A clean
 * season beginning today is the honest outcome, and it is what the app does.
 */
export function hydrateArchive(stored: BingoArchive | null, now: Date): BingoArchive {
  const todayKey = dayKeyFor(now);

  if (
    stored !== null &&
    stored.contentVersion === contentVersion &&
    stored.firstUnlockDayKey !== ""
  ) {
    return withUnlockedDays(stored, now);
  }

  return withUnlockedDays(
    {
      contentVersion,
      firstUnlockDayKey: todayKey,
      progressByDay: { [todayKey]: newProgressForDay(todayKey, todayKey) },
    },
    now,
  );
}

/* ---- Reading a day -------------------------------------------------------- */

export function solvedSet(progress: BingoProgress): Set<string> {
  return new Set(progress.solvedCellIds);
}

export function hasStartedGrid(progress: BingoProgress): boolean {
  return progress.solvedCellIds.length > 0 || progress.elapsedSeconds > 0 || progress.lifelines < startingLifelines;
}

/**
 * The cell the active player belongs in — the first unsolved one in the day's
 * order. Null once the grid is finished, and on an archived day, where the
 * board is a read-only record rather than a puzzle.
 */
export function currentCell(
  puzzle: BingoPuzzle,
  progress: BingoProgress,
  readOnly: boolean,
): BingoCell | null {
  if (progress.completed || readOnly) return null;
  const solved = solvedSet(progress);
  const order =
    progress.cellOrderIds.length === 0
      ? puzzle.cells.map((cell) => cell.id)
      : progress.cellOrderIds;
  for (const cellId of order) {
    const cell = puzzle.cells.find((candidate) => candidate.id === cellId);
    if (cell === undefined || solved.has(cell.id)) continue;
    return cell;
  }
  return null;
}

/** Whether the day is stalled on an empty lifeline bar. */
export function needsLifeline(progress: BingoProgress): boolean {
  return !progress.completed && progress.lifelines <= 0;
}

/* ---- Playing a day -------------------------------------------------------- */

export type SelectionResult = {
  progress: BingoProgress;
  /** `needed`: they fit here, but another cell has nobody else to fill it. */
  outcome: "placed" | "missed" | "needed";
};

/**
 * Moves the active player into another cell they fit, and finds someone for the
 * cell that leaves open: the player they displaced, else anyone on record who is
 * not on the board, else a player still to be asked for whose own cell can be
 * filled the same way. Null when nobody can, as the grid could not be finished.
 */
function moveActivePlayer(
  progress: BingoProgress,
  puzzle: BingoPuzzle,
  from: BingoCell,
  to: BingoCell,
): Record<string, string> | null {
  const solved = solvedSet(progress);
  const moved: Record<string, string> = { ...progress.movedPlayers, [to.id]: from.playerId };
  const others = puzzle.cells.filter((cell) => cell.id !== from.id && cell.id !== to.id);
  const seated = new Set([from.playerId, ...others.map((cell) => cell.playerId)]);
  const spare = [to.playerId, ...bingoCareers.map((career) => career.playerId)].filter((id) => !seated.has(id));
  const visited = new Set<string>();

  function fill(cell: BingoCell): boolean {
    const free = spare.find((id) => fitsCell(id, cell));
    if (free !== undefined) {
      moved[cell.id] = free;
      return true;
    }
    for (const other of others) {
      if (visited.has(other.id) || solved.has(other.id) || !fitsCell(other.playerId, cell)) continue;
      visited.add(other.id);
      if (!fill(other)) continue;
      moved[cell.id] = other.playerId;
      return true;
    }
    return false;
  }

  return fill(from) ? moved : null;
}

/**
 * One tap on the grid.
 *
 * Any open cell the active player fits is a hit, which solves it and advances.
 * A miss spends a lifeline and nothing else — the player keeps the same active
 * player and tries again. A true answer never costs a lifeline. Returns null
 * when the tap should not count at all.
 */
export function applySelection(
  progress: BingoProgress,
  puzzle: BingoPuzzle,
  cellId: string,
  readOnly: boolean,
): SelectionResult | null {
  if (readOnly || progress.completed || needsLifeline(progress)) return null;
  const target = currentCell(puzzle, progress, readOnly);
  const cell = puzzle.cells.find((candidate) => candidate.id === cellId);
  if (target === null || cell === undefined || progress.solvedCellIds.includes(cellId)) return null;

  if (fitsCell(target.playerId, cell)) {
    const movedPlayers =
      cell.id === target.id ? progress.movedPlayers : moveActivePlayer(progress, puzzle, target, cell);
    if (movedPlayers === null) return { outcome: "needed", progress };
    const solvedCellIds = [...new Set([...progress.solvedCellIds, cellId])];
    return {
      outcome: "placed",
      progress: {
        ...progress,
        movedPlayers,
        solvedCellIds,
        currentIndex: solvedCellIds.length,
        completed: solvedCellIds.length >= puzzle.cells.length,
      },
    };
  }

  return {
    outcome: "missed",
    progress: {
      ...progress,
      lifelines: Math.min(Math.max(progress.lifelines - 1, 0), 99),
    },
  };
}

/** What twenty-five coins buys: one more life, not a full bar. */
export function grantLifeline(progress: BingoProgress): BingoProgress {
  return { ...progress, lifelines: 1 };
}

/**
 * Whether solving this cell finished a row or a column — the beat the app plays
 * its line cue on.
 */
export function completedLinesAt(
  puzzle: BingoPuzzle,
  progress: BingoProgress,
  cell: BingoCell,
) {
  const solved = solvedSet(progress);
  return {
    row: puzzle.cells.every(candidate => candidate.rowId !== cell.rowId || solved.has(candidate.id)),
    column: puzzle.cells.every(candidate => candidate.columnId !== cell.columnId || solved.has(candidate.id)),
  };
}
