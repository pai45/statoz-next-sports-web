"use client";

import { useEffect, useRef, type CSSProperties } from "react";

import { publicAsset } from "@/shared/config";
import { usePrefersReducedMotion } from "@/shared/hooks";

import { coinStackTier } from "../coin-stack-tier";
import styles from "./coin-stack.module.css";

/** Decorative art. The caller supplies the visible amount and live announcement. */
export function CoinStack({ amount, collect = false }: { amount: number; collect?: boolean }) {
  const tier = coinStackTier(amount);
  const reduced = usePrefersReducedMotion();
  const frames = useRef<HTMLSpanElement>(null);
  const base = publicAsset(`/assets/oz-coins/${tier}`);

  useEffect(() => {
    const node = frames.current;
    // On direct navigation the hydration snapshot can precede the media query update.
    if (!node || !collect || reduced || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const image = new Image();
    let active = true;
    image.src = `${base}-collect.webp`;
    // The poster stays visible on slow connections or if a sheet is unavailable.
    image.decode().then(() => {
      if (!active) return;
      node.style.backgroundImage = `url("${image.src}")`;
      node.classList.add(styles.play);
    }).catch(() => {});
    return () => {
      active = false;
      node.classList.remove(styles.play);
      node.style.backgroundImage = "";
    };
  }, [base, collect, reduced]);

  if (!tier) return null;
  return (
    <span className={styles.stack} data-coin-stack={tier} aria-hidden
      style={{ "--poster": `url("${base}.webp")` } as CSSProperties}>
      <span ref={frames} className={styles.frames} onAnimationEnd={(event) => {
        event.currentTarget.classList.remove(styles.play);
        event.currentTarget.style.backgroundImage = "";
      }} />
      <span className={styles.glints} />
    </span>
  );
}
