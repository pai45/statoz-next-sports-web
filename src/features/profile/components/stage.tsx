import type { CSSProperties, ReactNode } from "react";

import { Oz } from "@/features/matches/match-page/covers";
import { Bust } from "@/features/shop/components/spotlight";
import { bannerById } from "@/features/shop/lib/banners";
import { bannerArt } from "@/features/shop/lib/shop-art";
import { publicAsset } from "@/shared/config";

import s from "./stage.module.css";

/*
 * The stage of your profile: a truss with two lamps in the colour of what you
 * wear, and a plinth whose twenty front lamps are your way to the next level.
 * The colour is `--glow`, which the page sets. Drawn 360 wide.
 */

/** A banner hangs behind them, if the page gives one. */
export function Stage({ label, bannerId, low, className, children }: { label: string; bannerId?: string | null; /** A fainter banner, behind something that is not them. */ low?: boolean; className?: string; children: ReactNode }) {
  return (
    <section className={`${s.stage} ${className ?? ""}`} aria-label={label}>
      {bannerId === undefined ? null : (
        // eslint-disable-next-line @next/next/no-img-element -- already at the size it is shown
        <span className={s.flag} data-low={low || undefined} aria-hidden><img key={bannerId} src={publicAsset(bannerArt(bannerById(bannerId), "stage"))} alt="" /></span>
      )}
      <Rig />
      <span className={s.beam} /><span className={s.beam} data-right />
      {children}
    </section>
  );
}

const truss = Array.from({ length: 20 }, (_, i) => `L${i * 20 + 10} 4L${i * 20 + 20} 18`).join("");
const Rig = () => (
  <svg className={s.rig} viewBox="0 0 400 40" width="400" height="40" preserveAspectRatio="xMidYMid slice" aria-hidden>
    <path d="M0 4h400M0 18h400" stroke="#3d4d7d" strokeWidth="2.5" /><path d={`M0 18${truss}`} fill="none" stroke="#2a365e" strokeWidth="1.8" />
    {[92, 308].map((x) => <g key={x} transform={`translate(${x} 18) rotate(${x < 200 ? -16 : 16})`}><path d="M-9 0h18v5H-9z" fill="#4a5b8e" /><path d="M-8 5H8l3 13h-22z" fill="#232e52" /><path className={s.lens} d="M-11 18h22v3h-22z" /></g>)}
  </svg>
);

/** What stands on the plinth. */
export const Thing = ({ children, top }: { children: ReactNode; top?: number }) => <div className={s.thing} style={top === undefined ? undefined : { paddingTop: top }}>{children}</div>;

/** Somebody in their frame, with the sign of their level. */
export const You = ({ avatarId, frameId, level, width = 176 }: { avatarId: string | null; frameId: string | null; level?: number; width?: number }) => (
  <span className={s.you} style={{ width }}><Bust avatarId={avatarId} frameId={frameId} />{level === undefined ? null : <LevelHex level={level} size={30} />}</span>
);

export const LevelHex = ({ level, size, off }: { level: number; size: number; /** Not reached yet. */ off?: boolean }) => <span className={s.hex} data-off={off || undefined} style={{ "--h": `${size}px` } as CSSProperties}><span className="sr-only">Level </span>{level}</span>;

const count = 20;
const at = (angle: number, down: number) => `${(180 + 137.3 * Math.cos(angle)).toFixed(1)} ${(44 + down + 20.6 * Math.sin(angle)).toFixed(1)}`;
/** One lamp of the front, a slice of its curve. */
const lamps = Array.from({ length: count }, (_, i) => {
  const from = Math.PI * (1 - (i + 0.12) / count), to = Math.PI * (1 - (i + 0.88) / count);
  return `M${at(from, 0)}A137.3 20.6 0 0 0 ${at(to, 0)}L${at(to, 7)}A137.3 20.6 0 0 1 ${at(from, 7)}z`;
});
/** The first XP lights one, and the last one waits for the level. */
export const lampsFor = (fraction: number) => (fraction <= 0 ? 0 : Math.min(count - 1, Math.max(1, Math.floor(fraction * count))));

/** `lit` of its twenty lamps burn. Without it the front is one line of light. */
export function Plinth({ lit, id }: { lit?: number; id: string }) {
  return (
    <svg className={s.plinth} width="360" height="82" viewBox="0 0 360 82" aria-hidden>
      <defs><linearGradient id={id} x2="1"><stop stopColor="#0c1224" /><stop offset=".3" stopColor="#3d5088" /><stop offset=".55" stopColor="#222f57" /><stop offset="1" stopColor="#0a0f1e" /></linearGradient></defs>
      <ellipse className={s.pool} cx="180" cy="50" rx="178" ry="30" />
      <path d="M42.7 37v16a137.3 20.6 0 0 0 274.6 0V37z" fill={`url(#${id})`} />
      {lit === undefined ? <path className={s.edge} d="M42.7 46a137.3 20.6 0 0 0 274.6 0" /> : lamps.map((d, i) => <path key={d} className={s.lamp} d={d} data-on={i < lit || undefined} style={{ "--n": i } as CSSProperties} />)}
      <ellipse cx="180" cy="37" rx="137.3" ry="20.6" fill="#1a2447" /><ellipse cx="180" cy="37" rx="136.3" ry="19.6" fill="none" stroke="#9fc4ff" strokeOpacity=".6" />
      <path d="M76 19v15a104 15.6 0 0 0 208 0V19z" fill={`url(#${id})`} /><path className={s.edge} d="M76 27a104 15.6 0 0 0 208 0" /><path d="M76 27a104 15.6 0 0 0 208 0" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth=".7" />
      <ellipse className={s.top} cx="180" cy="19" rx="104" ry="15.6" /><ellipse cx="180" cy="19" rx="103" ry="14.6" fill="none" stroke="#fff" strokeOpacity=".55" />
    </svg>
  );
}

/** A name in capitals takes this many of its own heights. */
export const nameWidth = (name: string) => name.toUpperCase().split("").reduce((sum, letter) => sum + (/[WM]/.test(letter) ? 1.3 : /[IJ1 ]/.test(letter) ? 0.5 : 0.98), 0);
/** The size at which a name fits a place `room` wide. */
export const nameSize = (name: string, room: number, most: number, least = 11) => `${Math.max(least, Math.min(most, room / Math.max(1, nameWidth(name)))).toFixed(1)}px`;

/** The steel plate under them: their name and one thing about it, with something at each end if the page has it. */
export function Nameplate({ name, under, left, right, coins }: { name: string; under?: ReactNode; left?: ReactNode; right?: ReactNode; /** It is a number of coins and not a name. */ coins?: boolean }) {
  const ends = Boolean(left || right);
  return (
    <div className={s.plate} data-ends={ends || undefined}>
      {ends ? <i>{left}</i> : null}
      <span><strong data-coins={coins || undefined} style={{ fontSize: nameSize(name, ends ? 180 : 262, 27) }}>{coins ? <Oz /> : null}{name}</strong>{under ? <small>{under}</small> : null}</span>
      {ends ? <i>{right}</i> : null}
    </div>
  );
}
