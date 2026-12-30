"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import styles from "./home-hub-surface.module.css";

/**
 * Home and All Picks share one ground, painted over the whole page. The QUIZ
 * tab paints its sport worlds inside its own spotlight and covers, so a second
 * world behind the page would only compete with them.
 */
const lit = /^\/(?:picks\/?)?$/;

export function HomeHubSurface({ children }: { children: ReactNode }) {
  return (
    <div className={styles.surface}>
      {lit.test(usePathname()) ? <div className={`${styles.background} ${styles.lights}`} /> : null}
      {children}
    </div>
  );
}
