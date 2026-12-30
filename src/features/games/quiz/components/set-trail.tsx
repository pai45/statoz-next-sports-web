"use client";

import { useEffect, useRef } from "react";

import { ChevronLeftIcon, ChevronRightIcon, StarIcon } from "@statoz/design-system/web";
import { usePrefersReducedMotion } from "@/shared/hooks";

import { questionsPerSet, setCount } from "../constants";
import { setProgressOf, starsFor, visualStateFor } from "../state/ladder";
import type { QuizModeProgress, QuizSetVisualState } from "../types";
import { wavePath, waveY } from "./stage";
import styles from "./knowledge-arena.module.css";

const stops = Array.from({ length: setCount }, (_, index) => ({ x: index * 100 + 50, y: waveY(index) }));
const whole = wavePath(stops);

function describe(set: number, state: QuizSetVisualState, best: number): string {
  if (state === "locked") return `Set ${set}, finish set ${set - 1} first`;
  if (state === "upcoming") return `Set ${set}, coming soon`;
  if (state === "available") return `Set ${set}, new`;
  return `Set ${set}, best ${best} of ${questionsPerSet}, ${starsFor(best)} of 3 stars`;
}

/** A path's fifty sets as one long trail, opened at the chosen set. */
export function SetTrail({ progress, authored, chosen, onChoose }: { progress: QuizModeProgress; authored: number; chosen: number; onChoose: (set: number) => void }) {
  const strip = useRef<HTMLDivElement>(null);
  const settled = useRef(false);
  const reduced = usePrefersReducedMotion();
  const reached = stops.filter((_, index) => index === 0 || setProgressOf(progress, index).completed).length;

  useEffect(() => {
    const element = strip.current;
    const coin = element?.querySelector<HTMLElement>("[aria-pressed='true']");
    if (!element || !coin) return;
    const from = element.getBoundingClientRect();
    const to = coin.getBoundingClientRect();
    element.scrollBy({ left: to.left + to.width / 2 - from.left - from.width / 2, behavior: settled.current && !reduced ? "smooth" : "instant" });
    settled.current = true;
  }, [chosen, progress, reduced]);

  // An arrow only shows while there is more trail its way.
  const ends = () => {
    const element = strip.current;
    element?.parentElement?.toggleAttribute("data-first", element.scrollLeft < 4);
    element?.parentElement?.toggleAttribute("data-last", element.scrollLeft > element.scrollWidth - element.clientWidth - 4);
  };
  useEffect(ends, []);

  const slide = (way: number) => strip.current?.scrollBy({ left: way * strip.current.clientWidth * 0.7, behavior: reduced ? "instant" : "smooth" });
  return (
    <div className={styles.sets}>
      {/* For a mouse; a finger swipes, and the keyboard goes coin by coin. */}
      <button type="button" className={styles.slide} tabIndex={-1} aria-hidden onClick={() => slide(-1)}>
        <ChevronLeftIcon size={26} />
      </button>
      <div ref={strip} className={styles.strip} role="group" aria-label="Sets" onScroll={ends}>
        <div>
          <svg viewBox={`0 0 ${setCount * 100} 100`} preserveAspectRatio="none" aria-hidden>
            <path d={whole} />
            <path d={whole} />
            <path d={wavePath(stops.slice(0, reached))} />
          </svg>
          {stops.map((stop, index) => {
            const set = index + 1;
            const state = visualStateFor(progress, set, authored);
            const { bestCorrect, completed } = setProgressOf(progress, set);
            return (
              <button
                key={set}
                type="button"
                className={styles.coin}
                style={{ left: `${stop.x / setCount}%`, top: `${stop.y}%` }}
                data-state={state}
                aria-pressed={set === chosen}
                aria-label={describe(set, state, bestCorrect)}
                disabled={state === "locked" || state === "upcoming"}
                onClick={() => onChoose(set)}
              >
                <span>{set}</span>
                {completed ? (
                  <i aria-hidden>
                    {[0, 1, 2].map((star) => (
                      <StarIcon key={star} size={13} data-earned={star < starsFor(bestCorrect) || undefined} />
                    ))}
                  </i>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
      <button type="button" className={styles.slide} tabIndex={-1} aria-hidden onClick={() => slide(1)}>
        <ChevronRightIcon size={26} />
      </button>
    </div>
  );
}
