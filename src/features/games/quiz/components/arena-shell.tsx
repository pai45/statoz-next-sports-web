"use client";

import Image from "next/image";
import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from "react";
import { CloseIcon, accentVar } from "@statoz/design-system/web";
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

export function ArenaDialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current!;
    const previous = document.activeElement as HTMLElement | null;
    dialog.showModal();
    return () => { dialog.close(); previous?.focus({ preventScroll: true }); };
  }, []);
  return <dialog ref={ref} className={styles.dialog} aria-labelledby={id} onKeyDown={event => {
    if (event.key !== "Tab") return;
    const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]')).filter(node => node.getClientRects().length > 0);
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }} onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className={styles.dialogBody}>
      <div className={styles.dialogHeading}><h2 id={id}>{title}</h2><button className={styles.iconButton} aria-label={`Close ${title}`} onClick={onClose}><CloseIcon size={22} /></button></div>
      {children}
    </div>
  </dialog>;
}
