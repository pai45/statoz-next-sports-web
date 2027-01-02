"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { Lights } from "@/shared/ui";

import styles from "./home-hub-surface.module.css";

/**
 * Home, All Picks and Scoreline share one ground, painted over the whole page. The QUIZ
 * tab stands its podiums in front of its own arena, so it paints that itself.
 */
const lit = /^\/(?:(?:picks|scoreline)\/?)?$/;

export function HomeHubSurface({ children }: { children: ReactNode }) {
  return (
    <div className={styles.surface}>
      {lit.test(usePathname()) ? <Lights /> : null}
      {children}
    </div>
  );
}
