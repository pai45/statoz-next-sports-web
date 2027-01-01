"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";

import { accentVar, LockIcon, StarIcon } from "@statoz/design-system/web";
import { useAuthSession, useRequireAuth } from "@/features/auth";
import { gameRegistry, sportForGame } from "@/mocks/games";

import { GameScene } from "../components/game-scenes";
import type { DailyCardStatus } from "../daily/daily-status";
import { sportNames } from "../daily/share";
import type { GameId } from "../types";
import styles from "./hub.module.css";
import { quizName, tallyOf } from "./rows";

export type PodiumProps = {
  game: GameId;
  status: DailyCardStatus;
  /** The name under the coin. */
  title: string;
  /** Set as the game's logo rather than a plain name. */
  logo?: boolean;
  sub?: string;
  /** Knowledge Arena only: the stars earned so far. */
  stars?: number;
  /** Chooses the quiz instead of opening it. */
  onPick?: () => void;
};

/**
 * A quiz on its podium, in its own light. Matches has tickets, Quiz has a
 * stage: no frame around the art, and one coin on the front that says where
 * you stand. All of it is the way in.
 */
export function Podium({ game, status, title, logo = false, sub, stars = 0, onPick }: PodiumProps) {
  const entry = gameRegistry[game];
  const session = useAuthSession();
  const requireAuth = useRequireAuth();
  const [lit, setLit] = useState(false);
  const locked = !entry.guestPlayable && session.status === "guest";
  // Where it is chosen rather than opened, it may stand for another quiz than its own.
  const name = onPick ? title : quizName(game);
  const standing = locked
    ? "Log in to play"
    : status.state === "done"
      ? `Done today, ${status.label.toLowerCase()}`
      : status.state === "in-progress"
        ? `Keep playing, ${status.label.toLowerCase()}`
        : stars > 0
          ? `${stars} ${stars === 1 ? "star" : "stars"}`
          : "Play";

  const shared = {
    className: styles.podium,
    style: { "--game": accentVar(entry.accent) } as CSSProperties,
    "data-done": status.state === "done" || undefined,
    "aria-label": `${name}, ${sportNames[sportForGame(game)].toLowerCase()}. ${standing}`,
    onPointerEnter: (event: React.PointerEvent) => setLit(event.pointerType === "mouse"),
    onPointerLeave: () => setLit(false),
    onFocus: () => setLit(true),
    onBlur: () => setLit(false),
  };
  const body = (
    <>
      <span className={styles.spot}>
        <span className={styles.art}>
          <GameScene game={game} animate={lit} />
        </span>
      </span>
      <Coin status={status} locked={locked} stars={stars} />
      <span className={logo ? styles.logo : styles.name}>{title}</span>
      {sub ? <span className={styles.sub}>{sub}</span> : null}
    </>
  );

  if (locked) {
    return (
      <button type="button" {...shared} onClick={() => requireAuth({ intent: `play ${name}`, returnTo: entry.href })}>
        {body}
      </button>
    );
  }
  if (onPick) return <button type="button" {...shared} onClick={onPick}>{body}</button>;
  return (
    <Link href={entry.href} {...shared}>
      {body}
    </Link>
  );
}

/** New: a coin to press. Half played: a ring as far round as you are. Done: a tick. */
function Coin({ status, locked, stars }: { status: DailyCardStatus; locked: boolean; stars: number }) {
  const tally = tallyOf(status);
  return (
    <span className={styles.coin} data-state={status.state} style={tally ? ({ "--turn": `${(tally.count / tally.of) * 360}deg` } as CSSProperties) : undefined}>
      <i>
        {locked ? <LockIcon size={18} /> : (
          <svg viewBox="0 0 24 24">{status.state === "done" ? <path d="m6 12.5 4 4 8-9" /> : <path d="M8.5 5.5v13l10.5-6.5Z" />}</svg>
        )}
      </i>
      {tally ? <b>{tally.count}/{tally.of}</b> : stars > 0 && !locked ? <b><StarIcon size={18} />{stars}</b> : null}
    </span>
  );
}
