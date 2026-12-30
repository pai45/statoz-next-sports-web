"use client";

import Image from "next/image";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

import { CheckIcon, ChevronLeftIcon, Monogram } from "@statoz/design-system/web";
import { publicAsset } from "@/shared/config";
import { useKeyboardOpen } from "@/shared/hooks";

import { maxGuesses } from "../constants";
import type { Known, Tile, TileState } from "../engine/compare";
import { portraitPath, type ClueKey, type WhoAreYaSport, type WhoAthlete } from "../engine/pool";
import styles from "./who-are-ya.module.css";

/**
 * The pieces of the one screen every state of the game is drawn on: a dressing
 * room, the mystery card in its lit locker, a plate, and a trail with a coin
 * per guess.
 */

export type Phase = "intro" | "play" | "won" | "lost";

/** While the on-screen keyboard is up, the screen is the part above it, so the search never slides under. */
function useFitAboveKeyboard() {
  const screen = useRef<HTMLDivElement>(null);
  const keyboardOpen = useKeyboardOpen();
  useEffect(() => {
    const viewport = window.visualViewport;
    const element = screen.current;
    if (!keyboardOpen || !viewport || !element) return;
    const fit = () => {
      element.style.setProperty("--visible", `${viewport.height}px`);
      element.style.setProperty("--pan", `${viewport.offsetTop}px`);
    };
    fit();
    viewport.addEventListener("resize", fit);
    viewport.addEventListener("scroll", fit);
    return () => {
      viewport.removeEventListener("resize", fit);
      viewport.removeEventListener("scroll", fit);
      element.style.removeProperty("--visible");
      element.style.removeProperty("--pan");
    };
  }, [keyboardOpen]);
  return screen;
}

export function Screen({ sport, phase, onLeave, leaveLabel, tool, card, over, children }: { sport: WhoAreYaSport; phase: Phase; onLeave: () => void; leaveLabel: string; tool?: ReactNode; card: ReactNode; over?: ReactNode; children: ReactNode }) {
  const screen = useFitAboveKeyboard();
  return (
    <div ref={screen} className={styles.screen} data-phase={phase}>
      <div className={styles.ground} aria-hidden>
        <Image src={publicAsset(`/assets/backgrounds/who-are-ya/${sport}.svg`)} alt="" fill unoptimized sizes="100vw" />
      </div>
      <button type="button" className={styles.back} aria-label={leaveLabel} onClick={onLeave}>
        <ChevronLeftIcon size={34} aria-hidden />
      </button>
      {tool}
      <div className={styles.game}>
        <h1 className={styles.logo}>Who are ya?</h1>
        <div className={styles.stage}>{card}</div>
        {children}
      </div>
      {over}
    </div>
  );
}

/* ---- The mystery card ------------------------------------------------------- */

/** Blur for each guess used, in hundredths of the photo's width: a shape at first, nearly a face by the last. */
const blurSteps = [8.5, 7, 5.8, 4.7, 3.7, 2.8, 2, 1.3];
/** Shirt and flag colours would give a player away early, so colour only comes back halfway. */
const colourFrom = 4;

/** Some pictures are nearly black once blurred. This lifts them in step with the blur, so there is always a shape to look at. */
function liftDark(image: HTMLImageElement) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 8;
  const context = canvas.getContext("2d");
  if (!context) return;
  context.drawImage(image, 0, 0, 8, 8);
  const { data } = context.getImageData(0, 0, 8, 8);
  let light = 0;
  for (let index = 0; index < data.length; index += 4) light += data[index] * 0.21 + data[index + 1] * 0.72 + data[index + 2] * 0.07;
  const mean = light / (data.length / 4) / 255;
  image.style.setProperty("--lift", String(Math.min(0.3, Math.max(0, (0.42 / Math.max(mean, 0.01) - 1) / blurSteps[0]))));
}

export function MysteryCard({ sport, athlete, used, revealed = false }: { sport: WhoAreYaSport; athlete: WhoAthlete; used: number; revealed?: boolean }) {
  const photo = portraitPath(sport, athlete, "photos");
  const step = Math.min(used, blurSteps.length - 1);
  const look = revealed
    ? { "--blur": 0, "--grey": 0 }
    : { "--blur": blurSteps[step], "--grey": step >= colourFrom ? 1 - (step - colourFrom + 1) / (blurSteps.length - colourFrom) : 1 };
  return (
    <div className={styles.card} data-revealed={revealed || undefined} role="img" aria-label={revealed ? athlete.name : "The mystery player, blurred"}>
      <span className={styles.photo}>
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized webp portraits
          <img src={publicAsset(photo)} alt="" draggable={false} style={look as CSSProperties} onLoad={(event) => liftDark(event.currentTarget)} />
        ) : null}
        <span className={styles.mark} aria-hidden data-hidden={revealed || used > 0 || undefined}>
          ?
        </span>
      </span>
    </div>
  );
}

export function Confetti() {
  return (
    <span className={styles.confetti} aria-hidden>
      {Array.from({ length: 22 }, (_, index) => (
        <i key={index} style={{ "--at": index } as CSSProperties} />
      ))}
    </span>
  );
}

/* ---- The plate ---------------------------------------------------------------- */

/** The line to read, between the card and the plate: what the last guess told, or who it was. */
export function Say({ eyebrow, aside, title, display = false, note }: { eyebrow?: ReactNode; aside?: ReactNode; title: string; display?: boolean; note?: ReactNode }) {
  return (
    <div className={styles.say} role="status">
      {eyebrow ? (
        <p className={styles.eyebrow}>
          <span>{eyebrow}</span>
          {aside}
        </p>
      ) : null}
      <h2 key={title} data-display={display || undefined}>
        {title}
      </h2>
      {note ? <p className={styles.note}>{note}</p> : null}
    </div>
  );
}

export function Cta({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <button type="button" className={styles.cta} onClick={onPress}>
      <strong>{title}</strong>
      <Chase />
    </button>
  );
}

/** The arrows that run along the main button. */
export function Chase() {
  return (
    <svg className={styles.chase} width="42" height="20" viewBox="0 0 42 20" fill="none" stroke="currentColor" strokeWidth="3.6" aria-hidden>
      <path d="M4 3l7 7-7 7" />
      <path d="M17 3l7 7-7 7" />
      <path d="M30 3l7 7-7 7" />
    </svg>
  );
}

/** A player's face in the border every one of them wears. `size` counts the border in. */
export function Avatar({ sport, athlete, size = 28 }: { sport: WhoAreYaSport; athlete: WhoAthlete; size?: number }) {
  const thumb = portraitPath(sport, athlete, "thumbs");
  return (
    <span className={styles.avatar} style={{ "--face-size": `${size}px` } as CSSProperties} aria-hidden>
      {thumb ? (
        // eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized webp portraits
        <img src={publicAsset(thumb)} alt="" width={size} height={size} />
      ) : (
        <Monogram name={athlete.name} accent="var(--ds-color-accent-cyan)" size={size} />
      )}
    </span>
  );
}

/* ---- Clues ---------------------------------------------------------------------- */

const glyphs: Record<ClueKey, ReactNode> = {
  country: <path d="M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16ZM4.3 12h15.4M12 4c2.6 2.2 3.9 4.9 3.9 8s-1.3 5.8-3.9 8c-2.6-2.2-3.9-4.9-3.9-8S9.4 6.2 12 4Z" />,
  team: <path d="M12 3.5 5 6v5.5c0 4.3 2.9 7.3 7 9 4.1-1.7 7-4.7 7-9V6ZM12 3.5v17M5 11h14" />,
  position: <path d="M4 5.5h16v13H4ZM12 5.5v13M12 9.3a2.7 2.7 0 1 0 0 5.4 2.7 2.7 0 0 0 0-5.4ZM4 9h3v6H4M20 9h-3v6h3" />,
  bats: <path d="m13.5 5.5 5 5L10 19l-5-5ZM16 8l4.5-4.5M5 19.5h.01" />,
  age: <path d="M5 6.5h14v13H5ZM5 10.8h14M9 4v4M15 4v4M9 14.8h6" />,
  height: <path d="M12 3.5v17M8.5 7 12 3.5 15.5 7M8.5 17l3.5 3.5 3.5-3.5" />,
  number: <path d="M8.5 4 4 6.5l1.8 4L8 9.7V20h8V9.7l2.2.8 1.8-4L15.5 4c-.6 1.6-1.9 2.4-3.5 2.4S9.1 5.6 8.5 4Z" />,
};

/** Where the longest names may break when a phone's column is too narrow for them. */
const breaks: [string, string][] = [
  ["Championship", "Champion\u00adship"],
  ["Middlesbrough", "Middles\u00adbrough"],
  ["Southampton", "South\u00adampton"],
  ["Bournemouth", "Bourne\u00admouth"],
  ["Panathinaikos", "Panathi\u00adnaikos"],
  ["Internacional", "Interna\u00adcional"],
  ["–", "–\u200b"],
];

/** A clue's value, set as large as its longest word allows in the column. */
function Value({ children }: { children: string }) {
  const text = breaks.reduce((value, [word, broken]) => value.replace(word, broken), children);
  const longest = Math.max(...text.split(/[\s\u00ad\u200b]|(?<=-)/).map((word) => word.length));
  return (
    <span className={styles.value} style={{ "--longest": longest } as CSSProperties}>
      {text}
    </span>
  );
}

/** What the guesses add up to: one slot per clue, lit as it becomes known. */
export function Clues({ known, label = "What you know about the mystery player" }: { known: readonly Known[]; label?: string }) {
  return (
    <dl className={styles.clues} aria-label={label}>
      {known.map((clue) => (
        <div key={clue.key} data-state={clue.state ?? undefined}>
          <dt>
            <svg viewBox="0 0 24 24" aria-hidden>
              {glyphs[clue.key]}
            </svg>
            {clue.label}
          </dt>
          {/* Keyed by value, so a slot pops when it learns something. */}
          <dd key={clue.value ?? "open"}>{clue.value ? <Value>{clue.value}</Value> : <span aria-label="not known yet">?</span>}</dd>
          {clue.state === "hit" ? (
            <i>
              <CheckIcon size={11} aria-label="certain" />
            </i>
          ) : null}
        </div>
      ))}
    </dl>
  );
}

export type GuessRow = { guess: WhoAthlete; tiles: Tile[] };

const verdicts: Record<TileState, string> = { hit: "match", near: "close", miss: "no match" };

/** One guess: who it was, and a tile under each clue. */
export function GuessLine({ sport, row, aside }: { sport: WhoAreYaSport; row: GuessRow; aside?: ReactNode }) {
  return (
    <div className={styles.guess}>
      <p>
        <Avatar sport={sport} athlete={row.guess} size={26} />
        {row.guess.name}
        {aside}
      </p>
      <ul key={row.guess.id} aria-label={`Clues from ${row.guess.name}`}>
        {row.tiles.map((tile, index) => {
          const direction = tile.hint ? `, the mystery player’s is ${tile.arrow === "up" ? "higher" : "lower"}` : "";
          return (
            <li key={tile.key} data-state={tile.state} style={{ "--i": index } as CSSProperties} aria-label={`${tile.label} ${tile.value}: ${verdicts[tile.state]}${direction}`}>
              <Value>{tile.value}</Value>
              {tile.hint ? (
                <small>
                  {tile.arrow === "up" ? "↑" : "↓"} {tile.hint}
                </small>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** What the three colours mean, in three words. */
export function ColourKey() {
  return (
    <span className={styles.key} aria-hidden>
      <i data-state="hit">Match</i>
      <i data-state="near">Close</i>
      <i data-state="miss">No match</i>
    </span>
  );
}

/* ---- The trail -------------------------------------------------------------------- */

/** Coins sit on a wave from edge to edge, drawn in a 1000 x 100 box stretched to fit. */
const stops = Array.from({ length: maxGuesses }, (_, index) => ({ x: (index * 1000) / (maxGuesses - 1), y: index % 2 ? 62 : 36 }));
const line = (points: typeof stops) =>
  points
    .map((point, index) => {
      if (index === 0) return `M${point.x} ${point.y}`;
      const from = points[index - 1];
      const half = (point.x - from.x) / 2;
      return `C${from.x + half} ${from.y} ${from.x + half} ${point.y} ${point.x} ${point.y}`;
    })
    .join("");

/** Eight guesses as eight coins. A used one carries the player guessed, and opens their clues again. */
export function GuessTrail({ sport, rows, mysteryId, over, shown, onShow, onNext }: { sport: WhoAreYaSport; rows: readonly GuessRow[]; mysteryId: string; over: boolean; shown: number | null; onShow: (index: number) => void; onNext: () => void }) {
  return (
    <nav className={styles.trail} aria-label={`Guesses, ${rows.length} of ${maxGuesses} used`}>
      <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden>
        <path d={line(stops)} />
        <path d={line(stops)} />
        <path d={line(stops.slice(0, over ? rows.length : rows.length + 1))} />
      </svg>
      {stops.map((stop, index) => {
        const row = rows[index];
        const next = !over && index === rows.length;
        return (
          <button
            key={index}
            type="button"
            className={styles.coin}
            style={{ left: `${stop.x / 10}%`, top: `${stop.y}%` }}
            data-state={row ? (row.guess.id === mysteryId ? "solved" : "used") : next ? "next" : "open"}
            aria-current={row && shown === index ? "step" : undefined}
            aria-label={row ? `Guess ${index + 1}, ${row.guess.name}` : next ? `Guess ${index + 1}, choose a player` : `Guess ${index + 1}, not used yet`}
            disabled={!row && !next}
            onClick={() => (row ? onShow(index) : onNext())}
          >
            <span>{row ? <Avatar sport={sport} athlete={row.guess} size={40} /> : index + 1}</span>
          </button>
        );
      })}
    </nav>
  );
}
