/**
 * People without faces, and clubs without names: the busts, silhouettes, blank
 * crests and marks that the quiz pictures share. Nobody here is anyone.
 */
import { fill, ink, line, linear, mix, n, op, radial, range } from "./kit.mjs";

/* ---- Marks -------------------------------------------------------------------------- */

/** A blank crest, 40 wide and 48 tall, its middle at 0,0. `cut` is how its two colours meet. */
const outline = "M0-24c7 4 13 5 20 4v19c0 13-9 20-20 25c-11-5-20-12-20-25v-19c7 1 13 0 20-4z";
export function crest(id, cut, [a, b], rim = "#e4eef8") {
  const inside = {
    halves: "M0-26h22v52h-22z",
    stripes: "M-13-26h7v52h-7zM0-26h7v52h-7zM13-26h9v52h-9z",
    sash: "M-24-12l40 40h12l-52-52z",
    hoops: "M-22-13h44v8h-44zM-22 3h44v8h-44z",
    chevron: "M-24 8l24-20 24 20v11l-24-20-24 20z",
    quarters: "M0-26h22v24h-22zM-22-2h22v28h-22z",
  }[cut];
  return {
    defs: `<clipPath id="${id}k"><path d="${outline}"/></clipPath>` + linear(`${id}s`, [[0, "#ffffff", 0.34], [0.45, "#ffffff", 0], [1, "#000000", 0.34]], [0, 0, 1, 1]),
    body: `<path d="${outline}" fill="${ink}"${op(0.5)} transform="translate(1.500 2.500)"/><g clip-path="url(#${id}k)"><path d="${outline}" fill="${a}"/>${fill(inside, b)}<path d="${outline}" fill="url(#${id}s)"/></g><path d="${outline}" fill="none" stroke="${rim}" stroke-width="2.600" stroke-linejoin="round"/>`,
  };
}

/** A question mark as one line, 60 wide and 80 tall; the dot is left to whoever draws it. */
export const query = "M-28-32C-28-52-15-62 1-62c18 0 31 11 31 28 0 14-9 21-18 28C5 1 1 7 1 18";
export const arrowUp = "M0-20l20 21h-11v19h-18v-19h-11z";

/** Numbers as square strokes, 11 by 18. */
const strokes = { 8: "M0 0h11v18h-11zM0 9h11", 7: "M0 0h11v18", 9: "M11 9h-11v-9h11v18h-11", 4: "M0 0v10h11M11 0v18", 6: "M11 0h-11v18h11v-9h-11", 5: "M11 0h-11v8h11v10h-11", 2: "M0 0h11v9h-11v9h11", 3: "M0 0h11v18h-11M2 9h9" };
export const number = (value, colour, width = 3.4) => String(value).split("").map((digit, index) => `<path transform="translate(${n(index * 17)} 0)" d="${strokes[digit]}" fill="none" stroke="${colour}" stroke-width="${n(width)}" stroke-linejoin="round" stroke-linecap="round"/>`).join("");

/* ---- Busts ------------------------------------------------------------------------------ */

const dressed = {
  football: { shirt: ["#3fb4e8", "#1b5f94"], trim: "#f4f8fc", skin: "#c98f6b", hair: "#2a1c18" },
  cricket: { shirt: ["#4d8df0", "#1f3f8f"], trim: "#ff9a3c", skin: "#b57a55", hair: "#1d1515" },
  basketball: { shirt: ["#ff9a4a", "#c2511b"], trim: "#f4f8fc", skin: "#8a563c", hair: "#171012" },
  tennis: { shirt: ["#f4f8fc", "#a9bbd4"], trim: "#7fcf3a", skin: "#d9a582", hair: "#5a3a24" },
  motorsport: { shirt: ["#ff5b4b", "#97202a"], trim: "#f4f8fc", skin: "#c98f6b", hair: "#2a1c18" },
};

/** Head and shoulders, 104 wide and 112 tall, standing on y = 0. No features, ever. */
export function bust(id, sport, own = {}) {
  const { shirt, trim, skin, hair } = { ...dressed[sport], ...own };
  const dark = mix(skin, "#1a1020", 0.42);
  const neck = fill("M-12-62h24v20c0 12-24 12-24 0z", dark);
  const head = `<ellipse cx="-19.500" cy="-74" rx="4" ry="6" fill="${dark}"/><ellipse cx="19.500" cy="-74" rx="4" ry="6" fill="${dark}"/>` + fill("M-20-80c0-18 8-28 20-28s20 10 20 28c0 20-9 32-20 32s-20-12-20-32z", skin) + fill("M4-108c10 2 16 12 16 28 0 20-9 32-20 32-2 0-4 0-6-1 12-8 16-34 10-59z", dark, op(0.5));
  const crop = fill("M-21-78c-4-24 6-35 21-35s25 11 21 35c-2-9-4-15-8-19-9 4-18 4-26 0-4 4-6 10-8 19z", hair);
  const torso = "M-52 0c0-28 9-38 30-43l10-4c5 6 19 6 24 0l10 4c21 5 30 15 30 43z";
  const looks = {
    football: neck + fill(torso, `url(#${id}t)`) + fill("M-34-37l9-4v41h-9zM-12-34h9v34h-9zM11-36h9v36h-9zM33-37l9 6v31h-9z", trim, op(0.55)) + fill("M-13-48c5 9 21 9 26 0l4 3c-6 13-28 13-34 0z", trim) + head + crop,
    cricket: neck + fill(torso, `url(#${id}t)`) + fill("M-52 0c0-28 9-38 30-43l4-1c-12 8-18 20-20 44zM52 0c0-28-9-38-30-43l-4-1c12 8 18 20 20 44z", trim, op(0.85)) + fill("M-14-48l14 15 14-15 5 4-17 20h-4l-17-20z", mix(shirt[1], ink, 0.25)) + head + fill("M-21-80c-3-22 6-34 21-34s24 12 21 34c-12-5-30-5-42 0z", shirt[1]) + fill("M-21-81c12-7 30-7 42 0l9 5c-16-3-44-3-54 2z", mix(shirt[1], ink, 0.35)) + fill("M-5-105h10v9c-3 3-7 3-10 0z", trim),
    basketball: fill("M-52 0c0-28 9-38 30-43l10-4c5 6 19 6 24 0l10 4c21 5 30 15 30 43z", skin) + fill("M30-39c16 6 22 17 22 39h-16c2-16 0-28-6-39z", dark, op(0.6)) + neck + fill("M-34 0c2-14 1-26-1-39l9-4c6 14 14 20 26 20s20-6 26-20l9 4c-2 13-3 25-1 39z", `url(#${id}t)`) + line("M-26-43c6 14 14 20 26 20s20-6 26-20", trim, 3) + head + crop + fill("M-20.500-91c12-5 29-5 41 0v8c-12-5-29-5-41 0z", trim),
    tennis: neck + fill(torso, `url(#${id}t)`) + fill("M-14-48l14 16-10 9-13-20zM14-48l-14 16 10 9 13-20z", "#ffffff") + line("M-40-14c24-6 56-6 80 0", trim, 5, op(0.9)) + head + crop + fill("M-20.500-92c12-5 29-5 41 0v9c-12-5-29-5-41 0z", trim),
    motorsport: fill(torso, `url(#${id}t)`) + fill("M-6-40h12v40h-12z", trim, op(0.7)) + fill("M-18-50h36v12c-8 8-28 8-36 0z", mix(shirt[1], ink, 0.5)) + fill("M-27-76c0-26 10-39 27-39s27 13 27 39c0 22-8 34-27 34s-27-12-27-34z", `url(#${id}t)`) + fill("M-8-115h16l3 28h-22z", trim) + fill("M-24-84c14-6 34-6 48 0l-2 19c-13 6-31 6-44 0z", "#0c1526") + fill("M-20-81c11-4 25-5 35-2l-1 5c-10-3-23-2-33 2z", "#5cdfff", op(0.9)),
  };
  return { defs: linear(`${id}t`, [[0, shirt[0]], [1, shirt[1]]], [0.1, 0, 0.8, 1]), body: looks[sport] };
}

/* ---- Against the light -------------------------------------------------------------------- */

const arm = (points, width) => line(points, "currentColor", width, ' stroke-linecap="round" stroke-linejoin="round"');

/**
 * Someone in the tunnel with the light behind them, from the hips up: 110 wide
 * and 118 tall, standing on y = 0. The rim is the light getting round the edge.
 */
export function shade(sport, rim, dark = "#0a1122") {
  const head = "M-15-98c0-13 6-20 15-20s15 7 15 20c0 14-6 23-15 23s-15-9-15-23z";
  const ears = "M-17.500-99c2-1 3 0 3 4s0 6-1 6-3-6-2-10zM17.500-99c-2-1-3 0-3 4s0 6 1 6 3-6 2-10z";
  const wide = sport === "basketball" ? 3 : 0;
  const body = `M-8-84h16v14c5 5 13 7 ${22 + wide} 10 8 3 10 8 9 16l-9 10c-1 14-4 24-5 34h-50c-1-10-4-20-5-34l-9-10c-1-8 1-13 9-16 9-3 17-5 ${22 + wide}-10z`;
  const left = "M-37-54c-9 14-14 24-16 33l27 11";
  const right = "M37-54c9 14 14 24 16 33l-27 11";
  const shapes = {
    // Hands on hips, waiting for the whistle.
    football: { arms: arm(left + right, 11), more: "" },
    // One hand on the hip, the bat over the shoulder, a helmet on.
    cricket: { arms: arm(left + "M38-54l12 27-19-17", 11), more: "M-18-100c-1-15 6-22 18-22s19 7 18 22l7 3c0 3-1 4-3 4h-40zM-15-92h26v3h-26zM-14-86h23v3h-23z", bat: "M27-43l5-3 14-26 5 3-15 26-5 3zM43-73l19-37c4-5 15 2 13 8l-20 36z" },
    // The ball spinning on one finger.
    basketball: { arms: arm("M-40-54c-8 14-13 24-15 33l28 11", 11) + arm("M40-54l17-3 2-29", 10.500) + arm("M59-86v-9", 4), more: "" },
  };
  const { arms, more, bat = "" } = shapes[sport];
  const all = (grow) => `<g color="${grow ? rim : dark}">${grow ? "" : ""}${[head, ears, body, more, bat].filter(Boolean).map((data) => `<path d="${data}" fill="currentColor"${grow ? ` stroke="currentColor" stroke-width="${n(grow)}" stroke-linejoin="round"` : ""}/>`).join("")}${grow ? arms.replace(/stroke-width="[\d.]+"/g, (found) => `stroke-width="${n(Number(found.match(/[\d.]+/)[0]) + grow)}"`) : arms}</g>`;
  return all(3.2) + all(0);
}

/** A slick racing tyre, face on, with the coloured band that names its rubber. */
export function wheel(id, r, { band = "#ff4b3e", nut = "#ff8904" } = {}) {
  const spokes = range(10).map((index) => { const a = (index / 10) * Math.PI * 2; const [x, y] = [Math.cos(a), Math.sin(a)]; const [u, v] = [Math.cos(a + 0.16), Math.sin(a + 0.16)]; return `M${n(x * r * 0.14)} ${n(y * r * 0.14)}L${n(x * r * 0.55)} ${n(y * r * 0.55)}L${n(u * r * 0.55)} ${n(v * r * 0.55)}z`; }).join("");
  const round = (size, more) => `<circle r="${n(r * size)}" ${more}/>`;
  return {
    defs: radial(`${id}w`, [[0.5, "#3a4765"], [0.84, "#1d2538"], [1, "#0b101c"]], [-r * 0.2, -r * 0.28, r * 1.3]) + radial(`${id}d`, [[0, "#6d82ab"], [0.7, "#2c3a59"], [1, "#121a2c"]], [-r * 0.15, -r * 0.2, r * 0.75]) + linear(`${id}g`, [[0, "#ffffff", 0.32], [0.4, "#ffffff", 0]], [0, 0, 0.7, 1]),
    body: round(1, `fill="url(#${id}w)"`) + round(0.985, `fill="none" stroke="#5d7199" stroke-width="${n(r * 0.03)}"`) + round(0.82, `fill="none" stroke="${band}" stroke-width="${n(r * 0.075)}" stroke-dasharray="${n(r * 2.1)} ${n(r * 0.476)}" transform="rotate(-60)"`) + round(0.63, `fill="${ink}"`) + round(0.6, `fill="url(#${id}d)"`) + round(0.56, 'fill="#0c1322"') + fill(spokes, "#c9d6e6") + round(0.15, `fill="${nut}"`) + round(0.07, `fill="${ink}"`) + round(1, `fill="url(#${id}g)"`),
  };
}
