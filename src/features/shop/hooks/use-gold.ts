"use client";

import { useCallback, useEffect, useRef } from "react";

import type { Gold } from "../components/moment";

/** When there is nothing else to do. */
function whenIdle(run: () => void): () => void {
  if (typeof window.requestIdleCallback !== "function") { const timer = window.setTimeout(run, 400); return () => window.clearTimeout(timer); }
  const wait = window.requestIdleCallback(run, { timeout: 3000 });
  return () => window.cancelIdleCallback(wait);
}

/**
 * The gold, the sounds and the screen of a purchase. All of it is fetched and
 * made once something could be bought, so a press on Buy is answered at once;
 * somebody who only looks round never loads it. Call what comes back to have it
 * now: then it comes without sound, because opening that can hold the page up
 * for a second.
 */
export function useGold(soon: boolean): () => Promise<Gold> {
  const made = useRef<Promise<Gold> | null>(null);
  const get = useCallback(() => (made.current ??= Promise.all([import("../lib/gold-stage"), import("../components/moment")])
    .then(([{ createGoldStage }]): Gold => ({ stage: createGoldStage(), sound: null }))
    // Without it the purchase still shows, only without the gold.
    .catch(() => ({ stage: null, sound: null }))), []);
  useEffect(() => {
    if (!soon) return;
    let here = true, stop = () => {};
    // What they tapped is still moving.
    const timer = window.setTimeout(() => void Promise.all([get(), import("../lib/buy-sound")]).then(([gold, { createBuySound }]) => {
      if (here && !gold.sound) stop = whenIdle(() => { gold.sound ??= createBuySound(); });
    }, () => {}), 650);
    return () => { here = false; window.clearTimeout(timer); stop(); };
  }, [soon, get]);
  useEffect(() => () => {
    void made.current?.then(({ stage, sound }) => { stage?.free(); sound?.close(); });
    made.current = null;
  }, []);
  return get;
}
