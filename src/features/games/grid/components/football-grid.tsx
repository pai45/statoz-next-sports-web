"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";

import { CalendarIcon, GroupsIcon, Monogram, PlusIcon, ShieldIcon, UnderlineTabs } from "@statoz/design-system/web";
import { Button } from "@/design-system/components/actions/button/button";
import type { Sport } from "@/domain/sports";

import { DailyFrame, DailyIntro, DailyNotice, DailyResult, DailyScore, DailyStats } from "../../daily/components/daily-kit";
import { dailyNumberFor, todayKey } from "../../daily/day";
import { clubAccent } from "../../football-bingo/data/club-colours";
import { ArenaDialog } from "../../quiz/components/arena-shell";
import arena from "../../quiz/components/arena.module.css";
import { RoundMetric, RoundVerdict } from "../../quiz/components/quiz-round";
import { PlayerCombobox } from "../../shared/components/player-combobox";
import { cpuAccuracy, cpuThinkMs, gridGuesses } from "../constants";
import {
  careerName,
  careerShortName,
  cpuCell,
  dailyGrid,
  gridFromSeed,
  gridSearchPool,
  isValidAnswer,
  winnerOf,
  type GridClub,
  type GridPuzzle,
  type Mark,
} from "../engine/grid";
import { finishGridDay, gridDayFor, gridXp, spendGridGuess, useGridRecord } from "../state/grid-store";
import styles from "./football-grid.module.css";

/**
 * Football Grid. Three clubs across, three down: name a player who played for
 * both to fill each cell.
 *
 * DAILY is the same grid for everyone, nine guesses, shareable. VERSUS is
 * tic-tac-toe on a fresh grid, against the computer or a friend on the same
 * device: name a player to claim a cell, miss and the turn passes.
 *
 * Clubs are badges, cells are plates, and the search opens under the board
 * for the cell picked, so the board itself carries no instructions.
 */

const sport: Sport = "football";
const title = "Football Grid";

type Mode = { name: "daily" } | { name: "versus"; opponent: "cpu" | "friend"; seed: string };
type Verdict = { good: boolean; text: string } | null;

const freshSeed = () => `grid:versus:${Date.now()}`;

export function FootballGrid() {
  const [dayKey] = useState(() => todayKey());
  const [mode, setMode] = useState<Mode>({ name: "daily" });
  // A versus game in progress is lost on leaving it, so that asks first.
  const [versusLive, setVersusLive] = useState(false);
  const [pending, setPending] = useState<Mode | null>(null);
  const tabIndex = mode.name === "daily" ? 0 : mode.opponent === "cpu" ? 1 : 2;

  const go = (next: Mode) => {
    if (mode.name === "versus" && versusLive) setPending(next);
    else setMode(next);
  };

  return (
    <DailyFrame sport={sport} title={title} dayKey={mode.name === "daily" ? dayKey : null}>
      <div className={styles.tabs}>
        <UnderlineTabs
          label="Mode"
          accent="var(--arena-accent)"
          activeIndex={tabIndex}
          onChange={(index) => {
            if (index === tabIndex) return;
            go(index === 0 ? { name: "daily" } : { name: "versus", opponent: index === 1 ? "cpu" : "friend", seed: freshSeed() });
          }}
          tabs={[
            { id: "daily", label: "Daily", icon: <CalendarIcon size={18} />, showLabel: true },
            { id: "cpu", label: "vs CPU", icon: <ShieldIcon size={18} />, showLabel: true },
            { id: "friend", label: "vs Friend", icon: <GroupsIcon size={18} />, showLabel: true },
          ]}
        />
      </div>

      {mode.name === "daily" ? (
        <DailyGrid dayKey={dayKey} onVersus={() => setMode({ name: "versus", opponent: "cpu", seed: freshSeed() })} />
      ) : (
        <Versus key={mode.seed} seed={mode.seed} opponent={mode.opponent} onLiveChange={setVersusLive} onRematch={() => setMode({ ...mode, seed: freshSeed() })} />
      )}

      {pending ? (
        <ArenaDialog title="Leave this game?" onClose={() => setPending(null)}>
          <p className={arena.bodyCopy}>This versus grid ends here and won’t be saved.</p>
          <Button size="lg" fullWidth accent="var(--arena-accent)" onClick={() => setPending(null)}>
            Keep playing
          </Button>
          <button
            type="button"
            className={arena.secondary}
            onClick={() => {
              setVersusLive(false);
              setMode(pending);
              setPending(null);
            }}
          >
            Leave game
          </button>
        </ArenaDialog>
      ) : null}
    </DailyFrame>
  );
}

/* ---- Board ------------------------------------------------------------------- */

type CellView = {
  label: string | null;
  tone: "empty" | "filled" | "x" | "o" | "missed";
  hint?: string;
};

function Board({
  puzzle,
  cells,
  selected,
  fresh,
  disabled,
  onSelect,
  corner,
}: {
  puzzle: GridPuzzle;
  cells: CellView[];
  selected: number | null;
  /** The cell just claimed, which pops in. */
  fresh: number | null;
  disabled: (cell: number) => boolean;
  onSelect: (cell: number) => void;
  corner: ReactNode;
}) {
  return (
    <div className={styles.grid} role="group" aria-label="Grid">
      <div className={styles.corner}>{corner}</div>
      {puzzle.cols.map((club) => (
        <ClubHeader key={club.id} club={club} />
      ))}
      {puzzle.rows.map((row, r) => [
        <ClubHeader key={row.id} club={row} />,
        ...puzzle.cols.map((col, c) => {
          const index = r * 3 + c;
          const view = cells[index];
          const blocked = disabled(index);
          return (
            <button
              key={`${row.id}-${col.id}`}
              type="button"
              className={styles.cell}
              data-tone={view.tone}
              data-fresh={fresh === index || undefined}
              aria-pressed={selected === index}
              disabled={blocked}
              onClick={() => onSelect(index)}
              aria-label={`${row.label} and ${col.label}${view.label ? `: ${view.label}` : view.hint ? `: unfilled, for example ${view.hint}` : ", empty"}`}
            >
              {view.label ? (
                <span className={styles.cellName}>{view.label}</span>
              ) : view.hint ? (
                <span className={styles.cellHint}>{view.hint}</span>
              ) : blocked ? null : (
                <PlusIcon size={20} aria-hidden />
              )}
            </button>
          );
        }),
      ])}
    </div>
  );
}

function ClubHeader({ club }: { club: GridClub }) {
  return (
    <div className={styles.club} title={club.label}>
      <Monogram name={club.label} initials={club.code} accent={clubAccent(club.id)} size={38} />
      <span>{club.label}</span>
    </div>
  );
}

/** The search for the picked cell, docked under the board. */
function CellSearch({
  puzzle,
  cell,
  prefix,
  excluded,
  onPick,
  onCancel,
}: {
  puzzle: GridPuzzle;
  cell: number;
  prefix?: string;
  excluded: ReadonlySet<string>;
  onPick: (careerId: string) => void;
  onCancel: () => void;
}) {
  const row = puzzle.rows[Math.floor(cell / 3)];
  const col = puzzle.cols[cell % 3];
  return (
    <div className={styles.search}>
      <div className={styles.searchHead}>
        <p>
          {prefix ? <b>{prefix} · </b> : null}
          {row.label} <span aria-hidden>×</span>
          <span className="sr-only">and</span> {col.label}
        </p>
        <button type="button" className={styles.cancel} onClick={onCancel}>
          Cancel
        </button>
      </div>
      <PlayerCombobox players={gridSearchPool} excluded={excluded} autoFocus label={`A player for ${row.label} and ${col.label}`} onPick={(player) => onPick(player.id)} />
    </div>
  );
}

function Status({ verdict, children }: { verdict: Verdict; children?: ReactNode }) {
  return (
    <div className={styles.status} role="status" aria-atomic="true">
      {verdict ? <RoundVerdict kind={verdict.good ? "correct" : "incorrect"}>{verdict.text}</RoundVerdict> : children}
    </div>
  );
}

/* ---- Daily ------------------------------------------------------------------------ */

function DailyGrid({ dayKey, onVersus }: { dayKey: string; onVersus: () => void }) {
  const record = useGridRecord();
  const puzzle = useMemo(() => dailyGrid(dayKey), [dayKey]);
  const day = gridDayFor(record, dayKey);
  const [started, setStarted] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [fresh, setFresh] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<Verdict>(null);
  const [confirmFinish, setConfirmFinish] = useState(false);

  if (!puzzle) return <DailyNotice sport={sport}>No grid today.</DailyNotice>;

  const placed = day?.cells ?? {};
  const used = new Set(Object.values(placed));
  const done = day?.done ?? false;
  const left = gridGuesses - (day?.guessesUsed ?? 0);
  const filled = Object.keys(placed).length;

  const cells: CellView[] = Array.from({ length: 9 }, (_, index) => {
    const id = placed[index];
    if (id) return { label: careerShortName(id), tone: "filled" };
    if (done) {
      const example = puzzle.answers[index].find((answer) => !used.has(answer));
      return { label: null, tone: "missed", hint: example ? careerShortName(example) : undefined };
    }
    return { label: null, tone: "empty" };
  });

  if (!day && !started) {
    return (
      <DailyIntro
        game="football-grid"
        heading="Fill the grid"
        rule="Name a player who played for both clubs to fill each cell. Every guess counts, right or wrong."
        facts={[
          { label: "Cells", value: 9 },
          { label: "Guesses", value: gridGuesses },
          { label: "Entry", value: "Free" },
        ]}
        startLabel="Start today’s grid"
        onStart={() => setStarted(true)}
      />
    );
  }

  const board = (
    <Board
      puzzle={puzzle}
      cells={cells}
      selected={selected}
      fresh={fresh}
      disabled={(cell) => done || placed[cell] !== undefined}
      onSelect={(cell) => {
        setSelected(cell);
        setVerdict(null);
      }}
      corner={
        done ? (
          <span className={styles.cornerLabel}>#{dailyNumberFor(dayKey)}</span>
        ) : (
          <span className={styles.cornerCount} aria-label={`${left} guesses left`}>
            <b>{left}</b>
            <small>left</small>
          </span>
        )
      }
    />
  );

  if (done) {
    const squares = [0, 1, 2].map((row) => cells.slice(row * 3, row * 3 + 3).map((cell) => (cell.tone === "filled" ? "🟩" : "⬛")).join("")).join("\n");
    return (
      <DailyResult
        sport={sport}
        heading={filled === 9 ? "Full grid" : "Grid complete"}
        nextLabel="Next grid in"
        shareText={`StatOz Football Grid ⚽ #${dailyNumberFor(dayKey)} ${filled}/9\n${squares}`}
        score={
          <DailyScore value={filled} total={9} caption="Cells filled" label={`${filled} of 9 cells filled`} perfect={filled === 9}>
            <div className={styles.mini} aria-hidden>
              {cells.map((cell, index) => (
                <i key={index} data-filled={cell.tone === "filled" || undefined} />
              ))}
            </div>
            <DailyStats>
              <RoundMetric label="Guesses used">{day?.guessesUsed ?? 0}</RoundMetric>
              <RoundMetric label="XP earned" tone="gold">
                +{gridXp(filled)}
              </RoundMetric>
            </DailyStats>
          </DailyScore>
        }
        actions={
          <button type="button" className={arena.secondary} onClick={onVersus}>
            <ShieldIcon size={18} aria-hidden /> Play vs CPU
          </button>
        }
      >
        <details className={styles.review}>
          <summary>Review grid</summary>
          {board}
        </details>
      </DailyResult>
    );
  }

  return (
    <div className={styles.board}>
      {board}
      {selected !== null ? (
        <CellSearch
          puzzle={puzzle}
          cell={selected}
          excluded={used}
          onCancel={() => setSelected(null)}
          onPick={(careerId) => {
            const correct = isValidAnswer(puzzle, selected, careerId);
            spendGridGuess(dayKey, selected, careerId, correct);
            setVerdict(correct ? { good: true, text: careerName(careerId) } : { good: false, text: `${careerName(careerId)} doesn’t fit` });
            setFresh(correct ? selected : null);
            setSelected(null);
          }}
        />
      ) : (
        <>
          <Status verdict={verdict}>
            <p className={styles.hint}>Pick a cell to name a player.</p>
          </Status>
          {filled > 0 ? (
            <button type="button" className={styles.finish} onClick={() => setConfirmFinish(true)}>
              Finish now
            </button>
          ) : null}
        </>
      )}
      {confirmFinish ? (
        <ArenaDialog title="Finish today’s grid?" onClose={() => setConfirmFinish(false)}>
          <p className={arena.bodyCopy}>
            Your {left} remaining {left === 1 ? "guess is" : "guesses are"} given up and today’s grid is scored as it stands.
          </p>
          <Button size="lg" fullWidth accent="var(--arena-accent)" onClick={() => setConfirmFinish(false)}>
            Keep playing
          </Button>
          <button
            type="button"
            className={arena.secondary}
            onClick={() => {
              setConfirmFinish(false);
              finishGridDay(dayKey);
            }}
          >
            Finish with {filled}/9
          </button>
        </ArenaDialog>
      ) : null}
    </div>
  );
}

/* ---- Versus ----------------------------------------------------------------------- */

function Versus({
  seed,
  opponent,
  onLiveChange,
  onRematch,
}: {
  seed: string;
  opponent: "cpu" | "friend";
  onLiveChange: (live: boolean) => void;
  onRematch: () => void;
}) {
  const puzzle = useMemo(() => gridFromSeed(seed), [seed]);
  const [marks, setMarks] = useState<(Mark | null)[]>(() => Array(9).fill(null));
  const [names, setNames] = useState<(string | null)[]>(() => Array(9).fill(null));
  const [turn, setTurn] = useState<Mark>("X");
  const [selected, setSelected] = useState<number | null>(null);
  const [fresh, setFresh] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<Verdict>(null);

  const used = useMemo(() => new Set(names.filter((name): name is string => name !== null)), [names]);
  const playable = useCallback(
    (cell: number) => Boolean(puzzle) && marks[cell] === null && puzzle!.answers[cell].some((answer) => !used.has(answer)),
    [puzzle, marks, used],
  );
  const winner = winnerOf(marks);
  const stuck = !winner && marks.every((mark, cell) => mark !== null || !playable(cell));
  const over = Boolean(winner) || stuck;
  const playerLabel = (mark: Mark) => (opponent === "friend" ? (mark === "X" ? "Player 1" : "Player 2") : mark === "X" ? "You" : "CPU");

  const anyMarks = marks.some((mark) => mark !== null);
  useEffect(() => onLiveChange(anyMarks && !over), [anyMarks, over, onLiveChange]);
  useEffect(() => () => onLiveChange(false), [onLiveChange]);

  const claim = useCallback((cell: number, careerId: string, mark: Mark) => {
    setMarks((current) => current.map((value, index) => (index === cell ? mark : value)));
    setNames((current) => current.map((value, index) => (index === cell ? careerId : value)));
    setFresh(cell);
  }, []);

  // The computer's turn.
  useEffect(() => {
    if (opponent !== "cpu" || turn !== "O" || over || !puzzle) return;
    const id = window.setTimeout(() => {
      const cell = cpuCell(marks, playable, "O");
      if (cell === null) {
        setTurn("X");
        return;
      }
      const options = puzzle.answers[cell].filter((answer) => !used.has(answer));
      if (Math.random() < cpuAccuracy && options.length > 0) {
        const pick = options[Math.floor(Math.random() * options.length)];
        claim(cell, pick, "O");
        setVerdict({ good: false, text: `CPU named ${careerName(pick)}` });
      } else {
        setVerdict({ good: true, text: "CPU missed. Your turn." });
      }
      setTurn("X");
    }, cpuThinkMs);
    return () => window.clearTimeout(id);
  }, [opponent, turn, over, puzzle, marks, playable, used, claim]);

  if (!puzzle) {
    return (
      <div className={styles.board}>
        <Status verdict={null}>
          <p className={styles.hint}>Couldn’t deal a grid.</p>
        </Status>
        <Button fullWidth accent="var(--arena-accent)" onClick={onRematch}>
          Deal a new grid
        </Button>
      </div>
    );
  }

  const cells: CellView[] = marks.map((mark, index) => ({
    label: names[index] ? careerShortName(names[index]!) : null,
    tone: mark === "X" ? "x" : mark === "O" ? "o" : "empty",
  }));
  const humanTurn = opponent === "friend" || turn === "X";

  return (
    <div className={styles.board}>
      <Board
        puzzle={puzzle}
        cells={cells}
        selected={selected}
        fresh={fresh}
        disabled={(cell) => over || !humanTurn || !playable(cell)}
        onSelect={(cell) => {
          setSelected(cell);
          setVerdict(null);
        }}
        corner={
          over ? (
            <span className={styles.cornerLabel}>End</span>
          ) : (
            <span className={styles.cornerTurn} data-mark={turn}>
              <b>{turn}</b>
              <small>{playerLabel(turn)}</small>
            </span>
          )
        }
      />

      {over ? (
        <div className={styles.versusEnd}>
          <h2 data-mark={winner ?? undefined}>{winner ? (playerLabel(winner) === "You" ? "You win" : `${playerLabel(winner)} wins`) : "Draw"}</h2>
          <Button size="lg" fullWidth accent="var(--arena-accent)" leadingIcon={<GroupsIcon size={18} />} onClick={onRematch}>
            Rematch on a new grid
          </Button>
        </div>
      ) : humanTurn && selected !== null ? (
        <CellSearch
          puzzle={puzzle}
          cell={selected}
          prefix={opponent === "friend" ? playerLabel(turn) : undefined}
          excluded={used}
          onCancel={() => setSelected(null)}
          onPick={(careerId) => {
            const correct = isValidAnswer(puzzle, selected, careerId);
            if (correct) {
              claim(selected, careerId, turn);
              setVerdict({ good: true, text: careerName(careerId) });
            } else {
              setVerdict({ good: false, text: `${careerName(careerId)} doesn’t fit. Turn passes.` });
            }
            setSelected(null);
            setTurn((current) => (current === "X" ? "O" : "X"));
          }}
        />
      ) : (
        <>
          {/* Your last call stays up while the CPU thinks; its own move replaces it. */}
          <Status verdict={verdict}>
            {humanTurn ? <p className={styles.hint}>{opponent === "friend" ? `${playerLabel(turn)}: pick a cell. Three in a row wins.` : "Pick a cell. Three in a row wins."}</p> : null}
          </Status>
          {!humanTurn ? <p className={styles.thinking}>CPU is thinking</p> : null}
        </>
      )}
    </div>
  );
}
