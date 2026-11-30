"use client";
import { useEffect, useRef } from "react";

/** Keeps the answer reveal paused while the exit dialog or another tab is open. */
export function useStageTimer(stage: string, duration: number | null, paused: boolean, onDone: () => void) {
  const clock = useRef({ stage: "", duration, remaining: 0 });
  const callback = useRef(onDone);
  useEffect(() => { callback.current = onDone; }, [onDone]);
  useEffect(() => {
    if (clock.current.stage !== stage || clock.current.duration !== duration) {
      clock.current = { stage, duration, remaining: duration ?? 0 };
    }
    if (duration === null || paused) return;
    const started = performance.now();
    const id = window.setTimeout(() => {
      clock.current.remaining = 0;
      callback.current();
    }, clock.current.remaining);
    return () => {
      window.clearTimeout(id);
      clock.current.remaining = Math.max(0, clock.current.remaining - (performance.now() - started));
    };
  }, [stage, duration, paused]);
}
