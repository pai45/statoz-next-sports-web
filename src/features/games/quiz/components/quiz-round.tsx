"use client";

import { CloseIcon } from "@statoz/design-system/web";
import { useEffect, useRef, type ReactNode } from "react";
import type { Sport } from "@/domain/sports";
import { ArenaBackdrop, arenaTheme } from "./arena-shell";
import arena from "./arena.module.css";
import styles from "./quiz-round.module.css";

export function RoundFrame({ sport, title, subtitle, onExit, children, exitLabel = "Exit quiz" }: {
  sport: Sport;
  title: string;
  subtitle?: string;
  onExit: () => void;
  exitLabel?: string;
  children: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), [title]);

  return (
    <section className={`${arena.arena} ${styles.frame}`} style={arenaTheme(sport)}>
      <ArenaBackdrop sport={sport} />
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <button type="button" className={styles.exit} aria-label={exitLabel} onClick={onExit}><CloseIcon size={20} aria-hidden /></button>
          <div className={styles.identity}>
            {subtitle && <p>{subtitle}</p>}
            <h1 ref={heading} tabIndex={-1}>{title}</h1>
          </div>
        </div>
      </header>
      {children}
    </section>
  );
}
