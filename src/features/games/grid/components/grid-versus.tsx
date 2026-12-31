"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { ClubBoard, SquareName, type BoardCell } from "../../shared/stage/club-board";
import { buzz } from "../../shared/stage/effects";
import { Search } from "../../shared/stage/search";
import { Confetti, Cta, Plate, Say, Ways, type Tone } from "../../shared/stage/stage";
import { cpuAccuracy, cpuThinkMs } from "../constants";
import { careerName, careerShortName, cpuCell, gridSearchPool, isValidAnswer, winnerOf, winningLines, type GridPuzzle, type Mark } from "../engine/grid";
import { Ask, Fits, Shirt, throwShirt } from "./ask";
import styles from "./football-grid.module.css";

/** The computer picks its square, then its player. */
const cpuLookMs = 550;
/** The winning line is seen before the result covers the plate. */
const lingerMs = 1700;

const empty = <T,>(): (T | null)[] => Array<T | null>(9).fill(null);

/** Three in a row on a fresh grid, against the computer or a friend on the same device: name a player to take a square, miss and the turn passes. */
export function GridVersus({ puzzle, opponent, over, onLiveChange, onOver, onRematch, children }: {
  puzzle: GridPuzzle;
  opponent: "cpu" | "friend";
  /** The result is on show. */
  over: boolean;
  onLiveChange: (live: boolean) => void;
  onOver: () => void;
  onRematch: () => void;
  children: ReactNode;
}) {
  const shirt = useRef<HTMLSpanElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [marks, setMarks] = useState<(Mark | null)[]>(empty);
  const [names, setNames] = useState<(string | null)[]>(empty);
  const [turn, setTurn] = useState<Mark>("X");
  const [chosen, setChosen] = useState(4);
  const [landed, setLanded] = useState<number | null>(null);
  const [flying, setFlying] = useState(false);
  const [wrong, setWrong] = useState({ cell: -1, count: 0 });
  const [word, setWord] = useState<{ text: string; tone?: Tone } | null>(null);
  const [recall, setRecall] = useState<number | null>(null);

  const used = useMemo(() => new Set(names.filter((name): name is string => name !== null)), [names]);
  const playable = useCallback((cell: number) => marks[cell] === null && puzzle.answers[cell].some((answer) => !used.has(answer)), [puzzle, marks, used]);
  const winner = winnerOf(marks);
  const decided = winner !== null || marks.every((mark, cell) => mark !== null || !playable(cell));
  const taken = (mark: Mark) => marks.filter((one) => one === mark).length;
  const who = (mark: Mark) => (opponent === "friend" ? (mark === "X" ? "Player 1" : "Player 2") : mark === "X" ? "You" : "CPU");
  const human = !decided && (opponent === "friend" || turn === "X");

  const live = marks.some(Boolean) && !decided;
  useEffect(() => onLiveChange(live), [live, onLiveChange]);
  useEffect(() => () => onLiveChange(false), [onLiveChange]);
  const finish = useRef(onOver);
  useEffect(() => {
    finish.current = onOver;
  });
  useEffect(() => {
    if (!decided || over) return;
    const id = window.setTimeout(() => finish.current(), lingerMs);
    return () => window.clearTimeout(id);
  }, [decided, over]);

  const claim = useCallback((cell: number, careerId: string, mark: Mark, said: { text: string; tone?: Tone }) => {
    setFlying(true);
    throwShirt(shirt.current, cell, () => {
      setMarks((now) => now.map((value, index) => (index === cell ? mark : value)));
      setNames((now) => now.map((value, index) => (index === cell ? careerId : value)));
      setLanded(cell);
      setFlying(false);
      setWord(said);
      setTurn(mark === "X" ? "O" : "X");
    });
  }, []);

  // The computer's turn: it looks at a square, then names somebody or misses.
  useEffect(() => {
    if (opponent !== "cpu" || turn !== "O" || decided || flying) return;
    const cell = cpuCell(marks, playable, "O");
    if (cell === null) return;
    const look = window.setTimeout(() => setChosen(cell), cpuLookMs);
    const act = window.setTimeout(() => {
      const options = puzzle.answers[cell].filter((answer) => !used.has(answer));
      if (Math.random() < cpuAccuracy) {
        const pick = options[Math.floor(Math.random() * options.length)];
        claim(cell, pick, "O", { text: `CPU: ${careerName(pick)}` });
        return;
      }
      setWrong((now) => ({ cell, count: now.count + 1 }));
      setWord({ text: "CPU missed. Your turn." });
      setTurn("X");
    }, cpuLookMs + cpuThinkMs);
    return () => {
      window.clearTimeout(look);
      window.clearTimeout(act);
    };
  }, [opponent, turn, decided, flying, puzzle, marks, playable, used, claim]);

  // A taken square cannot be asked about again: yours moves on when your turn comes.
  const open = playable(chosen) ? chosen : ([4, 0, 2, 6, 8, 1, 3, 5, 7].find(playable) ?? chosen);
  const target = human && !flying ? open : chosen;

  function guess(careerId: string) {
    if (!human || flying) return;
    setChosen(target);
    if (isValidAnswer(puzzle, target, careerId)) {
      buzz("hit");
      claim(target, careerId, turn, { text: careerName(careerId), tone: "hit" });
      return;
    }
    buzz("miss");
    setWrong({ cell: target, count: wrong.count + 1 });
    setWord({ text: `Not ${careerName(careerId)}`, tone: "miss" });
    setTurn(turn === "X" ? "O" : "X");
  }

  const line = winner ? winningLines.find((trio) => trio.every((cell) => marks[cell] === winner)) : undefined;
  const cells = marks.map((mark, cell): BoardCell => {
    const name = names[cell];
    const row = puzzle.rows[Math.floor(cell / 3)];
    const col = puzzle.cols[cell % 3];
    if (mark && name) {
      return {
        label: `${who(mark)}, ${careerName(name)}`,
        state: mark === "X" ? "mine" : "theirs",
        face: (
          <>
            <Shirt row={row} col={col} />
            <SquareName>{careerShortName(name)}</SquareName>
          </>
        ),
        disabled: !over,
        chosen: over && recall === cell,
        fresh: !over && landed === cell,
        line: line?.includes(cell),
      };
    }
    return { label: "empty", state: "empty", chosen: over ? recall === cell : !decided && target === cell, disabled: over ? false : !human || flying || !playable(cell), shake: wrong.cell === cell ? wrong.count : undefined };
  });

  const board = (
    <ClubBoard
      rows={puzzle.rows}
      cols={puzzle.cols}
      cells={cells}
      label="Grid"
      onPress={(cell) => {
        if (over) return setRecall(recall === cell ? null : cell);
        setChosen(cell);
        setWord(null);
        field.current?.focus({ preventScroll: true });
      }}
    />
  );
  const score = (
    <p className={styles.sides} data-large={over || undefined}>
      <span data-side="X" data-turn={(!decided && turn === "X") || undefined}>
        {who("X")} <b key={taken("X")}>{taken("X")}</b>
      </span>
      <span data-side="O" data-turn={(!decided && turn === "O") || undefined}>
        <b key={taken("O")}>{taken("O")}</b> {who("O")}
      </span>
    </p>
  );
  const verdict = winner === null ? "Draw" : who(winner) === "You" ? "You win!" : `${who(winner)} wins`;

  if (over) {
    return (
      <>
        <Plate compact gold={winner === "X" || (winner === "O" && opponent === "friend")}>
          {recall === null ? (
            <>
              <h2 className={styles.verdict}>{verdict}</h2>
              {score}
            </>
          ) : (
            <Fits puzzle={puzzle} cell={recall} named={names[recall] ?? undefined} />
          )}
        </Plate>
        {board}
        <Cta title="Play again" onPress={onRematch} />
        <Ways>{children}</Ways>
        {winner === "X" || (winner && opponent === "friend") ? <Confetti /> : null}
      </>
    );
  }
  return (
    <>
      {score}
      <Ask row={puzzle.rows[Math.floor(target / 3)]} col={puzzle.cols[target % 3]} shirt={shirt} thrown={landed === target || decided} />
      {board}
      <Say id={`${word?.text}-${turn}-${decided}`} tone={decided ? undefined : word?.tone} note={!decided && !human && word ? "CPU is thinking…" : undefined}>
        {decided ? verdict : (word?.text ?? (human ? (opponent === "friend" ? `${who(turn)}: who played for both?` : "Three in a row wins") : "CPU is thinking…"))}
      </Say>
      <Search players={gridSearchPool} excluded={used} excludedLabel="Used" limit={30} inputRef={field} disabled={!human} gone={decided} label={`${opponent === "friend" ? `${who(turn)}: a` : "A"} player for ${puzzle.rows[Math.floor(target / 3)].label} and ${puzzle.cols[target % 3].label}`} placeholder={human ? "Name a player" : "CPU’s turn"} openPlaceholder="Who played for both?" noMatchText="No player matches that name" onPick={(player) => guess(player.id)} />
    </>
  );
}
