import type { CSSProperties } from "react";

import s from "./xp.module.css";

/*
 * The floodlight: forty lamps on a steel tower, each of them one fortieth of
 * the level. Every measure is on the drawing's own scale; its parent sizes it.
 */
const cols = 8, rows = 5, lamp = 29, gap = 4;
export const lampCount = cols * rows;
const gridW = cols * lamp + (cols - 1) * gap, gridH = rows * lamp + (rows - 1) * gap;

/** How many of the lamps burn. The first XP lights one, and the last one waits for the level. */
export const lampsLit = (fraction: number) => (fraction <= 0 ? 0 : Math.min(lampCount - 1, Math.max(1, Math.floor(fraction * lampCount))));

/** They catch out of order, always in the same one. */
const order = (() => {
  let seed = 7;
  const all = Array.from({ length: lampCount }, (_, index) => index);
  for (let index = lampCount - 1; index > 0; index--) {
    seed = (seed * 16807) % 2147483647;
    const other = seed % (index + 1);
    [all[index], all[other]] = [all[other], all[index]];
  }
  return all;
})();
/** The bottom rows fill first. */
const rank = (index: number) => (rows - 1 - Math.floor(index / cols)) * cols + (index % cols);

export type LampState = { on: boolean; /** Milliseconds until it catches. Without it, it already burns. */ after?: number };
/** Each lamp strikes in its turn. */
export const striking = (lit: number): LampState[] => order.map((turn, index) => (rank(index) < lit ? { on: true, after: 120 + turn * 34 } : { on: false }));
/** All but the last few burn, and those catch one after another. */
export const lastOnes = (): LampState[] => order.map((turn, index) => (rank(index) < 34 ? { on: true } : { on: true, after: 200 + (turn % 7) * 130 }));
export const allLamps = (on: boolean): LampState[] => order.map(() => ({ on }));

export function Lamps({ lamps }: { lamps: LampState[] }) {
  return <span className={s.lamps} style={{ width: gridW }}>{lamps.map(({ on, after }, index) => <i key={index} data-on={on || undefined} data-strikes={after !== undefined || undefined} style={after === undefined ? undefined : { "--after": `${after}ms` } as CSSProperties} />)}</span>;
}

/** The frame, its hoods, the catwalk with our slashes and the mast, in a box of `w` by `h` with the lamps from `top` and its feet at `foot`. */
function Steel({ w, h, top, foot }: { w: number; h: number; top: number; foot: number }) {
  const cx = w / 2, l = cx - gridW / 2 - 12, r = cx + gridW / 2 + 12, b = top + gridH + 24, c = 12;
  const y = (t: number) => b + 22 + (foot - b - 22) * t, lx = (t: number) => cx - 26 - 26 * t, rx = (t: number) => cx + 26 + 26 * t;
  const braces = [0, 1, 2, 3].map((i) => { const a = i / 4, z = (i + 1) / 4; return `M${lx(a)} ${y(a)}L${rx(z)} ${y(z)}M${rx(a)} ${y(a)}L${lx(z)} ${y(z)}M${lx(z)} ${y(z)}H${rx(z)}`; }).join("");
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none" aria-hidden>
      <path d={braces} stroke="#2c3960" strokeWidth="3" />
      <path d={`M${lx(0)} ${y(0)}L${lx(1)} ${foot}M${rx(0)} ${y(0)}L${rx(1)} ${foot}`} stroke="#46557f" strokeWidth="7" />
      <path d={`M${lx(0) - 2} ${y(0)}L${lx(1) - 2} ${foot}M${rx(0) - 2} ${y(0)}L${rx(1) - 2} ${foot}`} stroke="#7183b4" strokeWidth="1.5" />
      <path d={`M${l + c} ${top}H${r}V${b - c}L${r - c} ${b}H${l}V${top + c}z`} fill="#8294c4" />
      <path d={`M${l + c + 0.6} ${top + 1.5}H${r - 1.5}V${b - c - 0.6}L${r - c - 0.6} ${b - 1.5}H${l + 1.5}V${top + c + 0.6}z`} fill="#232e4e" />
      <path d={`M${l + 7} ${top + 16}V${b - 7}H${r - 16}`} stroke="#3a4870" strokeWidth="2" />
      <path d={`M${l - 7} ${b}H${r + 7}V${b + 7}H${l - 7}z`} fill="#5a6a99" />
      <path d={`M${l - 7} ${b + 7}H${r + 7}L${r - 10} ${b + 22}H${l + 10}z`} fill="#1b2542" />
      <path d={`M${l - 7} ${b + 7}H${r + 7}`} stroke="#a9b9e4" />
      {["#a878ff", "#7d4be0", "#4f3596"].map((color, i) => <path key={color} d={`M${l + 26 + i * 13} ${b + 10}h7l-5 9h-7zM${r - 26 - i * 13} ${b + 10}h-7l-5 9h7z`} fill={color} />)}
    </svg>
  );
}

function Beams({ w, h, top, foot, strong, id }: { w: number; h: number; top: number; foot: number; strong?: boolean; id: string }) {
  const cx = w / 2, l = cx - gridW / 2, r = cx + gridW / 2, b = top + gridH + 12;
  const beam = (x1: number, x2: number, x3: number, x4: number) => <path d={`M${x1} ${b}H${x2}L${x3} ${foot}H${x4}z`} fill={`url(#${id})`} />;
  return (
    <svg className={s.beams} width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#e9dcff" stopOpacity={strong ? 0.5 : 0.34} /><stop offset="1" stopColor="#b28bff" stopOpacity="0" /></linearGradient></defs>
      {beam(l, l + 70, cx + 50, l - 70)}{beam(r - 70, r, r + 70, cx - 50)}{beam(cx - 62, cx + 62, cx + 104, cx - 104)}
    </svg>
  );
}

/** The level on its sign. */
export const LevelSign = ({ level, width }: { level: number; width: number }) => <span className={s.sign} style={{ "--w": `${width}px` } as CSSProperties} data-long={level > 9 || undefined}><b>{level}</b></span>;

/** The whole tower with its light on, as a drawing of `w` by `h`. */
export function Floodlight({ w, h, top, foot, light, beam, strong, lamps, id }: { w: number; h: number; top: number; foot: number; /** Where the light ends. */ light?: number; /** How strong the light is, 0 to 1. */ beam: number; strong?: boolean; lamps: LampState[]; id: string }) {
  return (
    <span className={s.tower} style={{ width: w, height: h, "--beam": beam } as CSSProperties}>
      <Steel w={w} h={h} top={top} foot={foot} />
      <span className={s.lampsAt} style={{ left: (w - gridW) / 2, top: top + 12 }}><Lamps lamps={lamps} /></span>
      <Beams w={w} h={h} top={top} foot={light ?? foot} strong={strong} id={id} />
    </span>
  );
}
