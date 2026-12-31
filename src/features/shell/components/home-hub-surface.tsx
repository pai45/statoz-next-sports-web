"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import styles from "./home-hub-surface.module.css";

/**
 * Home and All Picks share one ground, painted over the whole page. The QUIZ
 * tab stands its podiums in front of its own arena, so it paints that itself.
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
