/** Kit and trophies, drawn flat on: each stands on y = 0 and is lit from the upper left. */
import { both, fill, ink, line, linear, mix, n, op, radial, range } from "./kit.mjs";

/** Straight sides, round corners. */
export const plate = (x, y, w, h, r, colour, more = "") => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(r)}" fill="${colour}"${more}/>`;

/* ---- Cricket ------------------------------------------------------------------------- */

/** 100 tall per unit of `h`; the face of the bat is towards us. */
export function bat(id, { grip = "#1f3f73", sticker = "#ff8904" } = {}) {
  const blade = "M-21-6c-2-60-3-108-1-139 1-10 9-17 14-25h16c5 8 13 15 14 25 2 31 1 79-1 139-9 9-33 9-42 0z";
  return {
    defs: linear(`${id}w`, [[0, "#f3dcae"], [0.35, "#e2bd80"], [0.7, "#c4935a"], [1, "#8f6238"]], [0, 0, 1, 0]) + linear(`${id}g`, [[0, mix(grip, "#ffffff", 0.35)], [0.45, grip], [1, mix(grip, ink, 0.55)]], [0, 0, 1, 0]),
    body:
      fill(blade, `url(#${id}w)`) +
      fill("M6-170h2c5 8 13 15 14 25 2 31 1 79-1 139-3 3-8 5-13 6 4-60 5-120-2-170z", "#5a3a1e", op(0.34)) +
      line("M-9-150v138M0-160v158M9-150v138", "#a9774a", 1.2, op(0.45)) +
      fill("M-19-100h38l.6 34h-39z", sticker) + fill("M-19-90l38-6v7l-38 6zM-19-78l38-6v5l-38 6z", "#0d1a30", op(0.7)) +
      fill("M-7-168c0-26 0-48-1-68 0-7 16-7 16 0-1 20-1 42-1 68z", `url(#${id}g)`) +
      line(range(10).map((index) => `M-7 ${n(-175 - index * 6.4)}l14-3`).join(""), mix(grip, ink, 0.45), 1.6, op(0.7)) +
      line("M-17-138c-1 32-1 80 0 122", "#fff6dc", 2.6, `${op(0.7)} stroke-linecap="round"`),
  };
}

/** Three stumps with bails that light up, `h` tall. */
export function stumps(id, h, { glow = "#ff5a3c", lit = true } = {}) {
  const w = h * 0.075;
  const gap = h * 0.215;
  const one = (x) => plate(x - w / 2, -h, w, h, w * 0.4, `url(#${id}s)`) + plate(x - w * 0.28, -h * 0.96, w * 0.2, h * 0.93, w * 0.1, "#ffffff", op(0.5)) + (lit ? plate(x - w / 2, -h * 0.985, w, h * 0.075, w * 0.35, glow) + plate(x - w * 0.24, -h * 0.97, w * 0.48, h * 0.045, w * 0.2, "#fff1e4") : "");
  const bail = (x) => plate(x, -h - w * 0.62, gap, w * 0.72, w * 0.3, lit ? glow : "#e8c48d") + plate(x + gap * 0.24, -h - w * 0.86, gap * 0.52, w * 1.1, w * 0.4, lit ? "#ffd9c7" : "#c4935a");
  return {
    defs: linear(`${id}s`, [[0, "#ffe9bf"], [0.4, "#e4bf84"], [1, "#96683c"]], [0, 0, 1, 0]) + (lit ? radial(`${id}g`, [[0, glow, 0.75], [0.35, glow, 0.26], [1, glow, 0]]) : ""),
    body: [-gap, 0, gap].map(one).join("") + (lit ? `<ellipse cy="${n(-h)}" rx="${n(gap * 2.7)}" ry="${n(gap * 1.7)}" fill="url(#${id}g)"/>` : "") + bail(-gap) + bail(0),
  };
}

/* ---- Trophies -------------------------------------------------------------------------- */

/** A two-handled cup, about 150 tall. */
export function cup(id, { gold = ["#fff0b8", "#f0c04a", "#9a6a17"] } = {}) {
  return {
    defs: linear(`${id}c`, [[0, gold[2]], [0.18, gold[1]], [0.36, gold[0]], [0.55, gold[1]], [1, gold[2]]], [0, 0, 1, 0]) + linear(`${id}p`, [[0, "#40547a"], [1, "#16213a"]]),
    body:
      both(line("M-36-134c-34-6-38 52 8 60", gold[1], 8, ' stroke-linecap="round"') + line("M-36-134c-31-5-35 48 8 57", gold[0], 2.4, `${op(0.8)} stroke-linecap="round"`)) +
      fill("M-40-146h80c2 48-10 84-32 92v18h-16v-18c-22-8-34-44-32-92z", `url(#${id}c)`) +
      `<ellipse cy="-146" rx="40" ry="8" fill="${gold[2]}"/><ellipse cy="-146" rx="33" ry="5" fill="#5f3f0c"/>` +
      fill("M12-138h22c-1 38-10 66-24 76 6-24 6-52 2-76z", "#7a4f0d", op(0.32)) +
      line("M-30-134c0 28 5 50 14 63", "#fffbe6", 4.5, `${op(0.85)} stroke-linecap="round"`) +
      fill("M-20-36h40l7 14h-54z", gold[1]) + fill("M0-36h20l7 14h-24z", gold[2], op(0.6)) +
      fill("M-32-22h64l6 22h-76z", `url(#${id}p)`) + fill("M-32-22h64l1 4h-66z", "#7f97c4"),
  };
}

/* ---- Motorsport ------------------------------------------------------------------------- */

/** A racing helmet, side on, about 100 wide. */
export function helmet(id, { shell = ["#ff6b57", "#d33a30", "#6b141c"], stripe = "#f4f8fc", visor = "#5cdfff" } = {}) {
  const outline = "M-50-30c-4-38 18-60 52-60 32 0 52 20 52 50 0 6-1 11-3 16l-5 14c-2 6-6 10-13 10h-58c-15 0-23-12-25-30z";
  return {
    defs: linear(`${id}h`, [[0, shell[0]], [0.5, shell[1]], [1, shell[2]]], [0.15, 0, 0.8, 1]) + linear(`${id}v`, [[0, "#0a1224"], [0.55, "#1c3a5c"], [1, "#0a1224"]], [0, 0, 1, 1]) + `<clipPath id="${id}k"><path d="${outline}"/></clipPath>`,
    body:
      `<g clip-path="url(#${id}k)"><path d="${outline}" fill="url(#${id}h)"/>` +
      fill("M-54-40c20-34 56-46 96-44l-10-10h-90z", stripe, op(0.92)) + fill("M-54-34c22-30 54-42 92-42l4-6c-42-2-78 12-98 42z", "#1b2f57") +
      fill("M-56-12c30 2 60 2 112-4v24h-112z", "#1b2f57", op(0.75)) + "</g>" +
      fill("M4-62c20-3 40 1 49 14 2 6 1 14-1 21-14 5-30 7-46 6-8-1-12-8-12-20 0-12 3-20 10-21z", `url(#${id}v)`) +
      fill("M8-56c16-3 32 0 40 10l-3 5c-9-8-24-10-40-7z", visor, op(0.9)) +
      line("M4-62c20-3 40 1 49 14 2 6 1 14-1 21-14 5-30 7-46 6-8-1-12-8-12-20 0-12 3-20 10-21z", "#0c1526", 3) +
      line("M-42-44c5-22 19-35 40-38", "#ffffff", 5, `${op(0.7)} stroke-linecap="round"`) + `<circle cx="-14" cy="-34" r="5" fill="#0c1526"/><circle cx="-14" cy="-34" r="2" fill="#8fa3c2"/>`,
  };
}

/** An open-wheel car on the grid, from behind. 400 wide, wheels on y = 0. */
export function carRear(id, { livery = ["#7ee8ff", "#1fa8d8", "#0c3f63"], second = "#f4f8fc", trim = "#ff8904" } = {}) {
  const tyre =
    plate(-200, -146, 84, 146, 17, `url(#${id}t)`) + plate(-196, -143, 14, 138, 7, "#ffffff", op(0.07)) +
    line("M-186-138v130M-172-141v136M-158-142v138M-144-141v136M-130-138v130", "#05080f", 2, op(0.55)) +
    fill("M-200-34c18 6 66 6 84 0v17c0 11-6 17-17 17h-50c-11 0-17-6-17-17z", "#05080f", op(0.5)) + plate(-190, -146, 64, 5, 2.5, "#8fa9d6", op(0.35));
  const half =
    // The arms from the gearbox to the wheel.
    line("M-40-78l-82-16M-40-58l-82 6M-44-92l-78 14", "#0a101d", 7) + line("M-40-79l-82-16", "#51658c", 2) +
    tyre +
    // The endplate and the lower wing's tip.
    fill("M-100-196c-10 2-12 8-11 20l9 96c1 8 6 12 13 12h9v-128z", `url(#${id}b)`) + fill("M-100-196c-10 2-12 8-11 20l1 11 28-6v-25z", trim) + line("M-109-172l9 92", "#d9f6ff", 2.4, op(0.75));
  return {
    defs:
      linear(`${id}t`, [[0, "#2b3448"], [0.3, "#161c2a"], [1, "#090d16"]]) + linear(`${id}b`, [[0, livery[0]], [0.45, livery[1]], [1, livery[2]]], [0, 0, 1, 1]) +
      linear(`${id}w`, [[0, "#22304c"], [1, "#0a101d"]]) + radial(`${id}l`, [[0, "#ff3b30", 0.9], [0.4, "#ff3b30", 0.3], [1, "#ff3b30", 0]]) + linear(`${id}f`, [[0, "#141d31"], [1, "#04060c"]]),
    body:
      // Engine cover, airbox and roll hoop, over the wing.
      fill("M-20-238c6-9 34-9 40 0l10 34c18 22 28 60 30 118h-120c2-58 12-96 30-118z", `url(#${id}b)`) + fill("M2-244c8 0 15 2 18 6l10 34c18 22 28 60 30 118h-52c4-60 2-116-6-158z", "#06121f", op(0.34)) +
      fill("M-14-232c4-6 24-6 28 0l5 18h-38z", "#070c17") + plate(-15, -254, 30, 9, 4, trim) + plate(-2.500, -248, 5, 12, 0, "#26344f") +
      fill("M-3-206h6l3 116h-12z", second, op(0.9)) +
      both(half) +
      // The big wing: flap over main plane.
      fill("M-84-192h168v24c-46 7-122 7-168 0z", `url(#${id}w)`) + fill("M-84-192h168v10h-168z", second) + fill("M-84-164c46 8 122 8 168 0v16c-46 9-122 9-168 0z", `url(#${id}b)`) + line("M-84-163c46 8 122 8 168 0", "#d9f6ff", 2, op(0.7)) +
      plate(-6, -192, 12, 48, 3, "#0c1526") + fill("M-8-146h5l-4 44h-5zM8-146h-5l4 44h5z", "#1b2840") +
      // Gearbox, exhaust, rain light.
      fill("M-44-104h88l10 46h-108z", "#0d1424") + `<circle cy="-96" r="15" fill="#26344f"/><circle cy="-96" r="10" fill="#04060c"/>` + fill("M-86-86c40-12 132-12 172 0v7c-40-11-132-11-172 0z", `url(#${id}b)`) +
      // The floor's tunnels.
      fill("M-112-20c4-34 26-52 60-54h104c34 2 56 20 60 54v8h-224z", `url(#${id}f)`) + line("M-84-12c0-24 8-40 20-50M-58-12c0-24 4-42 12-54M-32-12v-56M84-12c0-24-8-40-20-50M58-12c0-24-4-42-12-54M32-12v-56", "#31425f", 3) + fill("M-112-20c4-34 26-52 60-54h104c34 2 56 20 60 54l-5 1c-5-30-24-46-56-48h-102c-32 2-51 18-56 48z", trim, op(0.85)) +
      `<circle cy="-50" r="58" fill="url(#${id}l)"/>` + plate(-7, -70, 14, 42, 3, "#3a0a0c") + line("M0-65v32", "#ff5148", 8, ' stroke-dasharray="6 3"') + line("M0-64v30", "#ffd7d2", 2.6, ' stroke-dasharray="4 5"'),
  };
}

/* ---- Tennis ------------------------------------------------------------------------------ */

/** A racket standing on its handle, 210 tall. */
export function racket(id, { frame = ["#c9ff6b", "#8fd03a", "#3f6d17"], grip = "#1f3f73" } = {}) {
  const strings = [];
  for (let x = -36; x <= 36; x += 7.2) { const y = 54 * Math.sqrt(1 - (x * x) / (43 * 43)); strings.push(`M${n(x)} ${n(-150 - y)}V${n(-150 + y)}`); }
  for (let y = -48; y <= 48; y += 7.4) { const x = 42 * Math.sqrt(1 - (y * y) / (55 * 55)); strings.push(`M${n(-x)} ${n(-150 + y)}H${n(x)}`); }
  return {
    defs: linear(`${id}f`, [[0, frame[0]], [0.5, frame[1]], [1, frame[2]]], [0, 0, 1, 0.7]) + linear(`${id}g`, [[0, mix(grip, "#ffffff", 0.35)], [0.45, grip], [1, mix(grip, ink, 0.55)]], [0, 0, 1, 0]),
    body:
      `<ellipse cy="-150" rx="42" ry="54" fill="#0b1526"${op(0.32)}/>` + line(strings.join(""), "#eef6ff", 1.3, op(0.85)) +
      line("M-26-103c8 18 18 28 22 42M26-103c-8 18-18 28-22 42", `url(#${id}f)`, 8, ' stroke-linecap="round"') +
      `<ellipse cy="-150" rx="44" ry="56" fill="none" stroke="${frame[2]}" stroke-width="10"/><ellipse cx="-.8" cy="-150.800" rx="44" ry="56" fill="none" stroke="url(#${id}f)" stroke-width="7.500"/>` +
      line("M-40-172c5-18 16-29 30-33", "#ffffff", 2.6, `${op(0.8)} stroke-linecap="round"`) +
      plate(-7, -68, 14, 68, 3.500, `url(#${id}g)`) + line(range(8).map((index) => `M-7 ${n(-60 + index * 7.6)}l14-4`).join(""), mix(grip, ink, 0.45), 1.600, op(0.7)) + plate(-8, -5, 16, 6, 2.500, mix(grip, ink, 0.35)),
  };
}
