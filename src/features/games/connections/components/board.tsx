"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

import { CheckIcon, Glyph } from "@statoz/design-system/web";
import { usePrefersReducedMotion } from "@/shared/hooks";

import { clubKits } from "../../shared/data/club-kits";
import { Crest, SquareName, clubName } from "../../shared/stage/club-board";
import { Burst } from "../../shared/stage/stage";
import { closest, playerName, type ConnectionGroup, type ConnectionsPuzzle, type Progress } from "../engine/connections";
import styles from "./football-connections.module.css";

const clubOf = ({ clubId, label }: ConnectionGroup) => ({ id: clubId, label });
export const nameOf = (group: ConnectionGroup) => clubName(clubOf(group));

const [white, black] = ["#ffffff", "#15161a"];
/** What a card is lit in when its shirt has no colour of its own, or nobody found it. */
const unlit = "#5b6a86";

/** A club's card: its shirt and sleeves behind the crest, and the colour the rest of it glows in. */
function kitOf(clubId: string, missed: boolean): CSSProperties {
  const [shirt, sleeves] = missed ? [unlit, unlit] : (clubKits[clubId] ?? [white, white]);
  const glow = [shirt, sleeves].find((colour) => colour !== white && colour !== black) ?? unlit;
  return { "--shirt": shirt, "--sleeves": sleeves, "--glow": glow } as CSSProperties;
}

/** A name on two lines, the part a player is known by on the second. */
function nameLines(name: string): [string, string] {
  const first = name.indexOf(" ") + 1, hyphen = name.indexOf("-", first) + 1;
  const at = name.length - first > 13 && hyphen > 0 ? hyphen : first;
  return [name.slice(0, at), name.slice(at)];
}
/** How much room four names need side by side, in letters, so they are as large as the card lets them be. */
const lettersIn = (names: readonly string[]) => names.reduce((sum, name) => { const [first, last] = nameLines(name); return sum + Math.max(first.length * 0.8, last.length, 4); }, 0);

/** How near a wrong four came. */
export function nearLine(puzzle: ConnectionsPuzzle, picks: readonly string[], aim?: string): string {
  const { group, count } = closest(puzzle, picks, aim);
  return count > 1 ? `${count} of 4 played for ${nameOf(group)}` : "All from different clubs";
}

/* ---- The clubs ------------------------------------------------------------------- */

/** The clubs on their string above the board. The one being looked for is lit, and a tap on another looks for that one. */
export function Clubs({ puzzle, progress, aim, onAim }: { puzzle: ConnectionsPuzzle; progress: Progress; aim?: string; onAim?: (clubId: string) => void }) {
  return (
    <ol className={styles.clubs} style={{ "--clubs": puzzle.groups.length } as CSSProperties} aria-label="The clubs" data-clubs>
      <svg viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden>
        <path d="M0 22Q200 86 400 22" />
      </svg>
      {puzzle.groups.map((group) => {
        const revealed = progress.revealed.includes(group.clubId), done = progress.solved.includes(group.clubId);
        const face = (
          <>
            <span><Crest club={clubOf(group)} /></span>
            {done ? <Mark revealed={revealed} /> : null}
            <small>{nameOf(group)}{done ? <span className="sr-only">{revealed ? ", revealed" : ", found"}</span> : null}</small>
          </>
        );
        return (
          <li key={group.clubId} data-club={group.clubId} data-state={revealed ? "revealed" : done ? "found" : "open"} data-aim={aim === group.clubId || undefined}>
            {done || !onAim ? <div>{face}</div> : <button type="button" aria-pressed={aim === group.clubId} onClick={() => onAim(group.clubId)}>{face}</button>}
          </li>
        );
      })}
    </ol>
  );
}

/** On the corner of a crest: you found these, or you were shown them. */
function Mark({ revealed }: { revealed: boolean }) {
  return <i className={styles.mark} data-revealed={revealed || undefined} aria-hidden>{revealed ? <Glyph name="visibility" size={14} /> : <CheckIcon size={14} />}</i>;
}

/* ---- The board --------------------------------------------------------------------- */

const pinAt = 8;

type Point = { x: number; y: number };
const apart = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);

/** The picked players in the order that takes the least string, so it runs across as few names as it can. */
function leastString(picks: readonly string[], pinOf: (id: string) => Point): readonly string[] {
  const orders = (ids: readonly string[]): string[][] => (ids.length < 2 ? [[...ids]] : ids.flatMap((id) => orders(ids.filter((other) => other !== id)).map((rest) => [id, ...rest])));
  const length = (order: readonly string[]) => order.slice(1).reduce((sum, id, index) => sum + apart(pinOf(order[index]), pinOf(id)), 0);
  return orders(picks).reduce((best, order) => (length(order) < length(best) - 1 ? order : best));
}

export type FoundGroup = { group: ConnectionGroup; missed?: boolean; revealed?: boolean; fresh?: boolean };

/**
 * The players, four to a row. Four that belong together leave as one card in
 * their club's shirt, tied to its crest by the string, so the board keeps its size from the first pick to the
 * look back. A string ties the picked ones together; it runs behind the names.
 */
export function Board({ lines, found, tiles = [], picks = [], string = "loose", shake = 0, stopped = false, onTile, looked, marked, onName }: {
  lines: number;
  found: readonly FoundGroup[];
  tiles?: readonly string[];
  picks?: readonly string[];
  /** Tied: these four belong together. Cut: they have come off the wall. */
  string?: "loose" | "tied" | "cut";
  /** A new number shakes the picked ones again. */
  shake?: number;
  stopped?: boolean;
  onTile?: (id: string) => void;
  /** A name being looked at, and names to pick out. Only for a board that is over. */
  looked?: string | null;
  marked?: readonly string[] | null;
  onName?: (id: string) => void;
}) {
  const board = useRef<HTMLDivElement>(null);
  const size = useSize(board);
  useGlide(board, tiles);

  const gap = 6;
  const wide = (size.width - 3 * gap) / 4;
  const tall = (size.height - (lines - 1) * gap) / lines;
  const pinOf = (id: string): Point => { const at = found.length * 4 + tiles.indexOf(id); return { x: (at % 4) * (wide + gap) + wide / 2, y: Math.floor(at / 4) * (tall + gap) + pinAt }; };

  const tied = leastString(picks, pinOf);

  return (
    <div className={styles.hold} style={{ "--lines": lines } as CSSProperties} data-board data-left>
      <div ref={board} className={styles.board} role="group" aria-label="Players" data-string={string}>
        {found.map(({ group, missed = false, revealed = false, fresh = false }) => (
          <div key={group.clubId} className={styles.found} style={{ ...kitOf(group.clubId, missed), "--letters": lettersIn(group.playerIds.map(playerName)) } as CSSProperties} data-state={missed ? "missed" : revealed ? "revealed" : "found"} data-fresh={fresh || undefined}>
            <span className={styles.badge}><Crest club={clubOf(group)} /></span>
            <p>
              <strong>{nameOf(group)}</strong>
              {revealed ? <Mark revealed /> : null}
              {missed || revealed ? <span className="sr-only">{missed ? ", not found" : ", revealed"}</span> : null}
            </p>
            <ul>
              {group.playerIds.map((id, at) => {
                const [first, last] = nameLines(playerName(id)), name = <>{first ? <small>{first}</small> : null}{last}</>;
                return (
                  <li key={id} style={{ "--step": at } as CSSProperties}>
                    <svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden><path d={`M0 10Q28 10 50 0${at < 3 ? "Q72 10 100 10" : ""}`} /></svg>
                    {onName ? (
                      <button type="button" aria-pressed={looked === id} data-dim={(marked && !marked.includes(id)) || undefined} data-marked={marked?.includes(id) || undefined} onClick={() => onName(id)}>{name}</button>
                    ) : (
                      <span>{name}</span>
                    )}
                  </li>
                );
              })}
            </ul>
            {fresh && !revealed ? <Burst /> : null}
          </div>
        ))}
        {tiles.map((id, at) => {
          const picked = picks.includes(id);
          return (
            <button key={id} type="button" className={styles.tile} style={{ "--step": Math.floor(at / 4) + (at % 4) } as CSSProperties} data-player={id} aria-pressed={picked} disabled={stopped} onClick={() => onTile?.(id)}>
              <span key={picked ? shake : 0} className={styles.face} data-shake={(picked && shake > 0) || undefined}>
                <SquareName>{playerName(id)}</SquareName>
              </span>
              {picked ? <i className={styles.pin} aria-hidden /> : null}
            </button>
          );
        })}
        {size.width > 0 && string !== "cut" ? (
          <svg className={styles.string} viewBox={`0 0 ${size.width} ${size.height}`} aria-hidden>
            {tied.slice(1).map((id, index) => {
              const [a, b] = [pinOf(tied[index]), pinOf(id)];
              const sag = string === "tied" ? 0 : Math.min(18, apart(a, b) * 0.1);
              return <path key={[tied[index], id].sort().join()} pathLength={1} d={`M${a.x} ${a.y}Q${(a.x + b.x) / 2} ${(a.y + b.y) / 2 + sag} ${b.x} ${b.y}`} />;
            })}
          </svg>
        ) : null}
      </div>
    </div>
  );
}

function useSize(element: React.RefObject<HTMLElement | null>): { width: number; height: number } {
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    if (!element.current) return;
    const watch = new ResizeObserver(([{ contentRect }]) => setSize({ width: contentRect.width, height: contentRect.height }));
    watch.observe(element.current);
    return () => watch.disconnect();
  }, [element]);
  return size;
}

/** Players slide to their new places when the order changes. */
function useGlide(board: React.RefObject<HTMLElement | null>, tiles: readonly string[]) {
  const reduced = usePrefersReducedMotion();
  const order = tiles.join();
  const before = useRef({ order: "", places: new Map<string, { x: number; y: number }>() });
  useLayoutEffect(() => {
    const places = new Map<string, { x: number; y: number }>();
    // A tile put elsewhere in the page would be dealt again, so dealing stops at the first move.
    if (before.current.order && before.current.order !== order) board.current?.setAttribute("data-dealt", "");
    for (const tile of board.current?.querySelectorAll<HTMLElement>("[data-player]") ?? []) {
      const id = tile.dataset.player!, now = { x: tile.offsetLeft, y: tile.offsetTop }, was = before.current.places.get(id);
      places.set(id, now);
      if (reduced || !was || before.current.order === order || (was.x === now.x && was.y === now.y)) continue;
      tile.animate([{ transform: `translate(${was.x - now.x}px, ${was.y - now.y}px)` }, { transform: "none" }], { duration: 400, easing: "cubic-bezier(.3, 1.2, .4, 1)" });
    }
    before.current = { order, places };
  });
}
