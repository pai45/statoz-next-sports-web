"use client";

import { useEffect, useRef, type CSSProperties } from "react";

import { useWorn } from "@/features/shop/hooks/use-worn";
import { useFullScreenMoment } from "@/shared/hooks";
import { Key, Quiet } from "@/shared/ui";

import { MedalArt } from "../components/medal-art";
import { Plinth, Stage, Thing } from "../components/stage";
import { glowOf } from "../data/glow";
import { metalName, type MedalStanding } from "../data/medals";
import { saveTitle } from "../state/profile-identity";
import s from "../components/medals.module.css";

/** The new metal rises in the medal, the light runs over it, and it says what it was for. */
export function MedalWon({ medal, others, onDone }: { medal: MedalStanding; /** Won at the same time. */ others: readonly MedalStanding[]; onDone: () => void }) {
  useFullScreenMoment();
  const { frame } = useWorn(), dialog = useRef<HTMLDialogElement>(null), { tier, steps, many, one } = medal, step = steps[tier - 1];
  useEffect(() => {
    const node = dialog.current!, before = document.body.style.overflow, previous = document.activeElement as HTMLElement | null;
    node.showModal();
    // Not the button: its outline would be the first thing seen.
    node.focus({ preventScroll: true });
    document.body.style.overflow = "hidden";
    return () => {
      node.close();
      document.body.style.overflow = before;
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog ref={dialog} className={s.won} tabIndex={-1} aria-label={`${metalName(tier)} ${medal.name}`} style={{ "--glow": glowOf(frame) } as CSSProperties} onCancel={(event) => { event.preventDefault(); onDone(); }}>
      <Stage label={medal.name}>
        <Thing top={0}><span className={s.turn}><MedalArt medal={medal} tier={tier - 1} share={0} size={196} /><MedalArt medal={medal} share={0} size={196} /><i /></span></Thing>
        <Plinth id="won" lit={20} />
      </Stage>
      <h2>{metalName(tier)}<br />{medal.name}</h2>
      <p>{step.toLocaleString("en-GB")} {step === 1 ? one : many}</p>
      {others.length ? <p className={s.also} role="img" aria-label={`And ${others.map((other) => `${metalName(other.tier)} ${other.name}`).join(", ")}`}>{others.slice(0, 4).map((other) => <MedalArt key={other.id} medal={other} share={0} size={48} />)}</p> : null}
      <div className={s.keys}><Key onPress={() => { saveTitle(medal.id); onDone(); }}>Wear as title</Key><Quiet onPress={onDone}>Done</Quiet></div>
    </dialog>
  );
}
