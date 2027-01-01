"use client";

import { useSyncExternalStore } from "react";

/**
 * Whether the viewer asked for less motion.
 *
 * The global damper in `globals.css` only neuters CSS animations and
 * transitions — a rAF loop runs straight through it — so anything animated from
 * JavaScript has to ask for itself. The games do, and so does the profile's
 * counting telemetry, which is why the question is answered here rather than
 * inside any one feature.
 */

const reduceMotionQuery = "(prefers-reduced-motion: reduce)";

/*
 * The same wish, made on the site: Account, "Moving lights". It belongs to the
 * device and not to the player. `data-still` on the page is what the damper in
 * globals.css goes by.
 */
const stillKey = "statoz.next.sports-web.still.v1", stillChanged = "statoz:still";

export const isStill = (): boolean => { try { return window.localStorage.getItem(stillKey) === "1"; } catch { return false; } };
export const showStill = (): void => { document.documentElement.toggleAttribute("data-still", isStill()); };
export function keepStill(still: boolean): void {
  try { window.localStorage.setItem(stillKey, still ? "1" : "0"); } catch { /* It lasts as long as nothing asks again. */ }
  showStill();
  window.dispatchEvent(new Event(stillChanged));
}

function subscribe(onChange: () => void): () => void {
  const query = window.matchMedia(reduceMotionQuery);
  query.addEventListener("change", onChange);
  window.addEventListener(stillChanged, onChange);
  return () => { query.removeEventListener("change", onChange); window.removeEventListener(stillChanged, onChange); };
}

export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(reduceMotionQuery).matches || isStill(),
    () => false,
  );
}
