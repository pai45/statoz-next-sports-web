"use client";

import { useEffect, useRef } from "react";

import { Chase } from "./stage";
import styles from "./coach.module.css";

/**
 * The coach of a practice round, as games do it: the real board goes dark except
 * for the one thing to look at, with a line about it.
 */
export type Spot = {
  /** What to light up, as a selector on the board. Several matches are lit as one. */
  target: string;
  text: string;
  /** `press`: a hand points at it and only it can be pressed. `next`: a press anywhere moves on. `free`: the player is left to it. */
  way: "press" | "next" | "free";
  /** Has close neighbours, which must stay dark. */
  tight?: boolean;
  /** Say it underneath, for something so high up that the line would cover the way out. */
  below?: boolean;
};

/** Room between the lit thing and the dark. Tiles and faces stand closer together than that. */
const margin = 6;
const tightMargin = 2;

export function Coach({ spot, onNext }: { spot: Spot | null; onNext: () => void }) {
  const layer = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLParagraphElement>(null);
  const target = spot?.target;
  const room = spot?.tight ? tightMargin : margin;
  const under = spot?.below ?? false;

  // Followed frame by frame: the board moves under the light when the keyboard opens or the plate grows.
  useEffect(() => {
    const element = layer.current;
    const screen = element?.parentElement;
    if (!element || !screen || !target) return;
    let frame = 0;
    let last = "";
    const follow = () => {
      frame = requestAnimationFrame(follow);
      const boxes = [...screen.querySelectorAll(target)].map((match) => match.getBoundingClientRect()).filter((box) => box.width > 0);
      const frameBox = screen.getBoundingClientRect();
      const left = Math.min(...boxes.map((box) => box.left)) - frameBox.left - room;
      const right = Math.max(...boxes.map((box) => box.right)) - frameBox.left + room;
      const top = Math.min(...boxes.map((box) => box.top)) - frameBox.top - room;
      const bottom = Math.max(...boxes.map((box) => box.bottom)) - frameBox.top + room;
      const width = bubble.current?.offsetWidth ?? 0;
      const height = bubble.current?.offsetHeight ?? 0;
      const place = [left, top, right, bottom, width, height, frameBox.width, frameBox.height].map(Math.round).join();
      if (place === last) return;
      last = place;
      element.toggleAttribute("data-lost", boxes.length === 0);
      if (boxes.length === 0) return;
      const middle = (left + right) / 2;
      const start = Math.max(8, Math.min(middle - width / 2, frameBox.width - width - 8));
      // Above, else below. With the keyboard up there may only be the strip at the top, or no room at all.
      const above = (!under && top - height - 14 >= 4) || bottom + height + 14 > frameBox.height;
      element.toggleAttribute("data-quiet", above && top < height + 4);
      const set = (name: string, value: number) => element.style.setProperty(name, `${Math.round(value)}px`);
      set("--l", left);
      set("--t", top);
      set("--r", right);
      set("--b", bottom);
      set("--x", start);
      set("--y", above ? Math.max(4, top - height - 14) : bottom + 14);
      set("--tail", Math.max(18, Math.min(middle - start, width - 18)));
      element.toggleAttribute("data-below", !above);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [target, room, under]);

  return (
    <div ref={layer} className={styles.coach} data-idle={spot === null || undefined}>
      <i className={styles.dark} />
      {spot?.way === "next" ? <button key={spot.text} type="button" className={styles.next} aria-label="Next" autoFocus onClick={onNext} /> : null}
      <p ref={bubble} className={styles.bubble} role="status">
        {spot ? (
          <span key={spot.text}>
            {spot.text}
            {spot.way === "next" ? <Chase /> : null}
          </span>
        ) : null}
      </p>
      {spot?.way === "press" ? (
        <svg className={styles.hand} viewBox="0 0 24 24" aria-hidden>
          <circle cx="11.5" cy="7.5" r="5" />
          <path d="M18.84 15.87l-4.54-2.26c-.17-.07-.35-.11-.54-.11H13v-6C13 6.67 12.33 6 11.5 6S10 6.67 10 7.5v10.74l-3.43-.72c-.08-.01-.15-.03-.24-.03-.31 0-.59.13-.79.33l-.79.8 4.94 4.94c.27.27.65.44 1.06.44h6.79c.75 0 1.33-.55 1.44-1.28l.75-5.27c.01-.07.02-.14.02-.2 0-.62-.38-1.16-.91-1.38z" />
        </svg>
      ) : null}
    </div>
  );
}
