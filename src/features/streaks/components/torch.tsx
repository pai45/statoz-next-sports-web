import type { ReactNode } from "react";

import stage from "@/features/games/shared/stage/stage.module.css";

import type { Fire } from "../fire";
import { StreakFlame, type FlameMoment } from "./streak-flame";
import styles from "./torch.module.css";

/**
 * The one lit thing on a streak screen: a torch, on a board that
 * says how long it has burned and which days fed it. The fire is the state of
 * the streak, so nothing else has to say it.
 */
export function Torch({ fire, moment, heading, onLight, children }: { fire: Fire; moment?: FlameMoment; heading: ReactNode; onLight?: (strength: number) => void; children?: ReactNode }) {
  return (
    <section className={styles.torch} data-fire={fire}>
      <StreakFlame fire={fire} moment={moment} onLight={onLight} />
      <div className={`${stage.plate} ${styles.plate}`}>
        {heading}
        {children}
      </div>
    </section>
  );
}

/** The number, in the size it deserves, and what it counts. */
export function Count({ days, children }: { days: number; children?: ReactNode }) {
  return (
    <h1 className={styles.count}>
      <strong className={stage.score}>{children ?? days}</strong>
      <span>day streak</span>
    </h1>
  );
}
