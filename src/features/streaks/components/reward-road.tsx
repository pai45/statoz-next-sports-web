"use client";

import { useState, type CSSProperties } from "react";

import { CheckIcon } from "@statoz/design-system/web";

import { claimLabel, rewardName, rewardStanding, stretchDone, type RewardStop } from "../road";
import { RewardArt } from "./reward-art";
import styles from "./reward-road.module.css";

/**
 * Every reward there is, standing along a road the streak burns its way down.
 * A press on one says what it is; a press on one that is ready takes it.
 */
export function RewardRoad({ stops, streak, claimed, onClaim }: { stops: readonly RewardStop[]; streak: number; /** Just taken, for its small celebration. */ claimed: number | null; onClaim: (days: number) => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const at = (days: number | null) => stops.find(({ milestone }) => milestone.days === days);
  // A reward that is ready is on the main button already, so the line speaks of the one after it.
  const shown = at(picked) ?? at(claimed) ?? stops.find(({ state }) => state === "next") ?? stops[stops.length - 1];

  return (
    <section className={styles.road} aria-label="Rewards">
      <p className={styles.say} role="status" data-state={shown.state}>
        <b>{rewardName(shown.milestone)}</b> {rewardStanding(shown, streak)}
      </p>
      <ol className={styles.stops} style={{ "--count": stops.length } as CSSProperties}>
        {stops.map((stop, index) => {
          const { milestone, state } = stop;
          return (
            <li key={milestone.days} style={{ "--done": stretchDone(index, streak) } as CSSProperties}>
              <button
                type="button"
                className={styles.stop}
                data-state={state}
                data-shown={stop === shown || undefined}
                data-fresh={claimed === milestone.days || undefined}
                aria-label={state === "ready" ? `${claimLabel(milestone)}, the ${milestone.days}-day reward` : `${milestone.days}-day reward: ${rewardName(milestone)}, ${rewardStanding(stop, streak)}`}
                onClick={() => {
                  setPicked(state === "ready" ? null : milestone.days);
                  if (state === "ready") onClaim(milestone.days);
                }}
              >
                <span className={styles.art}><RewardArt milestone={milestone} /></span>
                <span className={styles.coin}><b>{state === "claimed" ? <CheckIcon size={18} aria-hidden /> : milestone.days}</b></span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
