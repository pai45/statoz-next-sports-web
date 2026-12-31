"use client";

import { useCallback, useEffect, useState } from "react";

import { usePrefersReducedMotion } from "@/shared/hooks";

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A tap you can feel: one short pulse for right, two for wrong. Phones only, and not when motion is turned down. */
export function buzz(kind: "hit" | "miss"): void {
  if (typeof navigator.vibrate !== "function" || still()) return;
  navigator.vibrate(kind === "hit" ? 14 : [22, 50, 22]);
}

/**
 * Throws a copy of one element onto another in an arc, both already on screen.
 * The copy is laid over the stage, so nothing under it moves.
 */
export function fly(from: Element | null | undefined, to: Element | null | undefined, ms: number): void {
  const stage = from?.closest("[data-phase]");
  if (!from || !to || !stage || typeof stage.animate !== "function" || still()) return;
  const [start, end, frame] = [from, to, stage].map((element) => element.getBoundingClientRect());
  const copy = from.cloneNode(true) as HTMLElement;
  copy.setAttribute("aria-hidden", "true");
  Object.assign(copy.style, { position: "absolute", zIndex: "5", margin: "0", left: `${start.left - frame.left}px`, top: `${start.top - frame.top}px`, width: `${start.width}px`, height: `${start.height}px`, animation: "none", pointerEvents: "none" });
  stage.append(copy);
  const x = end.left + end.width / 2 - start.left - start.width / 2;
  const y = end.top + end.height / 2 - start.top - start.height / 2;
  copy.animate(
    [
      { transform: "none", easing: "cubic-bezier(.3, 0, .7, 1)" },
      { transform: `translate(${x * 0.45}px, ${Math.min(y * 0.3, 0) - 26}px) rotate(200deg) scale(1.18)`, offset: 0.42, easing: "cubic-bezier(.5, 0, .9, .6)" },
      { transform: `translate(${x}px, ${y}px) rotate(420deg) scale(.86)` },
    ],
    { duration: ms, fill: "forwards" },
  ).finished.finally(() => copy.remove());
}

/**
 * A press that has to be meant: the first arms it, the second does it. It takes
 * the place of a question in a dialog, and forgets itself if left alone.
 */
export function useArmed(act: () => void, ms = 3500): { armed: boolean; press: () => void } {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const id = window.setTimeout(() => setArmed(false), ms);
    return () => window.clearTimeout(id);
  }, [armed, ms]);
  const press = useCallback(() => {
    setArmed(!armed);
    if (armed) act();
  }, [act, armed]);
  return { armed, press };
}

/**
 * A number that is not told straight away: it swings above and below the one
 * it starts from before it lands, so even a gap of one keeps you waiting.
 */
export function useSwing(from: number, to: number, running: boolean, ms: number): number {
  const reduced = usePrefersReducedMotion();
  const [value, setValue] = useState(from);
  useEffect(() => {
    if (!running || reduced) return;
    let frame = 0;
    const started = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - started) / ms);
      const eased = 1 - (1 - t) ** 3;
      setValue(from + (to - from) * eased + Math.sin(t * Math.PI * 3) * 6 * (1 - t) ** 1.4);
      if (t < 1) frame = window.requestAnimationFrame(step);
    };
    frame = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frame);
  }, [from, to, running, reduced, ms]);
  if (!running) return from;
  return reduced ? to : value;
}
