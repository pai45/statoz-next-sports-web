"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { PlayArrowIcon } from "@statoz/design-system/web";

import { publicAsset } from "@/shared/config";
import styles from "./streak-flame.module.css";

const artwork = "/assets/animations/streak-flame.webp";
const bandCount = 48;
const frameInterval = 1000 / 30;
const overflowRatio = 0.14;
const celebrationDuration = 4600;

type FlameMoment = "idle" | "daily" | "milestone";

/** Two rising heat waves deform the artwork while its base remains anchored. */
function paintFlame(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  size: number,
  padding: number,
  elapsed: number,
  flare: number,
) {
  const phase = elapsed * 0.005;
  const sourceBand = image.naturalHeight / bandCount;
  const verticalStretch = 0.045 + 0.048 * Math.sin(phase * 1.4) + 0.09 * flare;
  const amplitude = 1 + 0.25 * Math.sin(phase * 0.43) + 0.45 * flare;
  ctx.clearRect(-padding, -padding, size + 2 * padding, size + 2 * padding);

  let top = -verticalStretch * size;
  for (let index = 0; index < bandCount; index += 1) {
    const heat = 1 - (index + 0.5) / bandCount;
    const tip = heat ** 1.45;
    const wave = Math.sin(phase - heat * 6.8);
    const fineWave = Math.sin(phase * 1.8 - heat * 12);
    const sway = size * tip * amplitude * (0.098 * wave + 0.033 * fineWave);
    const width = size * (1 + tip * (0.093 * fineWave + 0.14 * flare));
    const edge = (index + 1) / bandCount;
    const bottom = size * (edge - verticalStretch * (1 - edge) ** 1.4);

    ctx.drawImage(
      image, 0, index * sourceBand, image.naturalWidth, sourceBand,
      (size - width) / 2 + sway, top, width, bottom - top + 0.45,
    );
    top = bottom;
  }
}

export function StreakFlame({ size = 140, moment = "idle" }: { size?: number; moment?: FlameMoment }) {
  const frame = useRef<HTMLSpanElement>(null);
  const still = useRef<HTMLImageElement>(null);
  const flame = useRef<HTMLCanvasElement>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const mount = frame.current;
    const image = still.current;
    const canvas = flame.current;
    const ctx = canvas?.getContext("2d");
    if (paused || !mount || !image || !canvas || !ctx) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const padding = size * overflowRatio;
    canvas.width = canvas.height = Math.round((size + 2 * padding) * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, padding * dpr, padding * dpr);

    const duration = moment === "idle" ? Infinity : celebrationDuration;
    const flareStrength = moment === "milestone" ? 1 : moment === "daily" ? 0.72 : 0;
    let intersecting = !("IntersectionObserver" in window);
    let elapsed = 0;
    let lastFrame: number | null = null;
    let lastPaint = -Infinity;
    let frameId: number | null = null;

    const tick = (time: number) => {
      if (lastFrame !== null) elapsed += time - lastFrame;
      lastFrame = time;
      if (elapsed >= duration) {
        frameId = null;
        delete mount.dataset.burning;
        return;
      }

      if (elapsed - lastPaint >= frameInterval - 0.5) {
        const flare = flareStrength * Math.max(0, 1 - elapsed / 1250) ** 2;
        paintFlame(ctx, image, size, padding, elapsed, flare);
        lastPaint = elapsed;
        mount.dataset.burning = "true";
      }
      frameId = window.requestAnimationFrame(tick);
    };

    const sync = () => {
      if (intersecting && !motion.matches && !document.hidden && image.naturalWidth > 0 && elapsed < duration) {
        delete mount.dataset.paused;
        if (frameId === null) frameId = window.requestAnimationFrame(tick);
        return;
      }

      if (frameId !== null) window.cancelAnimationFrame(frameId);
      frameId = null;
      lastFrame = null;
      mount.dataset.paused = "true";
      if (motion.matches) delete mount.dataset.burning;
    };

    const observer = "IntersectionObserver" in window ? new IntersectionObserver(([entry]) => {
      intersecting = entry.isIntersecting;
      sync();
    }) : null;
    observer?.observe(mount);
    image.addEventListener("load", sync);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    sync();

    return () => {
      if (frameId !== null) window.cancelAnimationFrame(frameId);
      observer?.disconnect();
      image.removeEventListener("load", sync);
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      delete mount.dataset.burning;
      delete mount.dataset.paused;
    };
  }, [moment, paused, size]);

  const motionLabel = paused ? "Play flame animation" : "Pause flame animation";
  return (
    <span
      ref={frame}
      className={styles.flame}
      style={{ width: size, height: size, "--streak-flame-overflow": `${overflowRatio * 100}%` } as CSSProperties}
      data-streak-flame
      data-flame-moment={moment}
    >
      <span aria-hidden="true">
        <span className={styles.aura} />
        <span className={styles.base} />
        <span className={styles.art}>
          <Image ref={still} src={publicAsset(artwork)} alt="" fill unoptimized sizes={`${size}px`} loading="eager" className={styles.still} />
          <canvas ref={flame} className={styles.live} />
        </span>
        <span className={styles.embers}>
          <i /><i /><i /><i /><i /><i /><i /><i />
        </span>
      </span>
      {moment === "idle" && (
        <button
          type="button"
          className={styles.motionControl}
          onClick={() => setPaused((previous) => !previous)}
          aria-label={motionLabel}
          title={motionLabel}
        >
          {paused ? <PlayArrowIcon size={16} aria-hidden="true" /> : <span className={styles.pause} aria-hidden="true" />}
        </button>
      )}
    </span>
  );
}
