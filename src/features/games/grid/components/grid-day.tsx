"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { StarIcon } from "@statoz/design-system/web";
import { useFullScreenMoment, usePrefersReducedMotion } from "@/shared/hooks";

import { dailyNumberFor } from "../../daily/day";
import { After } from "../../shared/stage/after";
import { ClubBoard, SquareName, type BoardCell } from "../../shared/stage/club-board";
import { buzz, useArmed } from "../../shared/stage/effects";
import { Search } from "../../shared/stage/search";
import { Confetti, Earned, Plate, Quiet, Say, Score, Trail, Ways, type Tone, type TrailCoin } from "../../shared/stage/stage";
import type { GameId } from "../../types";
import { careerName, careerShortName, gridSearchPool, isValidAnswer, type GridPuzzle } from "../engine/grid";
import { finishGridDay, gridGuessLog, gridXp, spendGridGuess, type GridDay as Day } from "../state/grid-store";
import { Ask, Fits, Shirt, throwShirt } from "./ask";

/** The last answer stays up this long before the result. */
const lingerMs = 2100;

const squares = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;
/** The nearest open square after this one, going round. */
const nextOpen = (from: number, filled: (cell: number) => boolean) => squares.map((step) => (from + step) % 9).find((cell) => !filled(cell)) ?? from;

type Word = { text: string; note?: string; tone?: Tone };

/** The day's grid, from the first name to the look back over all nine squares. */
export function GridDay({ game, dayKey, puzzle, day, playing, fresh, onSettled, children }: {
  game: GameId;
  dayKey: string;
  puzzle: GridPuzzle;
  day: Day | null;
  playing: boolean;
  /** Finished on this visit, so the result celebrates. */
  fresh: boolean;
  onSettled: () => void;
  /** Other ways to play, for the result. */
  children: ReactNode;
}) {
  const reduced = usePrefersReducedMotion();
  const shirt = useRef<HTMLSpanElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const placed = day?.cells ?? {};
  const isFilled = (cell: number) => placed[cell] !== undefined;
  const [chosen, setChosen] = useState(() => nextOpen(4, isFilled));
  /** On its way to its square: named, but not there yet. */
  const [flying, setFlying] = useState<number | null>(null);
  const [landed, setLanded] = useState<number | null>(null);
  const [wrong, setWrong] = useState({ cell: -1, count: 0 });
  const [word, setWord] = useState<Word | null>(null);
  const [recall, setRecall] = useState<number | null>(null);
  const finish = useArmed(() => finishGridDay(dayKey));

  const filled = Object.keys(placed).length;
  const log = gridGuessLog(day);
  const spent = log.filter((guess) => guess.state !== "open").length;
  const finishing = playing && (day?.done ?? false);
  const used = new Set(Object.values(placed));

  const settled = useRef(onSettled);
  useEffect(() => {
    settled.current = onSettled;
  });
  useEffect(() => {
    if (!finishing) return;
    const id = window.setTimeout(() => settled.current(), reduced ? 1200 : lingerMs);
    return () => window.clearTimeout(id);
  }, [finishing, reduced]);

  function guess(careerId: string) {
    if (finishing || flying !== null || isFilled(chosen)) return;
    const cell = chosen;
    const correct = isValidAnswer(puzzle, cell, careerId);
    const next = spendGridGuess(dayKey, cell, careerId, correct);
    const left = 9 - next.guessesUsed;
    if (!correct) {
      buzz("miss");
      setWrong({ cell, count: wrong.count + 1 });
      setWord({ text: `Not ${careerName(careerId)}`, note: left === 0 ? "No guesses left" : `${left} ${left === 1 ? "guess" : "guesses"} left`, tone: "miss" });
      return;
    }
    setFlying(cell);
    setWord(null);
    throwShirt(shirt.current, cell, () => {
      buzz("hit");
      setLanded(cell);
      setFlying(null);
      setWord({ text: Object.keys(next.cells).length === 9 ? "Full grid!" : careerName(careerId), note: `+${gridXp(filled + 1) - gridXp(filled)} XP`, tone: "hit" });
      // The next pair comes up once the shirt has landed.
      if (!next.done) window.setTimeout(() => setChosen((now) => (now === cell ? nextOpen(cell, (at) => next.cells[at] !== undefined) : now)), 760);
    });
  }

  const whole = (cells: readonly number[]) => cells.every((cell) => isFilled(cell) && cell !== flying);
  const row = (cell: number) => [0, 1, 2].map((step) => Math.floor(cell / 3) * 3 + step);
  const column = (cell: number) => [0, 1, 2].map((step) => (cell % 3) + step * 3);
  const cells = squares.map((cell): BoardCell => {
    if (isFilled(cell) && cell !== flying) {
      return {
        label: `${careerName(placed[cell])}${playing ? "" : ". See who else fits."}`,
        state: "filled",
        face: (
          <>
            <Shirt row={puzzle.rows[Math.floor(cell / 3)]} col={puzzle.cols[cell % 3]} />
            <SquareName>{careerShortName(placed[cell])}</SquareName>
          </>
        ),
        disabled: playing,
        chosen: recall === cell,
        fresh: playing && landed === cell,
        line: whole(row(cell)) || whole(column(cell)),
      };
    }
    if (!playing) return { label: "not filled. See who fits.", state: "answer", face: <SquareName>{careerShortName(puzzle.answers[cell].find((id) => !used.has(id)) ?? puzzle.answers[cell][0])}</SquareName>, chosen: recall === cell };
    return { label: "empty", state: "empty", chosen: chosen === cell && !finishing, disabled: finishing, shake: wrong.cell === cell ? wrong.count : undefined };
  });

  const board = (
    <ClubBoard
      rows={puzzle.rows}
      cols={puzzle.cols}
      cells={cells}
      label="Grid"
      onPress={(cell) => {
        if (!playing) return setRecall(recall === cell ? null : cell);
        setChosen(cell);
        setWord(null);
        field.current?.focus({ preventScroll: true });
      }}
    />
  );
  const coins = log.map((one, index): TrailCoin => {
    const name = one.id ? careerName(one.id) : null;
    if (one.state === "open") return { state: playing && index === spent ? "now" : "open", label: `Guess ${index + 1}` };
    return { state: one.state, label: `Guess ${index + 1}, ${name ?? ""} ${one.state === "hit" ? "right" : "wrong"}`, onPress: playing || one.cell === undefined ? undefined : () => setRecall(one.cell!) };
  });

  if (playing) {
    return (
      <>
        <Ask row={puzzle.rows[Math.floor(chosen / 3)]} col={puzzle.cols[chosen % 3]} shirt={shirt} thrown={landed === chosen || finishing} />
        {board}
        <Say id={`${spent}-${word?.text}-${chosen}`} tone={word?.tone} note={word?.note}>
          {word?.text ?? "Who played for both?"}
        </Say>
        <Search players={gridSearchPool} excluded={used} excludedLabel="Used" limit={30} gone={finishing} inputRef={field} label={`A player for ${puzzle.rows[Math.floor(chosen / 3)].label} and ${puzzle.cols[chosen % 3].label}`} placeholder="Name a player" openPlaceholder="Who played for both?" noMatchText="No player matches that name" onPick={(player) => guess(player.id)} />
        <Ways gone={filled === 0 || finishing}>
          <Quiet armed={finish.armed} onPress={finish.press}>
            {finish.armed ? `End with ${filled} of 9?` : "Finish now"}
          </Quiet>
        </Ways>
        <Trail label={`Guesses, ${spent} of 9 used`} coins={[...coins, { state: "open", label: "Your result", face: <StarIcon size={16} aria-hidden /> }]} reach={Math.min(spent, 8)} wait={finishing ? lingerMs : null} />
        {finishing ? <Hold /> : null}
      </>
    );
  }

  const rows = [0, 1, 2].map((at) => row(at * 3).map((cell) => (isFilled(cell) ? "🟩" : "⬛")).join("")).join("\n");
  const missed = recall === null ? undefined : log.filter((one) => one.state === "miss" && one.cell === recall && one.id).map((one) => careerName(one.id!));
  return (
    <>
      <Plate compact gold={filled === 9}>
        {recall === null ? (
          <>
            <Score value={filled} of={9} label={`${filled} of 9 squares filled`} />
            <Earned xp={gridXp(filled)} fresh={fresh} />
          </>
        ) : (
          <Fits puzzle={puzzle} cell={recall} named={placed[recall]} taken={missed?.length ? `You tried ${missed.join(", ")}` : undefined} />
        )}
      </Plate>
      {board}
      <After sport="football" game={game} again="Next grid in" share={`StatOz Football Grid ⚽ #${dailyNumberFor(dayKey)} ${filled}/9\n${rows}`}>
        {children}
      </After>
      <Trail label="Your nine guesses" coins={[...coins, { state: "goal", label: "Your result", onPress: () => setRecall(null) }]} reach={9} shown={recall === null ? 9 : log.findIndex((one) => one.cell === recall)} />
      {fresh && filled >= 6 ? <Confetti /> : null}
    </>
  );
}

function Hold() {
  useFullScreenMoment();
  return null;
}
