import type { View } from "@/features/onboarding/engine/coin-motion";
import { createCoinToss, type GoldShow } from "@/features/onboarding/engine/coin-toss";

import { shellShapes } from "./buy-shell";
import { spendShow, spendTimes, type Ground, type Spot } from "./buy-motion";

/* ---- Where it goes ---- */

export type BuyPlan = {
  w: number; h: number;
  /** A phone on its side: the words stand beside the player. */
  low: boolean;
  /** The middle of the player and how wide they are, in pixels. */
  star: Spot & { w: number };
};

/** The player stands high enough for their name, their set and the button to fit under them. */
export function planBuy(w: number, h: number): BuyPlan {
  const low = h < 541 && w > h;
  const wide = low ? Math.min(h * 0.5, 210) : Math.max(124, Math.min(w * 0.62, h * (h < 620 ? 0.245 : 0.29), 300));
  return { w, h, low, star: { x: low ? w * 0.27 : w / 2, y: low ? h * 0.44 : h * (h < 620 ? 0.265 : h < 700 ? 0.3 : 0.325), w: wide } };
}

/** The same in steps of the show. `purse` is the middle of the coin in the top bar, in pixels. */
export function groundOf({ w, h, star }: BuyPlan, purse: Spot): Ground {
  const step = star.w / 250, at = ({ x, y }: Spot): Spot => ({ x: (x - w / 2) / step, y: (h / 2 - y) / step });
  return { width: w / step, height: h / step, star: at(star), purse: at(purse) };
}

/* ---- The clock ---- */

/** Something that happens once at its moment. What `counts` also happens when somebody skips over it. */
export type Cue = { at: number; run: () => void; counts?: boolean };
export type Programme = {
  show: (ground: Ground) => GoldShow;
  cues: readonly Cue[];
  /** Where a skip lands, one after the other: nobody skips the best of it. */
  stops: readonly number[];
  /** From here on nothing moves. */
  rested: number;
};

export type GoldStage = {
  play: (host: HTMLElement, purse: Spot, programme: Programme) => void;
  /** On to the next stop. False when there is none left, or when nothing plays. */
  hurry: () => boolean;
  stop: () => void;
  free: () => void;
};

/** More pixels than this cost a phone its smoothness and cannot be seen. */
const mostPixels = 2_200_000;
/** The fullest picture may take this many ms; a machine that needs longer gets fewer pixels. */
const budget = 12;

/**
 * The canvas that purchases are drawn on, kept ready between them: making it
 * takes a moment, and a press on Buy has to be answered at once. Null where
 * there is no WebGL.
 */
export function createGoldStage(): GoldStage | null {
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  const nowhere: Ground = { width: 1000, height: 1000, star: { x: 0, y: 0 }, purse: { x: -400, y: 400 } };
  const trial = { price: 500, knocks: 4, things: 1, quick: false, tone: "#5cdfff" };
  const painter = createCoinToss(canvas, spendShow(trial, nowhere), shellShapes());
  if (!painter) return null;
  const gold = painter;
  let sharpness = 1, frame = 0, at = 0, last: number | null = null, next = 0;
  let now: { host: HTMLElement; purse: Spot; programme: Programme; eye: ResizeObserver } | null = null;

  function fit(width: number, height: number, view: View) {
    const wanted = Math.min(2, Math.max(1.25, window.devicePixelRatio));
    gold.size(width, height, Math.min(wanted, Math.sqrt(mostPixels / (width * height))) * sharpness, view);
  }
  /** Small while it waits, so it holds no memory to speak of. */
  const rest = () => gold.size(2, 2, 1, { width: 1000, height: 1000, wallet: { x: 0, y: 0 } });

  // Every shader and shape is used once here, not for the first time in the middle of a purchase.
  const trialView = { width: nowhere.width, height: nowhere.height, wallet: { x: 0, y: 0 } };
  fit(window.innerWidth, window.innerHeight, trialView);
  gold.draw(spendTimes(trial).knocks[0] + 0.01);
  for (let tries = 0; tries < 3 && gold.cost() > budget; tries++) {
    sharpness *= 0.75;
    fit(window.innerWidth, window.innerHeight, trialView);
  }
  rest();

  function lay() {
    if (!now) return;
    const { host, purse, programme } = now, { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    const ground = groundOf(planBuy(w, h), purse);
    gold.play(programme.show(ground));
    fit(w, h, { width: ground.width, height: ground.height, wallet: { x: 0, y: 0 } });
    gold.draw(Math.min(at, programme.rested));
  }
  function ring(until: number, late: number) {
    const cues = now!.programme.cues;
    while (now && next < cues.length && cues[next].at <= until) {
      const cue = cues[next++];
      if (cue.counts || until - cue.at < late) cue.run();
    }
  }
  function step(time: number) {
    if (!now) return;
    // When everything stands still for a moment, so does the show: it goes on where it was and leaves nothing out.
    const gone = time - (last ?? time);
    at += (gone > 120 ? 32 : gone) / 1000;
    last = time;
    gold.draw(Math.min(at, now.programme.rested));
    ring(at, 0.25);
    if (now && at < now.programme.rested) frame = requestAnimationFrame(step);
  }
  function stop() {
    cancelAnimationFrame(frame);
    now?.eye.disconnect();
    now = null;
  }

  return {
    play: (host, purse, programme) => {
      stop();
      at = 0; last = null; next = 0;
      let first = true;
      const eye = new ResizeObserver(() => { if (first) first = false; else lay(); });
      now = { host, purse, programme: { ...programme, cues: [...programme.cues].sort((a, b) => a.at - b.at) }, eye };
      if (canvas.parentElement !== host) host.append(canvas);
      lay();
      eye.observe(host);
      // The first pictures after heavy work come late, which would skip the start: the clock waits until they come evenly.
      let before = 0, tries = 8;
      const settle = (time: number) => {
        const even = time - before < 40;
        before = time;
        frame = requestAnimationFrame(even || tries-- < 0 ? step : settle);
      };
      frame = requestAnimationFrame(settle);
    },
    hurry: () => {
      const stop = now?.programme.stops.find((moment) => at < moment - 0.05);
      if (stop === undefined) return false;
      at = stop - 0.05;
      ring(at, 0);
      return true;
    },
    stop: () => { stop(); canvas.remove(); rest(); },
    free: () => { stop(); canvas.remove(); gold.free(); },
  };
}
