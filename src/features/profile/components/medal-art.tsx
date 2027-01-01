import { useId } from "react";

import type { MedalGroup, MedalId, MedalStanding, Metal } from "../data/medals";
import { metals } from "../data/medals";
import s from "./medal-art.module.css";

/*
 * A medal: our octagon on a ribbon. The ribbon says what kind it is, the metal
 * how far it has come, and the next metal rises in it the closer that gets.
 */

/** Light, dark, mid and deep of the ring, its edge, the top of the plate, and the ink of the mark. */
const tones: Record<Metal, readonly [string, string, string, string, string, string, string]> = {
  none: ["#3a4870", "#1a2340", "#2c3862", "#121931", "#8ea2cf", "#141c36", "#52648f"],
  bronze: ["#f6c48c", "#a8622a", "#e0954f", "#6b3812", "#ffe2bf", "#8a4b1c", "#3c1c05"],
  silver: ["#ffffff", "#9aabc6", "#dfe7f4", "#5f7090", "#ffffff", "#8797b4", "#26324c"],
  gold: ["#fff1a8", "#e6a400", "#ffd84a", "#8f5f00", "#fff7cf", "#c98f00", "#4a3000"],
  platinum: ["#e9fdff", "#4bb9e0", "#a5ecff", "#3a5fae", "#ffffff", "#3f9fd0", "#06304c"],
};
const ribbons: Record<MedalGroup, readonly [string, string]> = { Predictions: ["#35c8f2", "#0d5f86"], Picks: ["#ffd23a", "#a86a00"], Quizzes: ["#b285ff", "#5a26c4"], You: ["#ff6a72", "#9c0f1c"] };

/** Their marks, 24 by 24. */
const marks: Record<MedalId, string> = {
  eye: "M12 5C6.5 5 2.3 9 1 12c1.3 3 5.5 7 11 7s9.7-4 11-7c-1.3-3-5.5-7-11-7zm0 11.2a4.2 4.2 0 1 1 0-8.4 4.2 4.2 0 0 1 0 8.4zM10.3 10.3h3.4v3.4h-3.4z",
  sweep: "M3 9.5l5.8 5.8L21 3.2 18.4.8 8.8 10.4 5.5 7zM3 18h4v4H3zM10 18h4v4h-4zM17 18h4v4h-4z",
  days: "M3 4h3.5V1.5h3V4h5V1.5h3V4H21v17.5H3zM6 9.5v9h12v-9zM8 11.5h3.5v3.5H8z",
  call: "M1.5 5h21v4.5a2.5 2.5 0 0 0 0 5V19h-21v-4.5a2.5 2.5 0 0 0 0-5zM6.3 12l4 4 7.2-7.2-2-2-5.2 5.2-2-2z",
  shot: "M2 4h20v16h-3.2V7.2H5.2V20H2zM10 11h4l2.5 2.5v4L14 20h-4l-2.5-2.5v-4z",
  profit: "M12 1.5l8.5 8.5h-5v6h-7v-6h-5zM3.5 18.5h17v3.5h-17z",
  quiz: "M12.3 1.5c4 0 6.9 2.2 6.9 5.7 0 2.6-1.4 4-3.1 5.1-1.3.9-1.7 1.4-1.7 2.7h-4.3c0-2.7.9-4.1 2.7-5.4 1.4-1 2-1.4 2-2.4 0-1.1-1-1.8-2.6-1.8-1.7 0-3 .7-4.3 2L5.7 4.5c1.6-1.8 3.8-3 6.6-3zM10 17.5h4.6V22H10z",
  solve: "M10 1.5a8.3 8.3 0 1 0 4.9 15l5.4 5.4 2.6-2.6-5.4-5.4A8.3 8.3 0 0 0 10 1.5zm0 3.5a4.8 4.8 0 1 1 0 9.6A4.8 4.8 0 0 1 10 5z",
  all: "M10.55 1.1H13.45L15.5 3.15V6.05L13.45 8.1H10.55L8.5 6.05V3.15zM18.16 6.63H21.06L23.11 8.68V11.58L21.06 13.63H18.16L16.11 11.58V8.68zM15.25 15.57H18.15L20.2 17.62V20.52L18.15 22.57H15.25L13.2 20.52V17.62zM5.85 15.57H8.75L10.8 17.62V20.52L8.75 22.57H5.85L3.8 20.52V17.62zM2.94 6.63H5.84L7.89 8.68V11.58L5.84 13.63H2.94L0.89 11.58V8.68zM10.92 10H13.08L14.6 11.52V13.68L13.08 15.2H10.92L9.4 13.68V11.52z",
  fire: "M13.3 1c.5 4 7.5 6.5 7.5 13 0 5-3.7 8.8-8.7 8.8S3.4 19 3.4 14.2c0-3.5 2-5.8 4-7.8.3 1.7.9 2.8 1.9 3.5C9.2 6.3 10.5 3.2 13.3 1zM12 12.5c-1.3 1.6-3 2.6-3 4.8 0 1.8 1.3 3 3 3s3-1.2 3-3c0-2.2-1.7-3.2-3-4.8z",
  rival: "M1.5 3.5h6l4 8.5-4 8.5h-6l4-8.5zM22.5 3.5h-6l-4 8.5 4 8.5h6l-4-8.5z",
  look: "M7.45 1H16.55L23 7.45V16.55L16.55 23H7.45L1 16.55V7.45zM8.56 3.7H15.44L20.3 8.56V15.44L15.44 20.3H8.56L3.7 15.44V8.56zM12 6.8l2 .8.8 2-.8 2.2-2 .9-2-.9-.8-2.2.8-2zM8 17.8l1.3-3.2L12 13.8l2.7.8 1.3 3.2-1.5 1.4h-5z",
};

const octagon = (y: number, r: number) => { const k = +(r * 0.414).toFixed(2); return `M${50 - k} ${y - r}H${50 + k}L${50 + r} ${y - k}V${y + k}L${50 + k} ${y + r}H${50 - k}L${50 - r} ${y + k}V${y - k}z`; };
const rim = octagon(70, 44), plate = octagon(70, 29.5);
/** The sides of the ring, each in its own light. */
const sides: readonly (readonly [string, string, number])[] = [
  ["-18.2 -44 18.2 -44 12.8 -31 -12.8 -31", "#fff", 0.42], ["18.2 -44 44 -18.2 31 -12.8 12.8 -31", "#fff", 0.16], ["44 -18.2 44 18.2 31 12.8 31 -12.8", "#000", 0.12], ["44 18.2 18.2 44 12.8 31 31 12.8", "#000", 0.34],
  ["18.2 44 -18.2 44 -12.8 31 12.8 31", "#000", 0.46], ["-18.2 44 -44 18.2 -31 12.8 -12.8 31", "#000", 0.26], ["-44 -18.2 -18.2 -44 -12.8 -31 -31 -12.8", "#fff", 0.3],
];

function Disc({ metal, id, mark }: { metal: Metal; id: string; mark: string }) {
  const [light, dark, mid, deep, edge, top, ink] = tones[metal];
  return (
    <>
      <defs>
        <linearGradient id={`${id}r`} x2="1" y2="1"><stop stopColor={light} /><stop offset=".4" stopColor={dark} /><stop offset=".62" stopColor={mid} /><stop offset="1" stopColor={deep} /></linearGradient>
        <linearGradient id={`${id}p`} x2="0" y2="1"><stop stopColor={top} /><stop offset="1" stopColor={dark} /></linearGradient>
      </defs>
      <path d={octagon(72, 46)} fill="#05080f" /><path d={octagon(70, 46)} fill={edge} /><path d={rim} fill={`url(#${id}r)`} />
      <g transform="translate(50 70)">{sides.map(([points, fill, opacity]) => <polygon key={points} points={points} fill={fill} opacity={opacity} />)}</g>
      <path d={octagon(70, 31)} fill={edge} /><path d={plate} fill={`url(#${id}p)`} />
      <g fillRule="evenodd"><path d={mark} transform="translate(31 52.5) scale(1.5833)" fill="#fff" opacity={metal === "none" ? 0.12 : 0.45} /><path d={mark} transform="translate(31 51) scale(1.5833)" fill={ink} /></g>
    </>
  );
}

/** `tier` and `share` are its own unless the page asks for another moment of it. `hang` is how much longer its ribbon is, for one that hangs from something. */
export function MedalArt({ medal, size, tier = medal.tier, share = medal.share, ribbon = true, hang = 0 }: { medal: Pick<MedalStanding, "id" | "group"> & Partial<MedalStanding>; size: number; tier?: number; share?: number; ribbon?: boolean; hang?: number }) {
  const id = useId(), [light, dark] = ribbons[medal.group], mark = marks[medal.id];
  const top = 114 - 88 * (share ?? 0), rises = (share ?? 0) > 0 && (tier ?? 0) < 4;
  return (
    <svg className={s.medal} width={size} height={Math.round(size * (1.18 + hang / 100))} viewBox={`0 ${-hang} 100 ${118 + hang}`} aria-hidden>
      {ribbon ? <><path d={`M30 ${-hang}h40V0l-6 32H36L30 0z`} fill={dark} /><path d={`M30 ${-hang}h13V0l-3 32h-4L30 0zM50 ${-hang}h8V0l-3 32h-6l1-32z`} fill={light} /></> : null}
      <Disc metal={metals[tier ?? 0]} id={id} mark={mark} />
      {rises ? (
        <>
          <clipPath id={`${id}c`}><rect y={top} width="100" height={118 - top} /></clipPath>
          <g clipPath={`url(#${id}c)`}><Disc metal={metals[(tier ?? 0) + 1]} id={`${id}n`} mark={mark} /></g>
          <clipPath id={`${id}e`}><path d={rim} /></clipPath><path d={`M0 ${top}h100`} stroke="#fff" strokeWidth="2" opacity=".85" clipPath={`url(#${id}e)`} />
        </>
      ) : null}
    </svg>
  );
}
