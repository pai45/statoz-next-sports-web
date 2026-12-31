/**
 * Quiz covers: one picture for each way of playing, in each sport's own kit.
 * They are 220 by 160 in three layers, so the middle or front one can move.
 * On a cover the title sits over the top left, and the last 20 units at the
 * right and the bottom are trimmed, so nothing that matters goes there.
 */
import { at, basketball, cricketBall, dice, fill, football, ink, line, linear, mix, n, op, poly, radial, range, svg, tennisBall } from "./kit.mjs";
import { cup, plate, racket, stumps } from "./props.mjs";
import { arrowUp, bust, crest, number, query, shade, wheel } from "./people.mjs";

export const size = [220, 160];
const [W, H] = size;
/** Where things stand. */
const [C, G] = [110, 126];

const ballFor = { football: (id, r, more) => football(id, r, more), cricket: (id, r, more) => cricketBall(id, r, more), basketball: (id, r, more) => basketball(id, r, more), tennis: (id, r, more) => tennisBall(id, r, more), motorsport: (id, r) => wheel(id, r) };
const oval = (x, y, rx, ry, colour, more = "") => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${colour}"${more}/>`;
const ring = (x, y, rx, ry, colour, width, more = "") => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="none" stroke="${colour}" stroke-width="${n(width)}"${more}/>`;
const cut = (x, y, w, h, c) => `M${n(x + c)} ${n(y)}H${n(x + w)}V${n(y + h - c)}L${n(x + w - c)} ${n(y + h)}H${n(x)}V${n(y + c)}z`;
const still = { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 };
/** Keyframes: each is a time and what differs from standing still. */
const move = (...steps) => steps.map(([when, pose = {}]) => ({ at: when, ...still, ...pose }));

/* ---- The round stage under everything -------------------------------------------------- */

const floors = {
  football: { top: ["#1c7a58", "#2f9a70"], lines: (u, v) => line(`M${u(0)} ${v(-1)}V${v(1)}`, "#e4f3ee", 1.2, op(0.75)) + ring(C, G, 27, 5.200, "#e4f3ee", 1.2, op(0.75)) },
  cricket: { top: ["#1c7448", "#2f9259"], lines: (u, v) => poly([[u(-0.86), v(-0.3)], [u(0.86), v(-0.3)], [u(0.9), v(0.36)], [u(-0.9), v(0.36)]], "#d3b06f") + line(`M${u(-0.66)} ${v(-0.3)}L${u(-0.7)} ${v(0.36)}M${u(0.66)} ${v(-0.3)}L${u(0.7)} ${v(0.36)}`, "#fff8ea", 1.2, op(0.85)) },
  basketball: { top: ["#b9733c", "#e2a05c"], lines: (u, v) => line(range(11).map((index) => `M${u(-0.9 + index * 0.18)} ${v(-1)}L${u((-0.9 + index * 0.18) * 1.12)} ${v(1)}`).join(""), "#7a451f", 0.7, op(0.5)) + poly([[u(-0.34), v(-1)], [u(0.34), v(-1)], [u(0.4), v(0.4)], [u(-0.4), v(0.4)]], "#c9541c") + line(`M${u(-0.34)} ${v(-1)}L${u(-0.4)} ${v(0.4)}H${u(0.4)}L${u(0.34)} ${v(-1)}`, "#fff3e2", 1.2, op(0.85)) },
  tennis: { top: ["#1f58ab", "#3b82dd"], lines: (u, v) => line(`M${u(-0.7)} ${v(-0.62)}H${u(0.7)}L${u(0.78)} ${v(0.62)}H${u(-0.78)}zM${u(-0.76)} ${v(0)}H${u(0.76)}`, "#f6fbff", 1.2, op(0.85)) },
  motorsport: { top: ["#2c3854", "#46557a"], lines: (u, v) => range(2).flatMap((row) => range(12).map((index) => ((row + index) % 2 ? fill(`M${u(-0.72 + index * 0.12)} ${v(0.18 + row * 0.26)}h${n(0.12 * 80)}v${n(0.26 * 13)}h${n(-0.12 * 80)}z`, "#f4f8fc", op(0.9)) : ""))).join("") },
  none: { top: ["#22365f", "#3a5590"], lines: () => "" },
};

function stage(sport, accent, { rx = 80, ry = 13, deep = 9 } = {}) {
  const { top, lines } = floors[sport];
  const u = (value) => n(C + value * rx);
  const v = (value) => n(G + value * ry);
  const kerb = sport === "motorsport" ? ring(C, G, rx - 3, ry - 1.2, "#f4f8fc", 3) + ring(C, G, rx - 3, ry - 1.2, "#e23b30", 3, ' stroke-dasharray="9 9"') : "";
  return {
    defs: radial("pool", [[0, accent, 0.5], [0.5, accent, 0.16], [1, accent, 0]]) + linear("side", [[0, "#40558a"], [0.5, "#1d2a49"], [1, "#0a1020"]]) + linear("top", [[0, top[0]], [1, top[1]]]) + `<clipPath id="disc"><ellipse cx="${C}" cy="${G}" rx="${rx - 1}" ry="${ry - 0.500}"/></clipPath>`,
    body:
      oval(C, G + deep, rx + 22, ry + 12, "url(#pool)") + `<path d="M${n(C - rx)} ${G}v${deep}a${rx} ${ry} 0 0 0 ${rx * 2} 0v${-deep}z" fill="url(#side)"/>` + `<path d="M${n(C - rx)} ${n(G + deep * 0.55)}a${rx} ${ry} 0 0 0 ${rx * 2} 0" fill="none" stroke="${accent}" stroke-width="1.600"${op(0.75)}/>` +
      oval(C, G, rx, ry, "url(#top)") + `<g clip-path="url(#disc)">${lines(u, v)}${oval(C, G, 34, 7, ink, op(0.34))}</g>` + kerb + ring(C, G, rx, ry, accent, 1.8),
  };
}

/** A soft light behind the main thing. */
const halo = (accent, y = 66, r = 74, strength = 0.42) => ({ defs: radial("halo", [[0, accent, strength], [0.45, accent, strength * 0.4], [1, accent, 0]]), body: `<circle cx="${C}" cy="${y}" r="${r}" fill="url(#halo)"/>` });

const page = (...parts) => svg(W, H, parts.map((part) => part.defs ?? "").join(""), parts.map((part) => typeof part === "string" ? part : part.body ?? "").join(""));

/* ---- Daily Quiz: beat the clock ----------------------------------------------------------- */

function daily(sport, accent) {
  const y = 74;
  const small = 0.9;
  const ball = ballFor[sport]("ball", 30, sport === "football" ? { turn: [14, 20, 4] } : {});
  const metal = linear("metal", [[0, "#f4f8fc"], [0.3, "#a9bbd4"], [0.55, "#5d7199"], [1, "#1c2946"]], [0.1, 0, 0.85, 1]) + linear("lip", [[0, "#24355a"], [1, "#8fa3c2"]], [0.1, 0, 0.85, 1]);
  const ticks = (count, r, long, width, more) => line(range(count).map((index) => { const a = (index / count) * Math.PI * 2; return `M${n(Math.sin(a) * r)} ${n(-Math.cos(a) * r)}L${n(Math.sin(a) * (r + long))} ${n(-Math.cos(a) * (r + long))}`; }).join(""), "#dfeaf7", width, more);
  const button = (angle, w, tall, more = "") => `<g transform="rotate(${angle})">${plate(-w * 0.3, -57, w * 0.6, 12, 1.5, "#5d7199")}${plate(-w / 2, -56 - tall, w, tall, 2.600, "url(#metal)")}${more}</g>`;
  const grips = line(range(4).map((index) => `M${n(-6 + index * 4)} -64v7`).join(""), "#33456a", 1.2, op(0.8));
  const watch = `<g transform="translate(${C} ${y}) rotate(9) scale(${small})">` +
    `<circle cy="-67" r="8.500" fill="none" stroke="url(#metal)" stroke-width="3.600"/>` + button(0, 18, 9, grips) + button(-40, 12, 6) + button(40, 12, 6, plate(-6, -62, 12, 2.500, 1.2, accent)) +
    `<circle r="51" fill="url(#metal)"/><circle r="46" fill="url(#lip)"/><circle r="44.500" fill="#0b1326"/>` +
    // The last seconds are lit.
    `<circle r="38" fill="none" stroke="#1c2a4a" stroke-width="8"/><circle r="38" fill="none" stroke="${accent}" stroke-width="8" stroke-dasharray="${n((38 * Math.PI * 2 * 100) / 360)} 400" transform="rotate(-190)"/>` + ticks(60, 35, 4, 0.7, op(0.5)) + ticks(12, 34.500, 7, 1.7) +
    `<g transform="rotate(-9)">${ball.body}</g>` + "</g>";
  // Rushing past, from the left.
  const speed = line("M34 52h22M24 66h28M32 80h20M40 94h14", accent, 2.6, `${op(0.7)} stroke-linecap="round"`);
  const hand = `<g transform="translate(${C} ${y}) rotate(-28) scale(${small})"><path d="M-2.600 11L-1.400-39h2.800L2.600 11z" fill="${ink}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/><path d="M-2.600 11L-1.400-39h2.800L2.600 11z" fill="#ffffff"/><circle r="6" fill="${ink}"/><circle r="4.600" fill="${accent}"/><circle r="1.600" fill="#ffffff"/></g>`;
  const glass = `<g transform="translate(${C} ${y}) scale(${small})"><path d="M-33-27a43 43 0 0 1 42-15.500c-20 3-33 14-40 30-3-4-4-9-2-14.500z" fill="#ffffff"${op(0.18)}/></g>`;
  return {
    pivot: [C, y],
    layers: [
      { id: "setting", art: page(halo(accent, y), stage(sport, accent), { body: speed }) },
      { id: "subject", art: page({ defs: metal + ball.defs }, { body: watch }) },
      { id: "action", art: page({ body: hand + glass }), frames: move([0], [0.14], [0.2, { rotate: 60 }], [0.32, { rotate: 60 }], [0.38, { rotate: 120 }], [0.5, { rotate: 120 }], [0.56, { rotate: 180 }], [0.68, { rotate: 180 }], [0.74, { rotate: 240 }], [0.86, { rotate: 240 }], [0.94, { rotate: 360 }], [1, { rotate: 360 }]) },
    ],
  };
}

/* ---- Knowledge Arena: the big question ------------------------------------------------------ */

const flagpole = (cloth) => plate(-1.2, -66, 2.4, 66, 1.2, "#c9d6e6") + cloth;
const besides = {
  football: () => ({ body: flagpole(fill("M1.200-65l27 8-27 9z", "#ff8904") + fill("M1.200-65l27 8-27 1z", "#ffb866")) }),
  cricket: () => { const set = stumps("wicket", 48); return { defs: set.defs, body: set.body }; },
  basketball: () => ({ body: plate(-1.6, -78, 3.2, 78, 1.2, "#50648a") + plate(-19, -88, 38, 26, 1.500, "#dff0ff", op(0.35)) + `<rect x="-19" y="-88" width="38" height="26" rx="1.500" fill="none" stroke="#f4f8fc" stroke-width="2"/><rect x="-7" y="-79" width="14" height="12" fill="none" stroke="#ff7a2c" stroke-width="1.600"/>` + line("M-8-64l3 14M-3-64l1 14M3-64l-1 14M8-64l-3 14M-7-60l12 6M7-60l-12 6", "#f4f8fc", 1, op(0.85)) + `<ellipse cy="-65" rx="9" ry="2.600" fill="none" stroke="#ff7a2c" stroke-width="2.200"/>` }),
  tennis: () => { const one = racket("racket"); return { defs: one.defs, body: `<g transform="rotate(12) scale(.36)">${one.body}</g>` }; },
  motorsport: () => ({ body: flagpole(`<g transform="translate(1.200 -65)">${fill("M0 0h30v22h-30z", "#f4f8fc")}${fill(range(12).map((index) => { const row = Math.floor(index / 3); const x = (index % 3) * 10 + (row % 2) * 5; return `M${x} ${n(row * 5.5)}h5v5.500h-5z`; }).join(""), "#0c1526")}</g>`) }),
};

function paths(sport, accent) {
  const pale = mix(accent, "#ffffff", 0.55);
  const deep = mix(accent, ink, 0.62);
  const mark = (colour, width, more = "") => `<path d="${query}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linejoin="round"${more}/>`;
  const place = (body) => at(C, 74, 1, body);
  const ball = ballFor[sport]("ball", 14.500);
  const beside = besides[sport]();
  const prize = cup("prize");
  const flight = move([0], [0.12], [0.22, { y: -13 }], [0.32], [0.4, { y: -6 }], [0.48], [1]);
  return {
    pivot: [C, G],
    layers: [
      { id: "setting", art: page(halo(accent), stage(sport, accent), { defs: prize.defs + (beside.defs ?? ""), body: at(52, 123, 0.31, prize.body) + at(sport === "basketball" ? 178 : 170, 123, 0.92, beside.body) }) },
      {
        id: "subject",
        art: page({
          defs: linear("face", [[0, pale], [0.5, accent], [1, mix(accent, ink, 0.3)]], [0, -72, 0, 28], true) + linear("bed", [[0, deep], [1, mix(accent, ink, 0.8)]], [0, -72, 0, 28], true),
          body: place(range(5).map((index) => `<g transform="translate(${n(5 - index)} ${n(5 - index)})">${mark(deep, 23)}</g>`).join("") + mark(pale, 23) + mark("url(#face)", 21) + mark("url(#bed)", 13.500) + mark(accent, 10, op(0.45)) + mark("#ffffff", 4.6, ' stroke-dasharray=".1 8.100" stroke-linecap="round"')),
        }),
      },
      { id: "action", art: page({ defs: ball.defs, body: oval(C + 1, G + 1, 15, 3.600, ink, op(0.5)) + at(C + 1, G - 13, 1, ball.body) }), frames: flight },
    ],
  };
}

/* ---- Guess the Player: someone in the tunnel, and the clubs behind them --------------------- */

const clubs = [["halves", ["#c23b3b", "#f4f8fc"]], ["stripes", ["#1f6fb8", "#f4f8fc"]], ["sash", ["#1f8a68", "#f0c04a"]], ["chevron", ["#e08a2c", "#1b2f57"]]];

function mystery(sport, accent) {
  const pale = mix(accent, "#ffffff", 0.7);
  const depth = 6;
  const tunnel = range(depth).map((index) => { const t = index / (depth - 1); const [x0, x1, y0, y1, c] = [50 + 34 * t, 166 - 34 * t, 6 + 25 * t, 121 - 14 * t, 15 - 8 * t]; return fill(`M${n(x0 + c)} ${n(y0)}H${n(x1 - c)}L${n(x1)} ${n(y0 + c)}V${n(y1)}H${n(x0)}V${n(y0 + c)}z`, index === depth - 1 ? "url(#end)" : mix(mix(accent, ink, 0.86), pale, t ** 1.5)) + line(`M${n(x0)} ${n(y1)}V${n(y0 + c)}L${n(x0 + c)} ${n(y0)}H${n(x1 - c)}L${n(x1)} ${n(y0 + c)}V${n(y1)}`, index % 2 ? pale : accent, 2 - t, op(0.55 + 0.45 * t)); }).join("");
  const spinning = sport === "basketball" ? basketball("spin", 11.500) : null;
  const badges = clubs.map(([kind, colours], index) => crest(`club${index}`, kind, colours));
  const spots = [[39, 116], [86, 122], [134, 122], [181, 116]];
  return {
    pivot: [C, 118],
    layers: [
      {
        id: "setting",
        art: page(halo(accent, 62, 84, 0.5), stage("none", accent), {
          defs: radial("end", [[0, "#ffffff"], [0.6, "#ffffff"], [1, pale]], [108, 70, 48]) + radial("bloom", [[0, "#ffffff", 0.85], [0.4, pale, 0.4], [1, accent, 0]], [108, 68, 62]) + linear("spill", [[0, "#ffffff", 0.8], [1, accent, 0]]) + linear("jamb", [[0, "#50648a"], [1, "#141d32"]]),
          body: fill("M60 0h96l16 16v107h-128v-107z", "url(#jamb)") + line("M44.500 120v-103.500l15.500-16h96l15.500 16v103.500", "#c9d6e6", 1, op(0.6)) + tunnel +
            poly([[84, 107], [132, 107], [166, 121], [50, 121]], mix(accent, "#ffffff", 0.45)) + `<circle cx="108" cy="68" r="62" fill="url(#bloom)"/>` + poly([[56, 121], [160, 121], [186, 138], [30, 138]], "url(#spill)"),
        }),
      },
      { id: "subject", art: page({ defs: spinning?.defs, body: at(C, 124, 0.93, shade(sport, "#ffffff") + (spinning ? at(59, -107, 1, spinning.body) : "")) + at(C, 92, 0.42, `<path d="${query}" fill="none" stroke="${accent}" stroke-width="15" stroke-linecap="round"/><circle cx="1" cy="39" r="9" fill="${accent}"/>`) }), frames: move([0], [0.3], [0.55, { scale: 1.035 }], [0.72, { scale: 1.035 }], [1]) },
      {
        id: "action",
        art: page({ defs: badges.map((one) => one.defs).join(""), body: line("M39 116Q62 126 86 122T134 122T181 116", ink, 5, op(0.5)) + line("M39 116Q62 126 86 122T134 122T181 116", pale, 2.400, ' stroke-dasharray=".1 5.500" stroke-linecap="round"') + badges.map((one, index) => at(...spots[index], 0.72, one.body)).join("") }),
        frames: move([0], [0.3], [0.5, { y: -2.5 }], [0.75, { y: -2.5 }], [1]),
      },
    ],
  };
}

/* ---- Who Are Ya: a photo that is not sharp yet ------------------------------------------------ */

const portraits = {
  football: { wall: ["#16305c", "#7fc4f2"], hair: "#24140f", skin: "#d99a72", shirt: "#c9344a", trim: "#f6e9ea", stripes: true },
  cricket: { wall: ["#14463f", "#8fe0c0"], hair: "#1f3f9f", skin: "#bd7d54", shirt: "#2f6fe0", trim: "#ff9a3c", cap: true },
  basketball: { wall: ["#33205c", "#c9a6ff"], hair: "#130c0d", skin: "#9a6040", shirt: "#f0b429", trim: "#5b3f93", vest: true },
};
/** The colour of a portrait at a point, 0 to 1 across and down, sampled into blocks. */
function portraitAt(sport, x, y) {
  const { wall, hair, skin, shirt, trim, stripes, cap, vest } = portraits[sport];
  const light = Math.max(0, 1 - Math.hypot(x - 0.72, y - 0.2) * 1.25);
  const side = x > 0.56 ? mix("#000000", skin, 0.62) : skin;
  const dx = (x - 0.5) / 0.25;
  if (y > 0.74 - 0.06 * (1 - Math.min(1, Math.abs(x - 0.5) * 2.4))) {
    const slope = 0.74 + Math.max(0, Math.abs(x - 0.5) - 0.16) ** 2 * 1.1;
    if (y > slope && Math.abs(x - 0.5) < 0.47) {
      if (Math.abs(x - 0.5) < 0.12 && y < 0.8) return mix(skin, "#1a1020", 0.35);
      if (vest) return Math.abs(x - 0.5) > 0.3 ? side : y < 0.86 && Math.abs(Math.abs(x - 0.5) - 0.22) < 0.05 ? trim : x > 0.56 ? mix(shirt, "#000000", 0.22) : shirt;
      const base = stripes && Math.floor(x * 9 + 0.5) % 2 ? trim : cap && Math.abs(x - 0.5) > 0.3 ? trim : shirt;
      return x > 0.56 ? mix(base, "#000000", 0.24) : base;
    }
  }
  if (Math.abs(x - 0.5) < 0.11 && y > 0.58 && y < 0.8) return mix(skin, "#1a1020", 0.45);
  const face = dx * dx + ((y - 0.42) / 0.27) ** 2;
  if (face < 1) {
    if (cap ? y < 0.33 : y < 0.27 || (Math.abs(dx) > 0.82 && y < 0.38)) return x > 0.56 ? mix(hair, "#000000", 0.25) : hair;
    if (Math.abs(y - 0.4) < 0.045 && Math.abs(Math.abs(dx) - 0.42) < 0.26) return mix(side, "#1a0f14", 0.55);
    if (Math.abs(y - 0.565) < 0.04 && Math.abs(dx) < 0.4) return mix(side, "#6b1f24", 0.4);
    return side;
  }
  if (dx * dx + ((y - 0.36) / 0.3) ** 2 < 1.14 && y < 0.36) return hair;
  return mix(wall[0], wall[1], Math.min(1, light * 0.9 + 0.08));
}

function photo(sport, accent) {
  const [cw, ch, across, down] = [80, 106, 11, 14];
  const lean = -7;
  const roll = dice(sport.length * 7);
  const [bw, bh] = [(cw - 6) / across, (ch - 6) / down];
  const cells = new Map();
  for (let row = 0; row < down; row++) for (let column = 0; column < across; column++) {
    // The average of a few points, as a real mosaic has.
    const seen = [0.25, 0.75].flatMap((u) => [0.25, 0.75].map((v) => portraitAt(sport, (column + u) / across, (row + v) / down)));
    const colour = mix(mix(mix(seen[0], seen[1], 0.5), mix(seen[2], seen[3], 0.5), 0.5), roll() > 0.5 ? "#ffffff" : "#000000", roll(0, 0.07));
    cells.set(colour, (cells.get(colour) ?? "") + `M${n(-cw / 2 + 3 + column * bw)} ${n(-ch / 2 + 3 + row * bh)}h${n(bw + 0.6)}v${n(bh + 0.6)}h${n(-bw - 0.6)}z`);
  }
  const ball = ballFor[sport]("ball", 15);
  const y = 66;
  const card = `<g transform="translate(${C} ${y}) rotate(${lean})">` + fill(cut(-cw / 2 + 4, -ch / 2 + 6, cw, ch, 11), ink, op(0.5)) + fill(cut(-cw / 2, -ch / 2, cw, ch, 11), "url(#frame)") + `<g clip-path="url(#inner)">${[...cells].map(([colour, data]) => fill(data, colour)).join("")}${fill(`M${-cw / 2} ${-ch / 2}h${n(cw * 0.62)}l${n(-cw * 0.5)} ${ch}h${n(-cw * 0.12)}z`, "#ffffff", op(0.1))}</g></g>`;
  // The open locker behind, its strip light on.
  const locker = fill("M58 4h110v118h-122v-106z", "url(#steel)") + fill("M64 10h98v108h-110v-96z", "url(#warm)") + line("M64 12h96", "#ffe6c2", 3, ' stroke-linecap="round"') + line("M52 118v-96l12-12h98v108", mix(accent, "#ffffff", 0.3), 1.600, op(0.8)) + fill("M168 4l14 6v104l-14 8z", "#1b2847") + line("M172 24v-6M172 34v-6M176 25v-6M176 35v-6", "#50648a", 1.600, ' stroke-linecap="round"');
  return {
    pivot: [C, y],
    layers: [
      { id: "setting", art: page(halo(accent, 62, 88, 0.42), stage("none", accent), { defs: linear("steel", [[0, "#50648a"], [1, "#16203a"]]) + radial("warm", [[0, "#ffb866"], [0.5, "#b3541a"], [1, "#3a1a12"]], [110, 14, 116]), body: locker }) },
      { id: "subject", art: page({ defs: linear("frame", [[0, "#ffffff"], [0.45, "#ffffff"], [0.75, mix(accent, "#ffffff", 0.35)], [1, accent]], [0, 0, 1, 1]) + `<clipPath id="inner"><path d="${cut(-cw / 2 + 3, -ch / 2 + 3, cw - 6, ch - 6, 9.5)}"/></clipPath>` + ball.defs, body: card + oval(163, 129, 15, 3.400, ink, op(0.5)) + at(163, 114, 1, ball.body) }) },
      // The scan that clears it, sliding down the photo.
      { id: "action", art: page({ defs: linear("scan", [[0, "#5cdfff", 0], [1, "#5cdfff", 0.55]]), body: `<g transform="translate(${C} ${y}) rotate(${lean})">${fill(`M${-cw / 2} -18h${cw}v16h${-cw}z`, "url(#scan)")}${line(`M${-cw / 2 - 4}-2h${cw + 8}`, "#eafaff", 2.200, ' stroke-linecap="round"')}</g>` }), frames: move([0, { y: -34, x: -4.2 }], [0.08, { y: -34, x: -4.2 }], [0.36, { y: 44, x: 5.4 }], [0.6, { y: 44, x: 5.4 }], [0.88, { y: -34, x: -4.2 }], [1, { y: -34, x: -4.2 }]) },
    ],
  };
}

/* ---- Football Grid: who played for both? -------------------------------------------------------- */

function grid(accent) {
  const [tile, gap] = [25, 3.5];
  const [left, top] = [73, 29];
  const pale = mix(accent, "#ffffff", 0.5);
  const spot = (index) => left + index * (tile + gap);
  const down = (index) => top + index * (tile + gap);
  const base = (column, row, colour, edge) => fill(cut(spot(column), down(row) + 3.5, tile, tile, 5), mix(accent, ink, 0.55)) + fill(cut(spot(column), down(row), tile, tile, 5), edge) + fill(cut(spot(column) + 1.1, down(row) + 1.1, tile - 2.2, tile - 2.2, 4.4), colour);
  const people = [[0, 0, { shirt: ["#ff6b57", "#a8252c"], hair: "#1d1515" }], [2, 0, { shirt: ["#ffd45c", "#c98a12"], hair: "#5a3a24", skin: "#d9a582" }], [1, 2, { shirt: ["#4fd39a", "#16694c"], skin: "#8a563c", hair: "#150f10" }], [0, 2, { shirt: ["#5cbcf0", "#1b5f94"], skin: "#b57a55" }]];
  const busts = people.map(([, , own], index) => bust(`p${index}`, "football", own));
  const side = [["halves", ["#c23b3b", "#f4f8fc"]], ["stripes", ["#1f6fb8", "#f4f8fc"]], ["hoops", ["#1f8a68", "#f4f8fc"]]].map(([kind, colours], index) => crest(`l${index}`, kind, colours));
  const over = [["sash", ["#1b2f57", "#f0c04a"]], ["quarters", ["#8fd7ef", "#1b2f57"]], ["chevron", ["#e08a2c", "#1b2f57"]]].map(([kind, colours], index) => crest(`t${index}`, kind, colours));
  const hero = bust("hero", "football", { shirt: ["#d9b0ff", "#7b3fc0"], skin: "#c98f6b" });
  const inside = (column, row, body, id) => ({ defs: `<clipPath id="${id}"><path d="${cut(spot(column) + 1.1, down(row) + 1.1, tile - 2.2, tile - 2.2, 4.4)}"/></clipPath>`, body: `<g clip-path="url(#${id})">${at(spot(column) + tile / 2, down(row) + tile, 0.205, body)}</g>` });
  const seated = people.map(([column, row], index) => inside(column, row, busts[index].body, `s${index}`));
  return {
    pivot: [spot(1) + tile / 2, down(1) + tile / 2],
    layers: [
      { id: "setting", art: page(halo(accent), stage("football", accent), { defs: linear("slab", [[0, "#2b3d69"], [1, "#121b32"]]), body: fill(cut(42, 3, 128, 119, 13), mix(accent, ink, 0.25)) + fill(cut(43.500, 4.500, 125, 116, 12), "url(#slab)") }) },
      {
        id: "subject",
        art: page({
          defs: [...busts, ...side, ...over, ...seated].map((one) => one.defs).join(""),
          // The row and the column that meet in the lit cell.
          body: fill(`M${n(spot(1) - 2)} ${n(top - 20)}h${n(tile + 4)}v${n(tile * 3 + gap * 2 + 24)}h${n(-tile - 4)}zM${n(left - 26)} ${n(down(1) - 2)}h${n(tile * 3 + gap * 2 + 28)}v${n(tile + 4)}h${n(-tile * 3 - gap * 2 - 28)}z`, accent, op(0.2)) +
            range(9).map((index) => { const [column, row] = [index % 3, Math.floor(index / 3)]; return people.some(([x, y]) => x === column && y === row) ? base(column, row, "#e9f1fb", "#ffffff") : column === 1 && row === 1 ? base(column, row, mix(accent, ink, 0.45), pale) : base(column, row, "#16213c", "#4a5f8f"); }).join("") +
            seated.map((one) => one.body).join("") + side.map((one, index) => at(left - 14, down(index) + tile / 2 + 1, 0.44, one.body)).join("") + over.map((one, index) => at(spot(index) + tile / 2, top - 11, 0.4, one.body)).join(""),
        }),
      },
      { id: "action", art: page({ defs: hero.defs + inside(1, 1, "", "h").defs, body: base(1, 1, "#f4e8ff", "#ffffff") + `<g clip-path="url(#h)">${at(spot(1) + tile / 2, down(1) + tile, 0.205, hero.body)}</g>` + `<path d="${cut(spot(1), down(1), tile, tile, 5)}" fill="none" stroke="${accent}" stroke-width="2"/>` }), frames: move([0], [0.55], [0.62, { y: -16, scale: 1.16, opacity: 0 }], [0.72, { y: -16, scale: 1.16, opacity: 0 }], [0.84, { y: -9, scale: 1.12 }], [0.92], [1]) },
    ],
  };
}

/* ---- Connections: four players, one hidden club ----------------------------------------------------- */

function connections(accent) {
  const pale = mix(accent, "#ffffff", 0.5);
  const [cx, cy] = [110, 66];
  const people = [
    { x: 58, y: 40, lean: -8, own: { shirt: ["#5cbcf0", "#1b5f94"] }, wall: "#23406e" },
    { x: 163, y: 36, lean: 7, own: { shirt: ["#ff6b57", "#a8252c"], skin: "#8a563c", hair: "#150f10" }, wall: "#4a2a4a" },
    { x: 56, y: 96, lean: 6, own: { shirt: ["#4fd39a", "#16694c"], skin: "#d9a582", hair: "#5a3a24" }, wall: "#1f4a4a" },
    { x: 165, y: 94, lean: -6, own: { shirt: ["#c79bff", "#6d3fb0"], skin: "#b57a55" }, wall: "#33335f" },
  ];
  const busts = people.map(({ own }, index) => bust(`p${index}`, "football", own));
  const snap = ({ x, y, lean, wall }, index) => `<g transform="translate(${x} ${y}) rotate(${lean})">${fill("M-19-23h40v49h-40z", ink, op(0.45))}${fill("M-20-25h40v49h-40z", "#f4f8fc")}${fill("M-16.500-21.500h33v33h-33z", wall)}<g clip-path="url(#pic)">${at(0, 13, 0.3, busts[index].body)}</g>${line("M-10 18h20", "#a9bbd4", 2.400, ' stroke-linecap="round"')}</g>`;
  const pin = ({ x, y, lean }) => { const a = (lean * Math.PI) / 180; return [x + Math.sin(a) * 21, y - Math.cos(a) * 21]; };
  const string = people.map((one) => { const [x, y] = pin(one); return `M${n(x)} ${n(y)}Q${n((x + cx) / 2)} ${n((y + cy) / 2 + 7)} ${cx} ${cy}`; }).join("");
  const club = crest("club", "halves", [mix(accent, "#7a4a00", 0.35), accent], "#fff6d6");
  return {
    pivot: [cx, cy],
    layers: [
      {
        id: "setting",
        art: page(halo(accent, 66, 90, 0.34), {
          defs: linear("edge", [[0, pale], [0.3, accent], [0.62, mix(accent, ink, 0.62)], [1, accent]], [0, 0, 1, 1]) + linear("board", [[0, "#2a3a62"], [1, "#101930"]]) + `<pattern id="holes" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r=".9" fill="#0a1120"/></pattern>`,
          body: fill(cut(20, 4, 182, 132, 15), "url(#edge)") + fill(cut(21.500, 5.500, 179, 129, 14), "url(#board)") + `<path d="${cut(26, 10, 170, 120, 11)}" fill="url(#holes)"/>`,
        }),
      },
      { id: "subject", art: page({ defs: busts.map((one) => one.defs).join("") + `<clipPath id="pic"><path d="M-16.500-21.500h33v33h-33z"/></clipPath>`, body: people.map(snap).join("") }) },
      { id: "action", art: page({ defs: club.defs + radial("lit", [[0, accent, 0.75], [0.5, accent, 0.22], [1, accent, 0]]), body: line(string, ink, 4, op(0.35)) + line(string, accent, 5, op(0.28)) + line(string, pale, 1.900, ' stroke-linecap="round"') + people.map((one) => { const [x, y] = pin(one); return `<circle cx="${n(x)}" cy="${n(y)}" r="4" fill="${accent}"/><circle cx="${n(x - 1)}" cy="${n(y - 1)}" r="1.400" fill="#ffffff"/>`; }).join("") + `<circle cx="${cx}" cy="${cy}" r="42" fill="url(#lit)"/>` + at(cx, cy, 0.98, club.body) + at(cx, cy + 1, 0.3, `<path d="${query}" fill="none" stroke="#3a2600" stroke-width="16" stroke-linecap="round"/><circle cx="1" cy="39" r="10" fill="#3a2600"/>`) }), frames: move([0], [0.3], [0.42, { scale: 1.04 }], [0.54], [0.66, { scale: 1.04 }], [0.78], [1]) },
    ],
  };
}

/* ---- Higher or Lower: a card you can see, and the next one ------------------------------------------- */

const walls = { football: ["#1c4a6e", "#2f86b8"], cricket: ["#1d3f7d", "#3f78d6"], basketball: ["#5a2f1c", "#c96a24"], tennis: ["#1f4f3c", "#3f9a5c"], motorsport: ["#4a1c26", "#b5323a"] };

function higher(sport, accent) {
  const who = bust("who", sport);
  const next = bust("next", sport);
  const [cw, ch] = [52, 74];
  const up = "#51ff94";
  const down = "#ff5f4a";
  const card = (edge, wall, face, foot, id) => fill(cut(-cw / 2 + 2.5, -ch / 2 + 4, cw, ch, 9), ink, op(0.5)) + fill(cut(-cw / 2, -ch / 2, cw, ch, 9), edge) + fill(cut(-cw / 2 + 2, -ch / 2 + 2, cw - 4, ch - 4, 8), wall) + `<g clip-path="url(#${id})">${face}</g>` + foot;
  const clip = (id) => `<clipPath id="${id}"><path d="${cut(-cw / 2 + 2, -ch / 2 + 2, cw - 4, ch - 4, 8)}"/></clipPath>`;
  const plinth = (x, y, colour) => fill(`M${x - 25} ${y}v${n(G - y)}a25 5 0 0 0 50 0v${n(y - G)}z`, "url(#lift)") + oval(x, y, 25, 5, "#3f5488") + ring(x, y, 25, 5, colour, 1.8);
  const [lx, rx] = [66, 134];
  const beam = (x, y, colour, id) => ({ defs: linear(id, [[0, colour, 0], [1, colour, 0.5]]), body: poly([[x - 25, y], [x + 25, y], [x + 31, y - 82], [x - 31, y - 82]], `url(#${id})`) });
  const lights = [beam(lx, 120, down, "bl"), beam(rx, 104, up, "br")];
  const arrow = (x, y, colour, way) => `<g transform="translate(${x} ${y}) scale(.72 ${n(way) === "1" ? ".72" : "-.72"})"><path d="${arrowUp}" fill="${ink}" stroke="${ink}" stroke-width="7" stroke-linejoin="round"${op(0.6)}/><path d="${arrowUp}" fill="${colour}" stroke="${colour}" stroke-width="3" stroke-linejoin="round"/><path d="M0-17l16 17h-9" fill="none" stroke="#ffffff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"${op(0.75)}/></g>`;
  return {
    pivot: [rx, 60],
    layers: [
      { id: "setting", art: page(halo(accent), stage(sport, accent), { defs: linear("lift", [[0, "#40558a"], [1, "#0f1830"]]) + lights.map((one) => one.defs).join(""), body: plinth(lx, 121, down) + plinth(rx, 105, up) + lights.map((one) => one.body).join("") }) },
      { id: "subject", art: page({ defs: who.defs + clip("ca") + linear("wa", [[0, walls[sport][1]], [1, walls[sport][0]]]) + linear("ea", [[0, "#ffffff"], [0.3, "#a9bbd4"], [1, "#3f5480"]], [0, 0, 1, 1]) + linear("fa", [[0, "#070c17", 0], [0.4, "#070c17", 0.9]]), body: at(lx, 76, 1, card("url(#ea)", "url(#wa)", at(0, 19, 0.46, who.body) + fill(`M${-cw / 2} 8h${cw}v30h${-cw}z`, "url(#fa)"), at(-14, 17, 0.86, number(84, "#ffffff", 3.6)), "ca")) }) },
      { id: "action", art: page({ defs: next.defs + clip("cb") + linear("wb", [[0, mix(accent, "#0d2a24", 0.25)], [1, "#1c6b52"]]) + linear("eb", [[0, "#ffffff"], [0.25, up], [1, mix(up, ink, 0.5)]], [0, 0, 1, 1]), body: at(rx, 54, 1, card("url(#eb)", "url(#wb)", `<g${op(0.92)}>${at(0, 38, 0.6, next.body.replace(/fill="(?!none)[^"]*"/g, 'fill="#0a1424"').replace(/stroke="[^"]*"/g, 'stroke="#0a1424"'))}</g>`, at(0, -2, 0.5, `<path d="${query}" fill="none" stroke="#ffffff" stroke-width="15" stroke-linecap="round"/><circle cx="1" cy="40" r="9.500" fill="#ffffff"/>`), "cb")) + arrow(176, 38, up, 1) + arrow(176, 76, down, -1) }), frames: move([0], [0.3], [0.42, { y: -7 }], [0.56, { y: -7 }], [0.72, { y: 7 }], [0.86, { y: 7 }], [1]) },
    ],
  };
}

/* ---- Football Bingo: the draw ----------------------------------------------------------------------- */

function bingo(accent) {
  const [bx, by, r] = [89, 58, 43];
  const one = football("one", 11.500, { turn: [20, 18, 0] });
  const two = football("two", 11.500, { turn: [-34, 60, 12] });
  const spots = [[-24, 22, 0], [0, 27, 40], [24, 21, 80], [-30, -1, 130], [-9, 6, 20], [14, 3, 200], [32, -1, 60], [-14, -16, 160], [8, -18, 110]];
  const balls = spots.map(([x, y, angle], index) => `<use href="#${index % 2 ? "b2" : "b1"}" transform="translate(${bx + x} ${by + y}) rotate(${angle})"/>`).join("");
  const [tile, gap] = [13.500, 2];
  const marked = [2, 4, 6, 1];
  const cells = range(9).map((index) => { const [x, y] = [-22.250 + (index % 3) * (tile + gap), -13 + Math.floor(index / 3) * (tile + gap)]; const on = marked.includes(index); return fill(`M${n(x)} ${n(y)}h${tile}v${tile}h${-tile}z`, on ? accent : "#d5dfec") + (on ? `<circle cx="${n(x + tile / 2)}" cy="${n(y + tile / 2)}" r="4" fill="#ffffff"/>` : line(`M${n(x + 4)} ${n(y + tile / 2)}h${n(tile - 8)}`, "#a9bbd4", 2, ' stroke-linecap="round"')); }).join("");
  const ticket = `<g transform="translate(160 92) rotate(9)">${fill("M-27-33h54v66h-54z", ink, `${op(0.5)} transform="translate(2.500 3.500)"`)}${fill("M-28-34h56v10a3.500 3.500 0 0 0 0 7v51h-56v-51a3.500 3.500 0 0 0 0-7z", "#f7fbff")}${fill("M-28-34h56v10a3.500 3.500 0 0 0-1 2h-54a3.500 3.500 0 0 0-1-2z", accent)}${line("M-14-29h28", "#ffffff", 2.600, ' stroke-linecap="round"')}${cells}${line("M18-8l-36 36", mix(accent, "#8a2f00", 0.55), 3, ' stroke-linecap="round"')}</g>`;
  const drawn = football("drawn", 14, { turn: [12, 26, 8] });
  return {
    pivot: [bx, by],
    layers: [
      { id: "setting", art: page(halo(accent), stage("football", accent), { defs: linear("gold", [[0, "#ffe9a8"], [0.4, "#f0b040"], [1, "#8a5312"]], [0, 0, 1, 0]) + radial("back", [[0, "#8fb8e8", 0.28], [0.8, "#8fb8e8", 0.14], [1, "#dff0ff", 0.4]]), body: fill(`M${bx - 27} 124c0-9 6-10 9-20h36c3 10 9 11 9 20-14 6-40 6-54 0z`, "url(#gold)") + oval(bx, 104, 21, 4, "#7a4a10") + `<circle cx="${bx}" cy="${by}" r="${r}" fill="url(#back)"/>` }) },
      { id: "subject", art: page({ defs: one.defs + two.defs + `<g id="b1">${one.body}</g><g id="b2">${two.body}</g>`, body: balls }), frames: move([0], [0.12], [0.3, { rotate: 14 }], [0.5, { rotate: -12 }], [0.7, { rotate: 6 }], [0.86], [1]) },
      { id: "action", art: page({ defs: drawn.defs + linear("glass", [[0, "#ffffff", 0.55], [0.3, "#ffffff", 0.06], [1, "#ffffff", 0.12]], [0, 0, 0.8, 1]) + linear("band", [[0, "#ffe9a8"], [0.4, "#f0b040"], [1, "#8a5312"]], [0, 0, 1, 0]), body: `<circle cx="${bx}" cy="${by}" r="${r}" fill="url(#glass)"${op(0.55)}/><circle cx="${bx}" cy="${by}" r="${r}" fill="none" stroke="#e8f6ff" stroke-width="2.200"${op(0.85)}/>` + line(`M${bx - 34} ${by - 12}c4-14 14-23 27-26`, "#ffffff", 4.200, `${op(0.8)} stroke-linecap="round"`) + line(`M${bx + 32} ${by + 18}c-3 8-9 14-15 17`, "#ffffff", 2.600, `${op(0.5)} stroke-linecap="round"`) + fill(`M${bx - 20} 97h40l4 9h-48z`, "url(#band)") + oval(bx, 16, 17, 4.500, "#8a5312") + oval(bx, 14.500, 17, 4.500, "url(#band)") + oval(bx, 14.500, 12.500, 3, "#1b2f57") + ticket + oval(39, 129, 14, 3.200, ink, op(0.5)) + at(39, 115, 1, drawn.body) }) },
    ],
  };
}

/* ---- Who gets which --------------------------------------------------------------------------------- */

const cyan = "#5cdfff";
const orange = "#ff8904";
const lime = "#51ff94";
export const covers = {
  "football-daily-quiz": () => daily("football", cyan), "cricket-daily-quiz": () => daily("cricket", cyan), "basketball-daily-quiz": () => daily("basketball", cyan), "tennis-daily-quiz": () => daily("tennis", cyan), "motorsport-daily-quiz": () => daily("motorsport", cyan),
  "football-quiz": () => paths("football", "#c27aff"), "cricket-quiz": () => paths("cricket", "#9ce8c3"), "basketball-quiz": () => paths("basketball", "#ffc08c"), "tennis-quiz": () => paths("tennis", "#d4e887"), "motorsport-quiz": () => paths("motorsport", "#f58aca"),
  "guess-player": () => mystery("football", "#ff94c1"), "cricket-guess-player": () => mystery("cricket", "#53d9ba"), "basketball-guess-player": () => mystery("basketball", "#e5a4ea"),
  "football-who-are-ya": () => photo("football", orange), "cricket-who-are-ya": () => photo("cricket", orange), "basketball-who-are-ya": () => photo("basketball", orange),
  "football-grid": () => grid("#c27aff"), "football-connections": () => connections("#fdc700"), "football-bingo": () => bingo("#ffb968"),
  "football-higher-lower": () => higher("football", lime), "cricket-higher-lower": () => higher("cricket", lime), "basketball-higher-lower": () => higher("basketball", lime), "tennis-higher-lower": () => higher("tennis", lime), "motorsport-higher-lower": () => higher("motorsport", lime),
};
