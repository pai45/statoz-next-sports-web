"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";

import { Face, Key, Quiet } from "@/shared/ui";
import { publicAsset } from "@/shared/config";
import { useFullScreenMoment, usePrefersReducedMotion } from "@/shared/hooks";

import { Bust } from "@/features/shop/components/spotlight";
import { useWorn } from "@/features/shop/hooks/use-worn";

import { rewardBetween } from "../data/levels";
import { takeReward } from "../state/level-rewards";
import { usePlayerStanding } from "../state/player-standing";
import { allLamps, Floodlight, lastOnes, LevelSign } from "./tower";
import s from "./xp.module.css";

const width = 390, height = 844, big = 1.16;
/** Filling, dark, all on, the new badge, done: how long each is held. */
const beats = [1900, 420, 260, 620];
const beam = [0.7, 0, 1, 1, 1], room = [0.35, 0.06, 0.75, 0.6, 0.6];

const onResize = (onChange: () => void) => { window.addEventListener("resize", onChange); return () => window.removeEventListener("resize", onChange); };
/** The moment is drawn for one phone and scaled to the screen it is on. */
const useFit = () => useSyncExternalStore(onResize, () => Math.min(window.innerWidth / width, window.innerHeight / height, 1.2), () => 1);

/** The last lamps catch, it all goes dark, then everything comes on and the new badge lands. A press skips to the end. */
export function LevelUp({ from, to, onDone }: { from: number; to: number; onDone: () => void }) {
  useFullScreenMoment();
  const calm = usePrefersReducedMotion();
  const fit = useFit();
  const { avatarSrc } = usePlayerStanding(), { avatar } = useWorn(), reward = rewardBetween(from, to);
  const dialog = useRef<HTMLDialogElement>(null);
  const [beat, setBeat] = useState(0);
  const step = calm ? 4 : beat;

  useEffect(() => {
    const wait = beats[step];
    if (!wait) return;
    const timer = window.setTimeout(() => setBeat(step + 1), wait);
    return () => window.clearTimeout(timer);
  }, [step]);
  useEffect(() => {
    const node = dialog.current!, before = document.body.style.overflow, previous = document.activeElement as HTMLElement | null;
    node.showModal();
    node.focus({ preventScroll: true });
    document.body.style.overflow = "hidden";
    return () => {
      node.close();
      document.body.style.overflow = before;
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog ref={dialog} className={s.up} tabIndex={-1} aria-label={`Level ${to}`} data-step={step} style={{ "--k": fit, "--room": room[step], "--world": `url("${publicAsset("/assets/backgrounds/hub/football-portrait.svg")}")`, "--world-wide": `url("${publicAsset("/assets/backgrounds/hub/football-wide.svg")}")` } as CSSProperties}
      onCancel={(event) => { event.preventDefault(); onDone(); }} onClick={() => setBeat(4)}>
      <div className={s.stage}>
        <div className={s.rig} style={{ left: (width - width * big) / 2, scale: String(big) }}>
          <Floodlight id="level-light" w={width} h={700} top={54} foot={470} light={560} strong beam={beam[step]} lamps={step === 0 ? lastOnes() : allLamps(step !== 1)} />
        </div>
        <div className={s.you}>
          {/* A new frame is shown where it goes: round them. */}
          {step > 2 && reward?.kind === "frame" ? <span className={s.wears}><Bust avatarId={avatar} frameId={reward.frameId} /></span> : <Face src={avatarSrc} size={160} you />}
          <span className={s.badge} data-lands={step > 2 || undefined} key={step > 2 ? to : from}><LevelSign level={step > 2 ? to : from} width={88} /></span>
        </div>
        <h2 role="status">{step > 2 ? `Level ${to}` : ""}</h2>
        {step > 2 && reward ? (
          <p className={s.gives}>
            {/* eslint-disable-next-line @next/next/no-img-element -- already at the size it is shown */}
            {reward.kind === "coins" ? <img src={publicAsset("/assets/profile/coins/rookie.webp")} alt="" width="50" height="46" /> : null}
            {reward.name}
          </p>
        ) : null}
        <div className={s.on}>{step > 2 ? reward ? <><Key tone={reward.kind === "coins" ? "gold" : undefined} onPress={() => { takeReward(reward); onDone(); }}>{reward.kind === "coins" ? "Take" : "Wear it"}</Key>{reward.kind === "frame" ? <Quiet onPress={onDone}>Not now</Quiet> : null}</> : <Key onPress={onDone}>Keep playing</Key> : null}</div>
      </div>
    </dialog>
  );
}
