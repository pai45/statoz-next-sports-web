import { board, boom, burst, floorAt, flyAway, hits, isFast, leaving, lightsAt, looseAt, numberAt, rested, shakeAt, shineAt, shown } from "./coin-motion";
import type { CoinSound } from "./coin-sound";
import { createCoinToss, type GoldShow } from "./coin-toss";

const firstCoins: GoldShow = {
  pieces: (t, view, gone) => {
    const all = [...numberAt(t), ...looseAt(t, view)];
    return gone ? flyAway(all, gone, view) : all;
  },
  lights: lightsAt, shake: shakeAt, shine: shineAt, fast: isFast, fullest: boom + 0.3,
};
/** The middle of the purse in the top bar of the page that comes next, in from the corner. */
const purse = { x: 24, y: 28 };
/** More pixels than this cost a phone its smoothness and cannot be seen. */
const mostPixels = 2_200_000;
/** The fullest picture may take this many ms; a machine that needs longer gets fewer pixels. */
const budget = 12;
const buzz = [10, 12, 16, 60];
/** Where a skip lands: the 1,000 is still to come down. In ms. */
const nearly = (boom - 0.02) * 1000;

export type CoinShow = {
  start: () => void;
  /** To the end of it, for whoever presses while it plays. */
  skip: () => void;
  leave: () => void;
  free: () => void;
};

/** How many pixels one step of the board is: all of it is on the screen, whatever the screen. */
export const boardScale = (width: number, height: number) => Math.min(width / board.width, height / board.height);

/** The stadium as the camera sees it, `t` seconds after the start. */
export function placeRoom(room: HTMLElement, t: number) {
  const [x, y] = shakeAt(t);
  room.style.transform = `translate(${x}px, ${floorAt(t) - 295 + y}px) scale(1.9)`;
}

/**
 * Runs the coin show in `host`: the clock, the canvas, the sound and the buzz.
 * `onShown` when there is something to press, `onGone` once the last coin has
 * left. Null where it cannot be drawn.
 */
export function startCoinShow(host: HTMLElement, room: HTMLElement, sound: CoinSound | null, { onShown, onGone }: { onShown: () => void; onGone: () => void }): CoinShow | null {
  const canvas = document.createElement("canvas");
  const toss = createCoinToss(canvas, firstCoins);
  if (!toss) return null;
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  host.append(canvas);

  let mode: "wait" | "play" | "away" = "wait";
  /** Counted from the first picture. */
  let from: number | null = null;
  let at = 0, told = false, hurried = false, frame = 0, sharpness = 1;

  const draw = (gone = 0) => {
    const t = Math.min(at, rested);
    placeRoom(room, t);
    toss.draw(t, gone);
  };
  const fit = () => {
    const { clientWidth: width, clientHeight: height } = host;
    if (!width || !height) return;
    const k = boardScale(width, height), view = { width: width / k, height: height / k, wallet: { x: 0, y: 0 } };
    view.wallet = { x: (purse.x - width / 2) / k + board.width / 2, y: (purse.y - height / 2) / k + board.height / 2 };
    const wanted = Math.min(2, Math.max(1.5, window.devicePixelRatio));
    toss.size(width, height, Math.min(wanted, Math.sqrt(mostPixels / (width * height))) * sharpness, view);
  };

  const step = (now: number) => {
    from ??= now - (mode === "play" && hurried ? nearly : 0);
    const s = (now - from) / 1000;
    if (mode === "away") {
      if (s >= leaving) return onGone();
      draw(Math.max(0.001, s));
      frame = requestAnimationFrame(step);
      return;
    }
    const before = at;
    at = s;
    draw();
    const passed = (moment: number) => before < moment && s >= moment && s <= moment + 0.3;
    if (passed(burst)) sound?.burst();
    hits.forEach((hit, i) => {
      if (!passed(hit)) return;
      sound?.hit(i);
      if (i === 3) sound?.boom();
      navigator.vibrate?.(buzz[i]);
    });
    if (s >= shown && !told) {
      told = true;
      onShown();
    }
    if (s < rested) frame = requestAnimationFrame(step);
  };
  const go = (next: typeof mode) => {
    cancelAnimationFrame(frame);
    mode = next;
    from = null;
    // The first pictures after heavy work come late, which would skip the start: the clock waits until they come evenly.
    let last = 0, tries = 20;
    const settle = (now: number) => {
      const even = now - last < 40;
      last = now;
      if (next === "play") draw();
      frame = requestAnimationFrame(even || tries-- < 0 ? step : settle);
    };
    frame = requestAnimationFrame(settle);
  };

  fit();
  for (let tries = 0; tries < 3 && toss.cost() > budget; tries++) {
    sharpness *= 0.75;
    fit();
  }
  draw();
  const watch = new ResizeObserver(() => { fit(); draw(); });
  watch.observe(host);

  return {
    start: () => { if (mode === "wait") go("play"); },
    skip: () => {
      hurried = true;
      if (mode === "play" && from !== null) from = performance.now() - (at < boom ? nearly : Math.max(at, shown) * 1000);
    },
    leave: () => {
      if (mode === "away") return;
      at = rested;
      sound?.away();
      go("away");
    },
    free: () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      toss.free();
      canvas.remove();
    },
  };
}
