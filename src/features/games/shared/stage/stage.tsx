"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

import { BoltIcon, CheckIcon, ChevronLeftIcon, CloseIcon, StarIcon, TrophyIcon } from "@statoz/design-system/web";
import type { Sport } from "@/domain/sports";
import { publicAsset } from "@/shared/config";
import { useCountUp, useKeyboardOpen } from "@/shared/hooks";
import { formatInt } from "@/shared/utils";

import type { QuizRoom } from "../../quiz/components/arena-shell";
import type { GameId } from "../../types";
import { GameLandingAd } from "../components/game-landing-ad";
import styles from "./stage.module.css";

/**
 * The stage a daily game is played on, from its start to its result: the game's
 * own room, one thing in the light, one place to press, and a trail of coins
 * along the floor that is the score and, afterwards, the way back through it.
 * The same grammar as Knowledge Arena and Who Are Ya.
 */

export type Phase = "start" | "play" | "result";

/** While the on-screen keyboard is up, the stage is the part above it, so a search never slides under. */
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

export type StageProps = {
  sport: Sport;
  room: QuizRoom;
  /** The game's colour, which its name and its lights are in. */
  tone: string;
  phase: Phase;
  /** Along the top, once the start screen has said it large. */
  title: string;
  onBack: () => void;
  backLabel: string;
  /** Beside the arrow, when leaving loses something and has to be pressed twice. */
  warning?: string | null;
  tool?: ReactNode;
  children: ReactNode;
};

export function Stage({ sport, room, tone, phase, title, onBack, backLabel, warning, tool, children }: StageProps) {
  const screen = useFitAboveKeyboard();
  return (
    <div ref={screen} className={styles.stage} data-phase={phase} data-room={room} style={{ "--tone": tone } as CSSProperties}>
      <div className={styles.ground} aria-hidden>
        <Image src={publicAsset(`/assets/backgrounds/quiz/${room}-${sport}.svg`)} alt="" fill unoptimized sizes="100vw" />
      </div>
      <button type="button" className={styles.back} aria-label={warning ?? backLabel} data-armed={warning ? true : undefined} onClick={onBack}>
        <ChevronLeftIcon size={34} aria-hidden />
      </button>
      {warning ? <p className={styles.warning} role="status">{warning}</p> : tool}
      <div className={styles.game}>
        {phase === "start" ? null : <h1 className={styles.title}>{title}</h1>}
        {children}
      </div>
    </div>
  );
}

/** A trophy opposite the back arrow: the way to the game's leaderboard. */
export function LeaderboardTool({ sport, game }: { sport: Sport; game: GameId }) {
  return (
    <Link href={`/leaderboard?type=games&sport=${sport}&mode=${game}`} className={styles.tool} aria-label="Leaderboard">
      <TrophyIcon size={25} aria-hidden />
    </Link>
  );
}

/** A button opposite the back arrow, such as the way back to the practice. */
export function Tool({ label, onPress, children }: { label?: string; onPress: () => void; children: ReactNode }) {
  return (
    <button type="button" className={styles.tool} aria-label={label} onClick={onPress}>
      {children}
    </button>
  );
}

/** The way in: the name, one line, one button. Under it, anything else there is to open. */
export function Start({ name, line, action = "Play", onPlay, children }: { name: readonly [string, string]; line: ReactNode; action?: string; onPlay: () => void; children?: ReactNode }) {
  return (
    <>
      <div className={styles.start}>
        <h1 className={styles.logo}>
          <span>{name[0]}</span> <span>{name[1]}</span>
        </h1>
        <p className={styles.line}>{line}</p>
        <Cta title={action} onPress={onPlay} />
        {children ? <div className={styles.ways}>{children}</div> : null}
      </div>
      <GameLandingAd />
    </>
  );
}

/* ---- What is pressed ------------------------------------------------------------- */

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

type CtaProps = {
  title: ReactNode;
  note?: ReactNode;
  /** What a press costs. A button that spends coins is gold, and no other button is. */
  price?: number;
  /** What it cost before an offer, struck through beside the price. */
  was?: number;
  disabled?: boolean;
} & ({ onPress: () => void; href?: undefined } | { href: string; onPress?: undefined });

/** Two chevrons, pointing up. */
export function Climb({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" aria-hidden>
      <path d="m5 12 7-7 7 7M5 20l7-7 7 7" />
    </svg>
  );
}

/** The one main button. With an address it takes this screen's place, so Back still leads out of the games. */
export function Cta({ title, note, price, was, disabled = false, onPress, href }: CtaProps) {
  const pays = price === undefined ? undefined : true;
  const body = (
    <>
      {pays ? <i className={styles.gild} aria-hidden /> : null}
      <span>
        <strong>{title}</strong>
        {note ? <small>{note}</small> : null}
      </span>
      {pays ? (
        <b className={styles.cost}>
          {/* eslint-disable-next-line @next/next/no-img-element -- static export, a small local icon */}
          <img src={publicAsset("/assets/oz-coins/on-gold.webp")} alt="" width={36} height={36} />
          {was ? <s aria-label={`${formatInt(was)} before`}>{formatInt(was)}</s> : null}
          {formatInt(price!)}
          <span className="sr-only"> coins</span>
        </b>
      ) : null}
      <Chase />
    </>
  );
  return href === undefined ? (
    <button type="button" className={styles.cta} data-pay={pays} disabled={disabled} onClick={onPress}>
      {body}
    </button>
  ) : (
    <Link href={href} replace className={styles.cta} data-pay={pays}>
      {body}
    </Link>
  );
}

/** Words to press, for everything that is not the main thing. */
export function Quiet({ children, onPress, href, armed = false }: { children: ReactNode; onPress?: () => void; href?: string; armed?: boolean }) {
  return href === undefined ? (
    <button type="button" className={styles.quiet} data-armed={armed || undefined} onClick={onPress}>
      {children}
    </button>
  ) : (
    <Link href={href} className={styles.quiet}>
      {children}
    </Link>
  );
}

/** A row of quiet words. `gone` keeps their place, so nothing moves when they come or go. */
export function Ways({ gone = false, children }: { gone?: boolean; children: ReactNode }) {
  return <div className={styles.ways} data-gone={gone || undefined}>{children}</div>;
}

/** Oz, as a price or a purse. */
export function Oz({ amount }: { amount: number }) {
  return (
    <span className={styles.oz}>
      {/* eslint-disable-next-line @next/next/no-img-element -- static export, a small local icon */}
      <img src={publicAsset("/assets/icons/oz_coins.svg")} alt="" width={17} height={17} />
      {amount}
      <span className="sr-only"> Oz</span>
    </span>
  );
}

/* ---- What is said ------------------------------------------------------------------ */

export type Tone = "hit" | "miss";

/** The line to read. It keeps its height when it changes, so nothing around it moves; a new `id` brings the new words in. */
export function Say({ children, note, tone, id }: { children: ReactNode; note?: ReactNode; tone?: Tone; id?: string | number }) {
  return (
    <div className={styles.say} data-tone={tone} role="status">
      <p key={id}>{children}</p>
      {note ? <small>{note}</small> : null}
    </div>
  );
}

/** The lit board a result is read from. */
export function Plate({ gold = false, compact = false, children }: { gold?: boolean; compact?: boolean; children: ReactNode }) {
  return (
    <section className={styles.plate} data-gold={gold || undefined} data-compact={compact || undefined} aria-label="Result">
      {children}
    </section>
  );
}

export function Score({ value, of, label, format }: { value: number; of?: number; label: string; format?: (value: number) => string }) {
  const shown = useCountUp(value);
  return (
    <p className={styles.score}>
      <span className="sr-only">{label}</span>
      <span aria-hidden>
        {format ? format(shown) : shown}
        {of === undefined ? null : <small>/{of}</small>}
      </span>
    </p>
  );
}

/** What the day paid. It counts up when it was just earned. */
export function Earned({ xp, fresh = true }: { xp: number; fresh?: boolean }) {
  const counted = useCountUp(fresh ? xp : undefined, 900);
  if (xp <= 0) return null;
  return (
    <p className={styles.earned}>
      <BoltIcon size={16} aria-hidden />
      <span className="sr-only">{`Earned ${xp} XP`}</span>
      <span aria-hidden>+{fresh ? counted : xp} XP</span>
    </p>
  );
}

/* ---- The trail ------------------------------------------------------------------------ */

export type TrailCoin = {
  state: "open" | "now" | "hit" | "miss" | "goal";
  /** Read out. */
  label: string;
  /** In place of the number, tick or cross. */
  face?: ReactNode;
  /** Opens what happened there. */
  onPress?: () => void;
};

/** Coins sit on a wave from edge to edge, drawn in a 1000 x 100 box stretched to fit. */
const stopAt = (index: number, count: number) => ({ x: count > 1 ? (index * 1000) / (count - 1) : 500, y: index % 2 ? 62 : 36 });

const wave = (stops: readonly { x: number; y: number }[]) =>
  stops
    .map((point, index) => {
      if (index === 0) return `M${point.x} ${point.y}`;
      const from = stops[index - 1];
      const half = (point.x - from.x) / 2;
      return `C${from.x + half} ${from.y} ${from.x + half} ${point.y} ${point.x} ${point.y}`;
    })
    .join("");

/**
 * The game as coins. The line is lit up to `reach`; `wait` fills it on to the
 * next coin while the game holds. `shown` is the coin being looked back at.
 */
export function Trail({ label, coins, reach, wait, shown }: { label: string; coins: readonly TrailCoin[]; reach: number; wait?: number | null; shown?: number | null }) {
  const stops = coins.map((_, index) => stopAt(index, coins.length));
  const next = stops[reach + 1];
  return (
    <nav className={styles.trail} aria-label={label} style={{ "--coins": coins.length } as CSSProperties}>
      <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden>
        <path d={wave(stops)} />
        <path d={wave(stops)} />
        <path d={wave(stops.slice(0, reach + 1))} />
      </svg>
      {wait && next ? (
        <svg key={reach} className={styles.wait} viewBox="0 0 1000 100" preserveAspectRatio="none" style={{ "--from": `${stops[reach].x / 10}%`, "--to": `${next.x / 10}%`, "--ms": `${wait}ms` } as CSSProperties} aria-hidden>
          <path d={wave(stops)} />
        </svg>
      ) : null}
      {coins.map((coin, index) => (
        <button
          key={index}
          type="button"
          className={styles.coin}
          style={{ left: `${stops[index].x / 10}%`, top: `${stops[index].y}%`, "--i": index } as CSSProperties}
          data-state={coin.state}
          data-face={coin.face ? true : undefined}
          aria-current={shown === index || (shown === undefined && coin.state === "now") ? "step" : undefined}
          aria-label={coin.label}
          disabled={!coin.onPress}
          onClick={coin.onPress}
        >
          <span key={coin.state}>{coin.face ?? (coin.state === "goal" ? <StarIcon size={18} aria-hidden /> : coin.state === "hit" ? <CheckIcon size={18} aria-hidden /> : coin.state === "miss" ? <CloseIcon size={18} aria-hidden /> : index + 1)}</span>
        </button>
      ))}
    </nav>
  );
}

/* ---- Effects ------------------------------------------------------------------------------ */

export function Confetti() {
  return (
    <span className={styles.confetti} aria-hidden>
      {Array.from({ length: 22 }, (_, index) => (
        <i key={index} style={{ "--at": index } as CSSProperties} />
      ))}
    </span>
  );
}

/** Sparks thrown from the middle of whatever this is put in. */
export function Burst() {
  return (
    <span className={styles.burst} aria-hidden>
      {Array.from({ length: 12 }, (_, index) => (
        <i key={index} style={{ "--at": index } as CSSProperties} />
      ))}
    </span>
  );
}
