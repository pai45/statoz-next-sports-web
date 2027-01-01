"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import { accentVar } from "@statoz/design-system/web";
import { sportModuleFor, type Sport } from "@/domain/sports";
import { publicAsset } from "@/shared/config";
import styles from "./arena.module.css";

export const sportNames: Record<Sport, string> = { football: "Football", cricket: "Cricket", basketball: "Basketball", tennis: "Tennis", motorsport: "Motorsport" };
export function arenaTheme(sport: Sport): CSSProperties { return { "--arena-accent": accentVar(sportModuleFor(sport).accent) } as CSSProperties; }

/** Where a quiz is played: each has a picture for every sport it runs in. */
export type QuizRoom = "daily-quiz" | "guess-player" | "higher-lower" | "grid" | "connections" | "bingo";

/** The quiz's own room behind the game, or the sport's ground when it has none. */
export function ArenaBackdrop({ sport, room }: { sport: Sport; room?: QuizRoom }) {
  return <div className={styles.backdrop} aria-hidden="true" data-sport={sport} data-room={room}>
    <Image src={publicAsset(room ? `/assets/backgrounds/quiz/${room}-${sport}.svg` : `/assets/backgrounds/hub/${sport}-wide.svg`)} alt="" fill unoptimized sizes="100vw" loading="lazy" className={styles.world} />
    <div className={styles.artVeil} />
  </div>;
}
