/**
 * The podium the leaderboard's first three stand on: three steel steps capped
 * in gold, silver and bronze, on one base with our mark on it. Every step is a
 * sheet of its own, so the page can raise them one after the other, and the
 * page writes the place, the name and the score on the plate left free on each.
 *
 * `podiumPlan` is the one place for the sizes. The page's CSS repeats them as
 * --x, --w and --h (podium.module.css), and tests/leaderboard.test.ts compares.
 */
import { mark, slash } from "./marks.mjs";
import { fill, linear, mix, n, op, poly } from "./kit.mjs";

const navy = { lit: "#22345f", face: "#17223f", low: "#0d1529", deep: "#080d1a" };
const metals = {
  1: { shine: "#fff6cf", light: "#ffe27a", base: "#fdc700", dark: "#9a5b00" },
  2: { shine: "#ffffff", light: "#e6edfa", base: "#b9c6de", dark: "#56668c" },
  3: { shine: "#ffe9d6", light: "#f4b889", base: "#d9905a", dark: "#713c1b" },
};

/** In the page's own units: `x` and `w` along the base, `h` from the base up to where a player stands. */
export const podiumPlan = {
  wide: { w: 720, base: 34, deep: 16, k: 1, slashes: true, steps: { 2: { x: 20, w: 228, h: 164 }, 1: { x: 246, w: 228, h: 210 }, 3: { x: 472, w: 228, h: 134 } } },
  phone: { w: 366, base: 20, deep: 9, k: 0.62, steps: { 2: { x: 4, w: 120, h: 116 }, 1: { x: 122, w: 122, h: 150 }, 3: { x: 242, w: 120, h: 96 } } },
};

const open = (w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${n(w)}" height="${n(h)}" viewBox="0 0 ${n(w)} ${n(h)}">`;
const cutBox = (x, y, w, h, c) => [[x + c, y], [x + w - c, y], [x + w, y + c], [x + w, y + h - c], [x + w - c, y + h], [x + c, y + h], [x, y + h - c], [x, y + c]];

/** One step, with its top seen from a little above and its far edge drawn in towards the middle of the podium. */
function step({ w: all, deep, k, slashes, steps }, place) {
  const { x, w, h } = steps[place];
  const metal = metals[place];
  const cap = 13 * k;
  const edge = 8 * k;
  const far = (at) => at + (all / 2 - x - at) * 0.07;
  const foot = deep + h;
  const plate = cutBox(16 * k, deep + cap + 12 * k, w - 32 * k, h - cap - 26 * k, 12 * k);
  const inner = cutBox(18 * k, deep + cap + 14 * k, w - 36 * k, h - cap - 30 * k, 11 * k);
  const marks = (flip) => `<g transform="translate(${n(flip ? w - 40 * k : 40 * k)} ${n(foot - 26 * k)}) scale(${(0.42 * k).toFixed(3)})"${op(0.75)}>${fill(slash, metal.base)}</g>`;
  return `${open(w, foot)}<defs>${[
    linear("t", [[0, mix(metal.dark, navy.face, 0.25)], [1, mix(metal.base, navy.lit, 0.15)]]),
    linear("c", [[0, metal.shine], [0.14, metal.light], [0.5, metal.base], [1, metal.dark]]),
    linear("g", [[0, "#fff", 0], [0.3, "#fff", 0.55], [0.42, "#fff", 0], [0.66, "#fff", 0.25], [1, "#fff", 0]], [0, 0, 1, 0.16]),
    linear("b", [[0, mix(navy.lit, metal.dark, 0.42)], [0.5, mix(navy.face, metal.dark, 0.16)], [1, navy.low]]),
    linear("p", [[0, mix(navy.deep, metal.dark, 0.34)], [0.7, navy.deep], [1, mix(navy.deep, metal.dark, 0.14)]]),
    linear("r", [[0, metal.light], [0.5, mix(metal.dark, navy.face, 0.3)], [1, mix(metal.base, navy.face, 0.35)]], [0, 0, 1, 1]),
    linear("s", [[0, "#000", 0.6], [1, "#000", 0]]),
  ].join("")}</defs>${[
    // The top, and what the light does to it.
    poly([[far(0), 0], [far(w), 0], [w, deep], [0, deep]], "url(#t)"),
    poly([[far(w * 0.18), deep * 0.3], [far(w * 0.82), deep * 0.3], [w * 0.88, deep * 0.8], [w * 0.12, deep * 0.8]], metal.light, op(0.3)),
    // The body: a face between two bevelled edges.
    poly([[0, deep + cap], [w, deep + cap], [w, foot], [0, foot]], "url(#b)"),
    poly([[0, deep + cap], [edge, deep + cap], [edge, foot], [0, foot]], mix(mix(navy.lit, metal.dark, 0.6), "#ffffff", 0.14), op(0.9)),
    poly([[w - edge, deep + cap], [w, deep + cap], [w, foot], [w - edge, foot]], navy.deep, op(0.75)),
    poly([[0, deep + cap], [w, deep + cap], [w, deep + cap + 12 * k], [0, deep + cap + 12 * k]], "url(#s)"),
    // The plate that carries the name.
    poly(plate, "url(#r)"),
    poly(inner, "url(#p)"),
    // A phone has no room for them beside the score.
    slashes ? marks(false) + marks(true) : "",
    // The cap, in metal.
    poly([[0, deep], [w, deep], [w, deep + cap], [0, deep + cap]], "url(#c)"),
    poly([[0, deep], [w, deep], [w, deep + cap], [0, deep + cap]], "url(#g)"),
  ].join("")}</svg>
`;
}

/** What all three stand on: a strip of our light, and the mark in the middle. */
function base({ w, base: h, k }) {
  const lit = h * 0.3;
  const c = 12 * k;
  return `${open(w, h)}<defs>${linear("f", [[0, navy.lit], [0.35, navy.face], [1, navy.deep]])}${linear("e", [[0, "#2b7fff"], [0.5, "#5cdfff"], [1, "#a86bff"]], [0, 0, 1, 0])}</defs>${[
    poly([[0, 0], [w, 0], [w, h - c], [w - c, h], [c, h], [0, h - c]], "url(#f)"),
    poly([[0, 0], [w, 0], [w, 1.5 * k], [0, 1.5 * k]], "#7f94c0"),
    poly([[0, lit], [w, lit], [w, lit + 3 * k], [0, lit + 3 * k]], "url(#e)"),
    poly([[0, lit + k], [w, lit + k], [w, lit + 2 * k], [0, lit + 2 * k]], "#fff", op(0.65)),
    poly([[w / 2 - 44 * k, 0], [w / 2 + 44 * k, 0], [w / 2 + 30 * k, h], [w / 2 - 30 * k, h]], navy.deep),
    `<g transform="translate(${n(w / 2)} ${n(h * 0.5)}) scale(${n(h * 0.34)})">${mark("#5cdfff", "#45a7bf")}</g>`,
  ].join("")}</svg>
`;
}

export const podium = Object.fromEntries(Object.entries(podiumPlan).flatMap(([size, plan]) => [
  ...[1, 2, 3].map((place) => [`step-${place}-${size}`, step(plan, place)]),
  [`base-${size}`, base(plan)],
]));
