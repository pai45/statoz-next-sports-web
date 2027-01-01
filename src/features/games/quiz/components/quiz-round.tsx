"use client";

import { CloseIcon } from "@statoz/design-system/web";
import { useEffect, useRef, type ReactNode } from "react";
import type { Sport } from "@/domain/sports";
import { ArenaBackdrop, arenaTheme, type QuizRoom } from "./arena-shell";
import arena from "./arena.module.css";
import styles from "./quiz-round.module.css";

export function RoundFrame({ sport, room, title, subtitle, onExit, metrics, children, live = false, exitLabel = "Exit quiz" }: {
  sport: Sport;
  room?: QuizRoom;
  title: string;
  subtitle?: string;
  onExit: () => void;
  exitLabel?: string;
  metrics?: ReactNode;
  children: ReactNode;
  live?: boolean;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!live) heading.current?.focus({ preventScroll: true });
  }, [title, live]);

  return (
    <section className={`${arena.arena} ${styles.frame}`} style={arenaTheme(sport)} data-quiz-round={live || undefined}>
      <ArenaBackdrop sport={sport} room={room} />
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <button type="button" className={styles.exit} aria-label={exitLabel} onClick={onExit}><CloseIcon size={20} aria-hidden /></button>
          <div className={styles.identity}>
            {subtitle && <p>{subtitle}</p>}
            <h1 ref={heading} tabIndex={-1}>{title}</h1>
          </div>
          {metrics && <dl className={styles.metrics}>{metrics}</dl>}
        </div>
      </header>
      {children}
    </section>
  );
}

export function RoundMetric({ label, children, tone }: { label: string; children: ReactNode; tone?: "gold" }) {
  return <div data-tone={tone}><dt>{label}</dt><dd>{children}</dd></div>;
}
