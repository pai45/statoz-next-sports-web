"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react";

import { Cta } from "@/features/games/shared/stage/stage";
import { buzz } from "@/features/games/shared/stage/effects";
import { publicAsset } from "@/shared/config";
import { formatInt } from "@/shared/utils";

import { bannerById } from "../lib/banners";
import { DoorEngine } from "../lib/door-engine";
import { paintFront, planFront } from "../lib/door-painter";
import type { TeamLook } from "../lib/looks";
import { bannerArt } from "../lib/shop-art";
import { Coin } from "./shop-tile";
import { Bust } from "./spotlight";
import styles from "./front.module.css";

/** When what happens, in ms from the press. The rest of it is in front.module.css, on the same clock. */
const at = { raise: 290, land: 1380, hurry: 900, leave: 4300, gone: 680 };

type ShopFrontProps = {
  look: TeamLook;
  offer: { price: number; saved: number };
  /** What of it is theirs already. */
  has: { frame: boolean; banner: boolean };
  /** The page was open before the day was: the shutter comes down in front of them. */
  falls?: boolean;
  onOpen: () => void;
  /** The Shop can come in. It has to stand where it will stay, for the pieces fly to their places in it. */
  onLeave: () => void;
  onGone: () => void;
};

/**
 * The front of the Shop, once a day: a shutter with our goal on it, and its
 * ball for a lock. Opened, by the button or by pulling it up, the ball comes
 * off the door and turns into the player of today's deal while the shutter runs
 * up behind it; what comes free with them flies out, and then all of it goes to
 * its place in the Shop.
 */
export function ShopFront({ look, offer, has, falls = false, onOpen, onLeave, onGone }: ShopFrontProps) {
  const { team, player, frame, banner } = look;
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const star = useRef<HTMLDivElement>(null);
  const engine = useRef<DoorEngine | null>(null);
  const grip = useRef<number | null>(null);
  const timers = useRef<number[]>([]);
  const pressed = useRef(0);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [painted, setPainted] = useState(false);
  const [phase, setPhase] = useState<"shut" | "open" | "leave">("shut");
  const plan = useMemo(() => (size ? planFront(size.w, size.h) : null), [size]);

  useLayoutEffect(() => {
    const box = root.current!;
    const measure = () => setSize((now) => (now && now.w === box.clientWidth && now.h === box.clientHeight ? now : { w: box.clientWidth, h: box.clientHeight }));
    measure();
    const eye = new ResizeObserver(measure);
    eye.observe(box);
    const waiting = timers.current;
    return () => { eye.disconnect(); waiting.forEach((timer) => window.clearTimeout(timer)); };
  }, []);

  /* ---- The door ---- */

  useEffect(() => {
    const ink = canvas.current?.getContext("2d");
    if (!ink) return;
    const made = new DoorEngine(ink, team.glow, (y) => root.current?.style.setProperty("--lift", `${-y}px`));
    engine.current = made;
    return () => { made.stop(); engine.current = null; };
  }, [team.glow]);

  const fell = useRef(false);
  useEffect(() => {
    if (!plan) return;
    let here = true;
    const scale = Math.min(window.devicePixelRatio || 1, 2), family = getComputedStyle(root.current!).getPropertyValue("--display") || "sans-serif";
    const goal = new Image();
    goal.src = publicAsset("/assets/shop/front/goal.svg");
    Promise.all([goal.decode(), document.fonts.load(`900 40px ${family}`).catch(() => null)]).catch(() => null).then(() => {
      if (!here || !canvas.current || !engine.current) return;
      canvas.current.width = Math.round(plan.w * scale);
      canvas.current.height = Math.round(plan.h * scale);
      engine.current.fit(plan, paintFront(plan, scale, { goal, family, glow: team.glow }));
      if (falls && !fell.current) { fell.current = true; engine.current.fall(); }
      setPainted(true);
    });
    return () => { here = false; };
  }, [plan, team.glow, falls]);

  // Somebody in there wants out: they knock, twice or three times, when they feel like it.
  useEffect(() => {
    if (!painted || phase !== "shut" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    const knock = (left: number) => {
      engine.current?.knock(190 + Math.random() * 170);
      timer = window.setTimeout(() => (left ? knock(left - 1) : wait()), left ? 170 + Math.random() * 90 : 0);
    };
    const wait = (ms = 3600 + Math.random() * 4200) => { timer = window.setTimeout(() => knock(1 + Math.round(Math.random())), ms); };
    wait(1500);
    return () => window.clearTimeout(timer);
  }, [painted, phase]);

  /* ---- Opening it ---- */

  const leave = useCallback(() => { setPhase("leave"); onLeave(); }, [onLeave]);

  function open() {
    if (phase !== "shut") return;
    onOpen();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !plan || !star.current?.animate) { onLeave(); onGone(); return; }
    buzz("hit");
    pressed.current = performance.now();
    setPhase("open");
    engine.current?.unlock();
    timers.current.push(window.setTimeout(() => engine.current?.raise(), at.raise));
    const { ball, star: to } = plan, small = ball.w / to.w, x = ball.x - to.x, y = ball.y - to.y;
    const lift = getComputedStyle(root.current!).getPropertyValue("--lift") || "0px";
    const pose = (px: number, py: number, scale: number, turn: number, tip = 0) => `translate(${px}px, ${py}px) scale(${scale}) rotateX(${tip}deg) rotateY(${turn}deg)`;
    star.current.animate([
      { translate: `0 ${lift}`, transform: pose(x, y, small, 0), easing: "ease-in" },
      // Pressed in, and off the door.
      { translate: `0 ${lift}`, transform: pose(x, y, small * 0.9, 0), offset: 0.12, easing: "cubic-bezier(.3, 1.6, .5, 1)" },
      { translate: "0 0", transform: pose(x, y, small * 1.3, 0), offset: 0.3, easing: "cubic-bezier(.5, 0, .7, .4)" },
      { translate: "0 0", transform: pose(x * 0.1, y * 0.1 - to.w * 0.05, 1.12, 500, 7), offset: 0.84, easing: "cubic-bezier(.2, .7, .4, 1)" },
      { translate: "0 0", transform: pose(0, 0, 1, 540) },
    ], { duration: at.land, fill: "forwards" });
  }
  // The last word is this clock's, unless somebody was quicker.
  useEffect(() => {
    if (phase !== "open") return;
    const timer = window.setTimeout(leave, at.leave);
    return () => window.clearTimeout(timer);
  }, [phase, leave]);

  // Everything to its place in the Shop, which has just been laid out under this.
  useLayoutEffect(() => {
    if (phase !== "leave") return;
    const page = root.current!.parentElement!, from = root.current!.getBoundingClientRect();
    for (const piece of root.current!.querySelectorAll<HTMLElement>("[data-piece]")) {
      const place = page.querySelector(`[data-land="${piece.dataset.piece}"]`)?.getBoundingClientRect();
      const isStar = piece === star.current, turn = isStar ? " rotateY(540deg)" : "";
      if (!place?.width) { piece.animate([{}, { opacity: 0 }], { duration: 240, fill: "forwards" }); continue; }
      const x = place.left + place.width / 2 - from.left - piece.offsetLeft - piece.offsetWidth / 2, y = place.top + place.height / 2 - from.top - piece.offsetTop - piece.offsetHeight / 2;
      piece.animate({ transform: `translate(${x}px, ${y}px) scale(${place.width / piece.offsetWidth})${turn}` }, { duration: 620, easing: "cubic-bezier(.6, 0, .2, 1)", fill: "forwards" });
    }
    const timer = window.setTimeout(onGone, at.gone);
    return () => window.clearTimeout(timer);
  }, [phase, onGone]);

  /* ---- Pulling it up by hand ---- */

  function take(event: PointerEvent<HTMLCanvasElement>) {
    if (phase !== "shut" || event.button) return;
    grip.current = event.clientY;
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function pull(event: PointerEvent<HTMLCanvasElement>) {
    if (grip.current === null || !plan) return;
    const up = Math.max(0, grip.current - event.clientY);
    if (up > Math.max(56, plan.door.h * 0.13)) { grip.current = null; open(); } else if (up > 3) engine.current?.hold(up * 0.8);
  }
  function drop() { grip.current = null; engine.current?.letGo(); }

  /* eslint-disable @next/next/no-img-element -- drawings, and pictures at the size they are shown */
  const art = publicAsset(bannerArt(bannerById(banner.id), "stage"));
  const px = (value: number) => `${Math.round(value * 10) / 10}px`;
  const high = plan ? plan.star.w * 1.1 : 0;
  const style = { "--glow": team.glow, "--stripes": team.stripes, ...(plan ? { "--x": px(plan.star.x), "--y": px(plan.star.y), "--star": px(plan.star.w), "--gift": px(plan.gift.w), "--aside": px(plan.gift.aside), "--down": px(plan.gift.down), "--under": px(Math.max(plan.star.w * 0.74, plan.gift.aside > plan.star.w ? 0 : plan.gift.down + plan.gift.w * 0.55 + 44)), "--button-x": px(plan.button.x), "--button-y": px(plan.button.y) } : {}) } as CSSProperties;
  return (
    <section ref={root} className={styles.front} style={style} data-phase={phase} data-painted={painted || undefined} data-low={plan?.low || undefined} aria-label="New deal">
      <div className={styles.room} aria-hidden>
        <img className={styles.cloth} src={art} alt="" />
        <span className={styles.bands}><i /><i /><i /></span>
        <span className={styles.rays} />
        <img className={styles.plinth} src={publicAsset("/assets/shop/stage/floor-phone.svg")} alt="" />
        <span className={styles.flood} />
      </div>
      <canvas ref={canvas} className={styles.door} onPointerDown={take} onPointerMove={pull} onPointerUp={drop} onPointerCancel={drop} aria-hidden />
      {phase === "shut" ? <div className={styles.open}><Cta title="Open" onPress={open} /></div> : null}
      {plan ? (
        <div className={styles.air} aria-hidden>
          <span className={`${styles.gift} ${styles.left}`} data-piece="frame"><i /><img src={publicAsset(frame.art)} alt="" /></span>
          <span className={`${styles.gift} ${styles.right}`} data-piece="banner"><span><img src={art} alt="" /></span></span>
          <div ref={star} className={styles.star} data-piece="star" style={{ left: px(plan.star.x - plan.star.w / 2), top: px(plan.star.y - high / 2), width: px(plan.star.w), transform: `translate(${px(plan.ball.x - plan.star.x)}, ${px(plan.ball.y - plan.star.y)}) scale(${plan.ball.w / plan.star.w})` }}>
            <span className={styles.shade} />
            {[-3, -2, -1, 0, 1, 2, 3].map((step) => <i key={step} style={{ transform: `translateZ(calc(var(--star) * ${step * 0.011}))` }} />)}
            <span className={styles.ball}><img src={publicAsset("/assets/shop/front/ball.svg")} alt="" /></span>
            <span className={styles.face}><Bust avatarId={player.id} frameId={frame.id} /></span>
          </div>
        </div>
      ) : null}
      <div className={styles.words} aria-hidden>
        <p className={styles.name} style={{ "--long": Math.max(7, player.plate.length) } as CSSProperties}>{player.plate}</p>
        <p className={styles.price}>
          <Coin size={34} />
          {offer.saved ? <s>{formatInt(offer.price + offer.saved)}</s> : null}
          <b>{formatInt(offer.price)}</b>
          {offer.saved ? <em>Save {formatInt(offer.saved)}</em> : null}
        </p>
      </div>
      <em className={`${styles.free} ${styles.left}`} data-yours={has.frame || undefined} aria-hidden>{has.frame ? "Yours" : "Free"}</em>
      <em className={`${styles.free} ${styles.right}`} data-yours={has.banner || undefined} aria-hidden>{has.banner ? "Yours" : "Free"}</em>
      <p className="sr-only" role="status">{phase === "open" ? `${player.name} for ${formatInt(offer.price)} coins, with the ${team.name} frame and banner free` : ""}</p>
      {phase === "open" ? <button type="button" className={styles.hurry} onClick={() => { if (performance.now() - pressed.current > at.hurry) leave(); }} aria-label="Go to the Shop" /> : null}
    </section>
  );
  /* eslint-enable @next/next/no-img-element */
}
