"use client";

import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";

import { BrandIcon } from "@statoz/design-system/web";
import { publicAsset } from "@/shared/config";
import { useFullScreenMoment, usePrefersReducedMotion } from "@/shared/hooks";
import { Key } from "@/shared/ui";

import { boardScale, placeRoom, startCoinShow, type CoinShow } from "../engine/coin-show";
import type { CoinSound } from "../engine/coin-sound";
import styles from "./first-coins.module.css";

const art = (name: string) => publicAsset(`/assets/onboarding/${name}.webp`);

/** Fetch the stadium ahead of time: the show starts the moment it is opened. */
export const loadRoom = () => Promise.all(["night", "podium"].map((name) => {
  const picture = new Image();
  picture.src = art(name);
  return picture.decode().catch(() => null);
}));

export type FirstCoinsProps = {
  name: string;
  /** Their portrait, ready to show. */
  face: string;
  /** What they had as a guest, which is theirs now. */
  saved: { streak: number; quiz: { name: string; tally: string } | null };
  /** Made and woken before this opens, see `createCoinSound`. */
  sound: RefObject<CoinSound | null>;
  /** What the last button says. */
  next: string;
  onNext: () => void;
};

/**
 * A new player's first coins: four of them burst out of a light over the
 * podium and slam down as 1, 10, 100 and 1,000. It starts by itself, and a tap skips to
 * the end. Where it cannot be drawn, or somebody asked for less motion, a
 * picture of the end stands there.
 */
export function FirstCoins({ name, face, saved, sound, next, onNext }: FirstCoinsProps) {
  const [phase, setPhase] = useState<"play" | "end" | "away">("play");
  const [drawn, setDrawn] = useState(true);
  const [loud, setLoud] = useState(true);
  const live = !usePrefersReducedMotion() && drawn;
  const now = live ? phase : "end";
  const screen = useRef<HTMLDivElement>(null);
  const room = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const show = useRef<CoinShow | null>(null);
  const leave = useRef(onNext);
  /** They pressed to skip before there was anything to skip. */
  const hurried = useRef(false);
  useFullScreenMoment();

  useEffect(() => { leave.current = onNext; });

  useEffect(() => {
    const node = screen.current!;
    const fit = () => node.style.setProperty("--k", String(boardScale(node.clientWidth, node.clientHeight)));
    const watch = new ResizeObserver(fit);
    fit();
    watch.observe(node);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (!live) return;
    let here = true;
    placeRoom(room.current!, 0);
    // The stadium is on the screen first: making the coins ready takes a moment, and goes on while it fades in.
    const soon = Promise.race([loadRoom(), new Promise((done) => setTimeout(done, 1000))]).then(() => new Promise((seen) => requestAnimationFrame(() => setTimeout(seen))));
    void soon.then(() => {
      if (!here) return;
      show.current = startCoinShow(host.current!, room.current!, sound.current, { onShown: () => setPhase("end"), onGone: () => leave.current() });
      if (!show.current) return setDrawn(false);
      if (hurried.current) show.current.skip();
      show.current.start();
    });
    return () => {
      here = false;
      show.current?.free();
      show.current = null;
    };
  }, [live, sound]);

  function go() {
    if (!show.current) return onNext();
    show.current.leave();
    setPhase("away");
  }
  function toggleSound() {
    sound.current?.mute(loud);
    setLoud(!loud);
  }

  return (
    <div ref={screen} className={styles.screen} data-phase={now}>
      {/* eslint-disable @next/next/no-img-element -- pictures made at the size they are shown */}
      {live ? (
        <>
          <div className={styles.board} aria-hidden>
            <div ref={room} className={styles.room}>
              <img src={art("night")} alt="" /><img src={art("night")} alt="" /><img src={art("night")} alt="" />
              <img className={styles.podium} src={art("podium")} alt="" />
            </div>
          </div>
          <div ref={host} className={styles.coins} aria-hidden />
          <button type="button" className={styles.sound} aria-label="Sound" aria-pressed={loud} onClick={toggleSound}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M4 9.5v5h3.500L12 18.500v-13L7.5 9.500z" fill="currentColor" />
              <path d={loud ? "M15.5 9a4.5 4.5 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" : "M16 9.500l5 5M21 9.500l-5 5"} />
            </svg>
          </button>
        </>
      ) : <div className={styles.board} aria-hidden><img className={styles.still} src={art("end")} alt="" /></div>}

      <h1 className={styles.title}>You&apos;re in</h1>
      {now === "play" ? <button type="button" className={styles.skip} aria-label="Skip" onClick={() => { hurried.current = true; show.current?.skip(); }} /> : (
        <div className={styles.done}>
          <div className={styles.who}>
            <i aria-hidden />
            <span><img src={face} alt="" /></span>
            <p style={{ "--letters": Math.max(name.length, 9) } as CSSProperties}>{name}</p>
          </div>
          <div className={styles.said}>
            <p role="status"><span className="sr-only">1,000 </span>coins to start with</p>
            {saved.streak > 0 || saved.quiz ? (
              <section>
                <h2>Saved for you</h2>
                <ul>
                  {saved.streak > 0 ? <li><BrandIcon name="streak" size={30} alt="" />{saved.streak}-day streak</li> : null}
                  {saved.quiz ? <li><b>{saved.quiz.tally}</b>{saved.quiz.name}</li> : null}
                </ul>
              </section>
            ) : null}
          </div>
          <div className={styles.foot}><Key onPress={go}>{next}</Key></div>
        </div>
      )}
      {/* eslint-enable @next/next/no-img-element */}
    </div>
  );
}
