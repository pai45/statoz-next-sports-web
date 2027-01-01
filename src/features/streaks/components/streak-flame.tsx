"use client";

import { useEffect, useRef, useState } from "react";

import { PlayArrowIcon } from "@statoz/design-system/web";

import { air, kindle, type Fire } from "../fire";
import { firePainter } from "../fire-painter";
import styles from "./streak-flame.module.css";
import { TorchFar, TorchLight, TorchNear } from "./torch-body";

/** A celebration starts from yesterday's low fire and is fed; the streak page just burns. */
export type FlameMoment = "idle" | "daily" | "milestone";

const step = 1000 / 60;
/** A big fire moves with more weight than a match: a little slower than the clock. */
const pace = 0.85;
const flares: Record<FlameMoment, number> = { idle: 0, daily: 0.8, milestone: 1.15 };
const fedAfter = 380;
/** Long enough for a fire that may not move to have grown into its shape. */
const grown = 110;

/**
 * The torch and the fire in it. The fire is worked out as it burns (fire.ts), so
 * there is nothing to repeat; it leans away from a finger, and a press on it
 * stops and starts it. `onLight` hears how strongly the fire lights what
 * stands around it, from 0 to 1, as often as it changes.
 */
export function StreakFlame({ fire, moment = "idle", onLight }: { fire: Fire; moment?: FlameMoment; onLight?: (strength: number) => void }) {
  const canvas = useRef<HTMLSpanElement>(null);
  const glow = useRef<HTMLSpanElement>(null);
  const light = useRef<HTMLSpanElement>(null);
  const wanted = useRef(fire);
  const stopped = useRef(false);
  const wake = useRef<() => void>(() => {});
  const travelled = useRef(0);
  const [paused, setPaused] = useState(false);
  const [plain, setPlain] = useState(false);

  useEffect(() => {
    wanted.current = fire;
    stopped.current = paused;
    wake.current();
  }, [fire, paused]);

  // A flat flame throws a light that does not move.
  useEffect(() => {
    if (plain) onLight?.({ lit: 0.9, low: 0.45, out: 0 }[fire]);
  }, [fire, plain, onLight]);

  useEffect(() => {
    const host = canvas.current;
    if (!host || plain) return;
    const sheet = document.createElement("canvas");
    const painter = firePainter(sheet);
    if (!painter) {
      const giveUp = window.setTimeout(() => setPlain(true));
      return () => window.clearTimeout(giveUp);
    }
    host.append(sheet);

    const flare = flares[moment];
    const burning = kindle(Math.floor(Math.random() * 4294967296), flare > 0 ? "low" : wanted.current);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let onScreen = true;
    let fed = flare === 0;
    let steps = 0;
    let owed = 0;
    let smoke = wanted.current === "out" ? 1 : 0;
    let thrown = 0;
    let last: number | null = null;
    let frame: number | null = null;

    const advance = () => {
      if (!fed && (steps * step >= fedAfter || motion.matches)) {
        fed = true;
        if (!motion.matches) burning.flare(flare);
      }
      if (fed) burning.burn(wanted.current);
      burning.step(pace / 60);
      smoke += ((wanted.current === "out" ? 1 : 0) - smoke) * 0.05;
      // Stone far off answers slower than metal close by, so a wall breathes and never flashes.
      thrown += (Math.min(1, burning.glow * 1.02) * (1 - smoke) - thrown) * 0.07;
      steps += 1;
    };
    const paint = () => {
      painter.paint(burning, steps * pace, smoke);
      const bright = Math.min(1.35, burning.glow) * (1 - smoke);
      if (glow.current) glow.current.style.opacity = (0.12 + bright * 0.72).toFixed(3);
      if (light.current) light.current.style.opacity = Math.min(1, 0.22 * (1 - smoke) + bright * 1.05).toFixed(3);
      onLight?.(thrown);
    };
    const tick = (now: number) => {
      frame = null;
      if (motion.matches) {
        for (let index = 0; index < 8 && steps < grown; index += 1) advance();
        if (steps >= grown) return paint();
      } else {
        /* A slow phone gets a slower fire, never a pile of steps to catch up on. */
        owed = Math.min(owed + (last === null ? step : now - last), step * 2);
        last = now;
        const due = owed >= step - 1;
        while (owed >= step - 1) {
          advance();
          owed -= step;
        }
        if (due) paint();
      }
      frame = window.requestAnimationFrame(tick);
    };
    const sync = () => {
      const run = onScreen && !document.hidden && !painter.lost() && (motion.matches || !stopped.current);
      if (run && frame === null) frame = window.requestAnimationFrame(tick);
      if (!run && frame !== null) {
        window.cancelAnimationFrame(frame);
        frame = null;
      }
      if (!run) last = null;
    };
    wake.current = () => {
      if (motion.matches) steps = 0;
      sync();
    };

    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });
    const resized = new ResizeObserver(() => paint());
    observer.observe(host);
    resized.observe(sheet);

    let before: { x: number; y: number } | null = null;
    const waft = (event: PointerEvent) => {
      const box = sheet.getBoundingClientRect();
      const x = ((event.clientX - box.left) / box.width) * air.width;
      const y = (1 - (event.clientY - box.top) / box.height) * air.height;
      if (before) {
        travelled.current += Math.hypot(x - before.x, y - before.y);
        const push = (moved: number) => Math.max(-90, Math.min(90, moved * 14));
        if (x > 0 && x < air.width && y > 0 && y < air.height) burning.blow(x, y, push(x - before.x), push(y - before.y));
      }
      before = { x, y };
    };
    const land = (event: PointerEvent) => {
      before = null;
      waft(event);
      travelled.current = 0;
    };
    window.addEventListener("pointermove", waft, { passive: true });
    window.addEventListener("pointerdown", land, { passive: true });
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    const lose = () => setPlain(true);
    sheet.addEventListener("webglcontextlost", lose);
    sync();
    return () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      wake.current = () => {};
      observer.disconnect();
      resized.disconnect();
      window.removeEventListener("pointermove", waft);
      window.removeEventListener("pointerdown", land);
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      sheet.removeEventListener("webglcontextlost", lose);
      painter.close();
      sheet.remove();
    };
  }, [moment, plain, onLight]);

  const control = paused ? "Play animation" : "Pause animation";
  return (
    <span className={styles.flame} data-paused={paused || undefined} data-plain={(plain && fire !== "out") || undefined}>
      <span ref={glow} className={styles.glow} aria-hidden />
      <span className={styles.body}><TorchFar /></span>
      <span ref={canvas} className={styles.air} aria-hidden>{plain ? <StillFlame fire={fire} /> : null}</span>
      <span className={styles.body}><TorchNear /></span>
      <span ref={light} className={styles.body} data-light><TorchLight /></span>
      {plain ? null : (
        <button type="button" className={styles.control} onClick={() => (travelled.current > 4 ? undefined : setPaused(!paused))} aria-label={control} title={control}>
          <span aria-hidden>{paused ? <PlayArrowIcon size={20} /> : <i />}</span>
        </button>
      )}
    </span>
  );
}

/** For a browser that cannot draw the fire: the same flame as a flat picture. */
function StillFlame({ fire }: { fire: Fire }) {
  if (fire === "out") return null;
  return (
    <svg viewBox="0 0 640 720" className={styles.still} data-fire={fire}>
      <path d="M176 720C150 620 196 570 204 470C236 500 246 530 250 560C262 450 286 380 346 250C352 350 408 410 414 490C430 470 436 450 436 420C488 520 496 640 464 720Z" fill="#cc2117" />
      <path d="M192 720C172 632 214 590 224 512C250 540 256 570 262 600C276 490 300 420 344 326C348 410 396 450 402 530C418 514 424 500 426 474C464 560 474 650 448 720Z" fill="#ff6b17" />
      <path d="M212 720C200 640 246 610 262 560C274 580 278 600 282 622C292 540 316 480 340 420C348 490 382 540 386 600C396 590 402 580 406 562C432 620 440 670 428 720Z" fill="#ffc438" />
      <path d="M244 720C236 660 280 640 316 540C334 610 396 640 394 720Z" fill="#fff0b0" />
    </svg>
  );
}
