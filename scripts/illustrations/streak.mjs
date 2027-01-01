/**
 * Where the streak burns: the StatOz gate, our mark built as an arch as high as
 * a house, at the top of a flight of steps at night. The sports are carved into
 * it. Each view comes as two sheets of the same size: the gate in the cold, and
 * only the light the fire throws on it, which the page brightens and dims with
 * the real fire. The torch, the days and the rewards are the page's own, so the
 * middle and the steps stay quiet.
 *
 * `wide` is for a screen lying down, `tall` for one standing up. Both are 960
 * high and anchored to the bottom; a phone sees the middle 444 of `tall`.
 */
import { arc, camera, d, dice, fill, ink, line, linear, mix, n, op, poly, radial, range, svg } from "./kit.mjs";
import { mark, slash as slashes } from "./marks.mjs";

const H = 960;
const gold = "#ffc53d";
const flame = "#ff8904";
const cyan = "#5cdfff";
const steel = { rim: "#4d6596", pale: "#7f94c0", face: "#1d2a4b", side: "#151f3a", low: "#10182e", deep: "#0b1122", seam: "#0d1427" };

/* ---- Our marks ------------------------------------------------------------------------ */

const octagon = (r) => { const k = r * 0.42; return [[-k, -r], [k, -r], [r, -k], [r, k], [k, r], [-k, r], [-r, k], [-r, -k]]; };

/* ---- The sports, as they are cut in the stone -------------------------------------------- */

const ring = (points) => d(points.map(([x, y]) => [x * 100, y * 100]), true);
const polar = (r, degrees) => [r * Math.sin((degrees * Math.PI) / 180), -r * Math.cos((degrees * Math.PI) / 180)];
const disc = (r, x = 0, y = 0) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0z`;

/** Each is 200 across: what stands out, and what is cut back into it. */
const emblems = {
  football: {
    out: disc(96),
    cut: ring(range(5).map((i) => polar(0.36, i * 72))) + range(5).map((i) => ring([polar(0.7, i * 72), polar(0.79, i * 72 + 17), polar(0.98, i * 72 + 20), polar(1, i * 72), polar(0.98, i * 72 - 20), polar(0.79, i * 72 - 17)])).join(""),
    line: range(5).map((i) => d([polar(0.34, i * 72), polar(0.72, i * 72)].map(([x, y]) => [x * 100, y * 100])) + d([polar(0.79, i * 72 + 17), polar(0.79, i * 72 + 55)].map(([x, y]) => [x * 100, y * 100]))).join(""),
  },
  basketball: { out: disc(96), line: "M0-96V96M-96 0H96M-68-68C-24-36-24 36-68 68M68-68C24-36 24 36 68 68" },
  cricket: {
    out: "M-62-52h26V92h-26zM-13-52h26V92h-26zM36-52h26V92h-26zM-64-78h58v16h-58zM6-78h58v16H6z",
    line: "M-49-40V80M0-40V80M49-40V80",
  },
  tennis: {
    turn: 38,
    out: "M0-104c33 0 54 26 54 60 0 32-20 52-41 68V96h-26V24C-34 8-54-12-54-44c0-34 21-60 54-60z",
    cut: "M0-88c24 0 39 20 39 45S21 1 0 1s-39-19-39-44 15-45 39-45zM-9 13Q0 17 9 13L0 30z",
    strings: "M-26-78V-9M-9-86V0M9-86V0M26-78V-9M-37-62H37M-39-45H39M-37-28H37M-29-12H29",
  },
  motorsport: { move: "translate(0 82) scale(1.780)", out: "M-50-30c-4-38 18-60 52-60 32 0 52 20 52 50 0 6-1 11-3 16l-5 14c-2 6-6 10-13 10h-58c-15 0-23-12-25-30z", cut: "M4-62c20-3 40 1 49 14 2 6 1 14-1 21-14 5-30 7-46 6-8-1-12-8-12-20 0-12 3-20 10-21z", line: "M-49-18C-30-14-14-14 0-17M-34-68C-18-80 4-83 24-79" },
  cup: { out: "M-46-92h92v14h32c4 40-10 62-42 68-8 20-18 30-28 34v24h22v18h18V92h-96V66h18V48h22V24c-10-4-20-14-28-34-32-6-46-28-42-68h32z", cut: "M-46-62h-16c0 20 6 30 20 35-3-11-4-23-4-35zM46-62h16c0 20-6 30-20 35 3-11 4-23 4-35z", line: "M-28-76c0 34 6 56 16 70" },
};
/** `hollow` is what lies behind it: the ground it is cut back to. */
function emblem(name, x, y, size, colour, hollow, more = "") {
  const { out, cut = "", line: lines = "", strings = "", turn = 0, move = "" } = emblems[name];
  const body = fill(out, colour) + fill(cut, hollow) + line(strings, colour, 4) + line(lines, hollow, move ? 5 : 8, ' stroke-linecap="round"');
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${(size / 100).toFixed(3)})${turn ? ` rotate(${turn})` : ""}${move ? ` ${move}` : ""}"${more}>${body}</g>`;
}

/* ---- The two views -------------------------------------------------------------------------- */

const views = {
  wide: {
    w: 1920, horizon: 548, eye: 2.5, away: 16, unit: 62, fire: [960, 235], reach: 760,
    gate: { half: 8.9, high: 10.5, leg: 4.05, beam: 3.75, bend: 3.3, deep: 3.4, rows: [3.22, 3.97, 6.75], lintel: [1.55, 4.85, 8.9], jamb: [[4.85, 8.9], [4.85, 6.2, 7.55, 8.9], [4.85, 8.9]], slashes: [[6.72, 8.5, 0.52], [6.87, 3.6, 0.17]] },
    medals: { r: 1.1, spots: [[7.04, 5.36, "football", "basketball"], [7.04, 1.92, "cricket", "tennis"], [3.2, 8.62, "motorsport", "cup"]] },
    stairs: { half: 9.6, from: 13, deep: 1.25, drop: 0.22, count: 6, slab: 2.6 },
    lamps: [545, 760],
    banners: [[9.35, -2.2]],
  },
  tall: {
    w: 960, horizon: 486, eye: 2.6, away: 14, unit: 40, fire: [480, 170], reach: 460,
    gate: { half: 5.3, high: 13.7, leg: 2.75, beam: 2.45, bend: 2.5, deep: 3, rows: [2.75, 4.85, 6.95, 9.1, 11.25], lintel: [1.15, 2.55, 5.3], jamb: [[2.55, 5.3]], slashes: [[4.08, 5.9, 0.4], [4.08, 3.8, 0.4]] },
    medals: { r: 0.86, spots: [[4.02, 12.3, "football", "basketball"], [4.09, 10.17, "cricket", "tennis"], [4.09, 8.02, "motorsport", "cup"]] },
    stairs: { half: 6.4, from: 11.9, deep: 1.2, drop: 0.22, count: 7, slab: 2.7 },
    lamps: [215, 330],
    banners: [[6.6, -1.4], [9.9, -3.8]],
  },
};

function scene({ w, horizon, eye, away, unit, fire, reach, gate, medals, stairs, banners, lamps }) {
  const M = w / 2;
  const focal = unit * away;
  const cam = camera({ eye: [0, eye, -away], look: [0, eye, 0], fov: (Math.atan(H / 2 / focal) * 360) / Math.PI, w, h: H, lift: horizon - H / 2 });
  const px = (x, y, z = 0) => cam.to([x, y, z]);
  const cold = [];
  const lit = [];
  const page = (paint, more = "") => `<path d="M0 0h${w}v${H}H0z" fill="${paint}"${more}/>`;

  /* The sky: three beams a side, at the slant of our slashes, over a ground with its lamps on. */
  const beams = (from, wide, gap) => range(3).map((index) => { const x = from + index * (wide + gap); return poly([[x, horizon + 90], [x + wide, horizon + 90], [x + wide + 262, -20], [x + 262, -20]], "url(#beam)", op([0.9, 0.66, 0.42][index])); }).join("");
  const reachOut = gate.half * unit;
  cold.push(page("url(#sky)"));
  cold.push(beams(M - reachOut - 470, 92, 50), beams(M + reachOut - 150, 92, 50));
  cold.push(page("url(#dots)", ' mask="url(#fade)"'));
  const bowl = (side) => {
    const at = (x) => M + side * (reachOut * 0.6 + x);
    const roof = [[0, 74], [120, 58], [280, 30], [470, -10], [700, -66], [980, -140]];
    const top = roof.map(([x, y]) => [at(x), horizon + y - 34]);
    const under = roof.map(([x, y]) => [at(x), horizon + y * 0.72 - 4]);
    const mast = (x, foot, high) => { const [mx, my] = [at(x), horizon + foot]; return line(`M${n(mx)} ${n(my)}V${n(my - high)}`, "#22325a", 7) + poly([[mx - 34, my - high - 34], [mx + 34, my - high - 34], [mx + 28, my - high + 6], [mx - 28, my - high + 6]], "#22325a") + range(8).map((lamp) => `<path d="M${n(mx - 27 + (lamp % 4) * 14.4)} ${n(my - high - 28 + Math.floor(lamp / 4) * 15)}h10.500v10h-10.500z" fill="#cfeaff"${op(0.72)}/>`).join(""); };
    return (
      mast(lamps[0], 0, 176) + mast(lamps[1], -60, 205) +
      poly([...top, [at(980), H], [at(0), H]], "#121c36") + poly([...top, ...under.slice().reverse()], "#1b294c") + line(d(top), mix(cyan, "#1b294c", 0.45), 2.4) +
      // The way in: tall panes between the ribs, leaning like our slashes, most of them lit.
      range(34).map((index) => { const x = 20 + index * 28; const row = (y) => { const i = roof.findIndex(([edge]) => edge > x); const [a, b] = [roof[i - 1], roof[i]]; return horizon + (a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])) * 0.72 + y; }; const lean = 9 * side; return poly([[at(x) + 9, row(10)], [at(x) + 9 + 13, row(10)], [at(x) - 9 + 13, row(52)], [at(x) - 9, row(52)]], index % 6 === 4 ? "#1b294c" : lean && index % 3 === 1 ? "#35518a" : "#2a4070"); }).join("")
    );
  };
  cold.push(bowl(-1), bowl(1));
  // The square in front of it, down to the steps.
  cold.push(`<path d="M0 ${horizon + 52}h${w}V${H}H0z" fill="url(#square)"/>`, line(`M0 ${horizon + 52}h${w}`, "#2f4678", 2));

  /* The steps, from the far edge of the landing down to us. */
  const roll = dice(29);
  /** One flat tone for a whole stone, by how far the middle of it is from a point. The light has no edge but the stone's own. */
  const tones = [[0.2, "#6f3220", 1], [0.32, "#602e2a", 1], [0.45, "#4f2a37", 1], [0.6, "#3e2844", 1], [0.78, "#30284e", 0.95], [1, "#272a50", 0.8]];
  const toneAt = (share) => tones.find(([to]) => share + (roll() - 0.5) * 0.05 < to);
  const treads = range(stairs.count).map((index) => ({ y: -stairs.drop * index, back: index === 0 ? 3 : stairs.from - stairs.deep * (index - 1) - away, front: stairs.from - stairs.deep * index - away, half: stairs.half + index * 0.42 }));
  const last = treads.at(-1);
  cold.push(cam.fill([[-60, last.y - stairs.drop, last.back], [60, last.y - stairs.drop, last.back], [60, last.y - stairs.drop, -away + 1], [-60, last.y - stairs.drop, -away + 1]], "#0a1020"));
  for (const [index, { y, back, front, half }] of [...treads.entries()].reverse()) {
    const inner = treads[index - 1]?.half ?? half;
    const low = y - stairs.drop;
    cold.push(cam.fill([[-half, y, back], [half, y, back], [half, y, front], [-half, y, front]], index % 2 ? "#16213f" : "#182446"));
    cold.push(cam.fill([[-half, y, front], [half, y, front], [half, low, front], [-half, low, front]], "#0b1224"));
    cold.push(cam.line([[-half, y, front], [half, y, front]], "#40568a", 2.2, op([1, 0.9, 0.7, 0.5][index] ?? 0.35)));
    const slab = stairs.slab;
    const joints = range(Math.ceil((half * 2) / slab) + 2).map((step) => (step - Math.ceil(half / slab) - 0.5) * slab).filter((x) => x > -half && x < half);
    const cuts = [-half, ...joints, half];
    cold.push(line(cam.path(joints.map((x) => [[x, y, Math.min(back, 0)], [x, y, front]])), "#0f1831", 2));
    cuts.slice(1).forEach((right, step) => {
      const left = cuts[step];
      const [sx, sy] = cam.to([(left + right) / 2, y, (Math.min(back, 0) + front) / 2]);
      const tone = toneAt(Math.hypot(sx - M, (sy - px(0, 0)[1] - 24) * 1.9) / (reach * 0.92));
      if (tone) lit.push(cam.fill([[left + 0.03, y, Math.min(back, 0)], [right - 0.03, y, Math.min(back, 0)], [right - 0.03, y, front], [left + 0.03, y, front]], tone[1], op(tone[2] * 0.86)));
    });
    lit.push(cam.line([[-half, y, front], [half, y, front]], "url(#lip)", 2.8, op([1, 0.85, 0.5, 0.3][index] ?? 0.16)));
    // A trio of slashes let into the stone at both ends of every step.
    const [sx, sy] = cam.to([half - 1.05, y - stairs.drop * 0.5, front]);
    const size = cam.scale([0, y, front]) * 0.0062;
    if (inner) for (const side of [-1, 1]) cold.push(`<path d="${slashes}" transform="translate(${n(M + side * (sx - M))} ${n(sy)}) scale(${size.toFixed(3)})" fill="${mix(cyan, "#0b1224", 0.42)}"/>`);
  }

  /* The gate. Smaller ones stand behind it, one through the other. */
  const { half, high, leg, beam, bend, deep } = gate;
  const open = half - leg;
  const head = high - beam;
  const outline = (z, grow = 0) => {
    const [side, top, r] = [half + grow, high + grow, Math.max(0.2, bend + grow)];
    const turned = (cx, from, to) => arc(cx, top - r, r, from, to, 0, 12).map(([x, , y]) => [x, y, z]);
    return [[-side, 0, z], ...turned(-side + r, 180, 90), ...turned(side - r, 90, 0), [side, 0, z]];
  };
  const mouth = (z, grow = 0) => [[open + grow, 0, z], [open + grow, head + grow, z], [-open - grow, head + grow, z], [-open - grow, 0, z]];
  const whole = (z) => cam.shape([...outline(z), ...mouth(z)]);
  const beyond = [deep + 13, deep + 5.5];
  cold.push(cam.fill(mouth(deep), "#0a1020"));
  beyond.forEach((z, index) => {
    cold.push(fill(whole(z), mix("#0a1020", steel.side, 0.35 + index * 0.35)), cam.line(mouth(z), mix("#0a1020", steel.rim, 0.4 + index * 0.3), 2));
    lit.push(cam.line(mouth(z), flame, 2.4 + index, op(0.4 + index * 0.3)), cam.line(mouth(z, 0.35), gold, 1.4, op(0.25 + index * 0.2)));
  });
  // The floor of the way through.
  range(2).forEach((row) => range(3).forEach((step) => { const [z0, z1] = [(deep * row) / 2, (deep * (row + 1)) / 2]; const [left, right] = [-open + (step * 2 * open) / 3, -open + ((step + 1) * 2 * open) / 3]; lit.push(cam.fill([[left + 0.03, 0, z1 - 0.05], [right - 0.03, 0, z1 - 0.05], [right - 0.03, 0, z0], [left + 0.03, 0, z0]], ["#8a3f1e", "#5a2c2c"][row])); }));
  // How deep it is: the sides and the ceiling of the way through.
  const wall = (side, more) => cam.fill([[side * open, 0, 0], [side * open, head, 0], [side * open, head, deep], [side * open, 0, deep]], more);
  const ceiling = (paint) => cam.fill([[-open, head, 0], [open, head, 0], [open, head, deep], [-open, head, deep]], paint);
  cold.push(wall(-1, steel.low), wall(1, steel.low), ceiling(steel.deep));
  lit.push(wall(-1, "url(#wallL)"), wall(1, "url(#wallR)"), ceiling("url(#ceiling)"));
  for (const part of [1, 2]) { const z = (deep * part) / 3; cold.push(cam.line(mouth(z), steel.seam, 3)); lit.push(cam.line(mouth(z), "#2a141c", 2.4, op(0.8))); }

  cold.push(cam.fill([...outline(0, 0), ...mouth(0)], steel.seam));
  /*
   * It is built of blocks. Each has one tone of its own and a bevel, bright on the
   * sides that face the light: the sky in the cold, the fire when it burns.
   */
  const rows = [0.62, ...gate.rows, high];
  const stones = [];
  rows.slice(1).forEach((top, row) => {
    const low = rows[row];
    const lintel = low >= head - 0.01;
    const xs = lintel ? gate.lintel : gate.jamb[row % gate.jamb.length];
    xs.slice(1).forEach((right, step) => stones.push([xs[step], right, low, top], [-right, -xs[step], low, top]));
    if (lintel) stones.push([-xs[0], xs[0], low, top]);
  });
  const corner = (points) => `<clipPath id="stone">${`<path d="${cam.shape(points)}"/>`}</clipPath>`;
  const colds = [];
  const warms = [];
  for (const [left, right, low, top] of stones) {
    const [[x0, y1], [x1, y0]] = [px(left, low), px(right, top)];
    const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
    const inset = 3.4;
    const [l, r, t, b] = [x0 + inset / 2, x1 - inset / 2, y0 + inset / 2, y1 - inset / 2];
    const e = 0.075 * unit;
    const box = (g) => [[l + g, t + g], [r - g, t + g], [r - g, b - g], [l + g, b - g]];
    const side = (i) => { const [o, k] = [box(0), box(e)]; return [o[i], o[(i + 1) % 4], k[(i + 1) % 4], k[i]]; };
    colds.push(poly(box(0), mix("#25355f", "#192444", Math.min(1, Math.max(0, (cy - 40) / (H * 0.62) + (roll() - 0.5) * 0.34)))), poly(side(0), "#5470a8", op(0.6)), poly(side(3), "#4a649a", op(0.34)), poly(side(2), "#0a1022", op(0.6)), poly(side(1), "#0a1022", op(0.4)));
    const share = Math.hypot(cx - fire[0], cy - fire[1]) / reach;
    const tone = toneAt(share) ?? [1, "#2a294f", 0.4];
    warms.push(poly(box(0), tone[1], op(tone[2])));
    // Bevels: the two sides nearest the fire catch it.
    const facing = [[0, fire[1] < cy - 10], [1, fire[0] > cx + 10], [2, fire[1] > cy + 10], [3, fire[0] < cx - 10]];
    for (const [i, bright] of facing) warms.push(poly(side(i), bright ? "url(#edge)" : "#160f1c", op(bright ? 0.9 : 0.6)));
  }
  cold.push(`<g clip-path="url(#stone)">${colds.join("")}</g>`);
  lit.push(`<g clip-path="url(#stone)">${warms.join("")}</g>`);
  // The rim outside, and round the way through a band in two blues. Not cyan: half lit, it would go green.
  cold.push(cam.line(outline(0), steel.rim, 4));
  lit.push(cam.line(outline(0), "url(#edge)", 4));
  const band = 0.34;
  const frame = (from, to) => cam.shape([...mouth(0, to), ...mouth(0, from).reverse()]);
  cold.push(fill(frame(0, band), "#3a548f"), fill(frame(0, band * 0.36), "#7db2f2"), cam.line(mouth(0, band + 0.03), steel.seam, 3));
  lit.push(fill(frame(0, band), "url(#trim)"), fill(frame(0, band * 0.36), "url(#shine)"));
  // The feet.
  for (const side of [-1, 1]) {
    const foot = (out, y0, y1, z) => [[side * (open - out), y0, z], [side * (half + out), y0, z], [side * (half + out), y1, z], [side * (open - out), y1, z]];
    cold.push(cam.fill(foot(0.22, 0, 0.62, -0.3), steel.face), cam.fill([...foot(0.22, 0.62, 0.62, -0.3).slice(0, 2), [side * (half + 0.22), 0.62, 0], [side * (open - 0.22), 0.62, 0]], steel.rim), cam.line([[side * (open - 0.22), 0.62, -0.3], [side * (half + 0.22), 0.62, -0.3]], steel.pale, 2));
    lit.push(cam.fill(foot(0.22, 0, 0.62, -0.3), "#472a3c"), cam.line([[side * (open - 0.22), 0.62, -0.3], [side * (half + 0.22), 0.62, -0.3]], "url(#edge)", 3));
  }
  // Our slashes, cut into the corners and along the narrow course.
  for (const [x, y, size] of gate.slashes) for (const side of [-1, 1]) {
    const [cx, cy] = px(side * x, y);
    const cutIn = (paint, dy, more = "") => `<path d="${slashes}" transform="translate(${n(cx)} ${n(cy + dy)}) scale(${((size * unit) / 10).toFixed(3)})" fill="${paint}"${more}/>`;
    cold.push(cutIn("#5470a8", 1.6, op(0.7)), cutIn("#111a33", 0));
    lit.push(cutIn("url(#edge)", 1.6), cutIn("#1c1226", 0));
  }
  // The sports: an octagon let into the stone, as the days and the coins are.
  for (const [x, y, left, right] of medals.spots) for (const [side, sport] of [[-1, left], [1, right]]) {
    const [cx, cy] = px(side * x, y);
    const r = medals.r * unit;
    const shape = (size, dx = 0, dy = 0) => octagon(size).map(([ox, oy]) => [cx + ox + dx, cy + oy + dy]);
    cold.push(poly(shape(r, 0, r * 0.07), steel.seam), poly(shape(r), steel.rim), poly(shape(r * 0.93), steel.face), poly(shape(r * 0.8), "#0a1022"), poly(shape(r * 0.8, 0, r * 0.035), "#0f1830"));
    cold.push(emblem(sport, cx, cy + r * 0.05, r * 0.53, steel.seam, steel.seam), emblem(sport, cx, cy, r * 0.53, steel.pale, "#0f1830"));
    const size = r * 0.93;
    lit.push(poly(shape(r), "url(#edge)"), poly(shape(size), "#3f2942"), poly(shape(r * 0.8), "#120f1f"), poly(shape(r * 0.8, 0, r * 0.035), "#1c1628"));
    lit.push(emblem(sport, cx, cy + r * 0.05, r * 0.53, "#5a2408", "#5a2408"), emblem(sport, cx, cy, r * 0.53, `url(#gilt${Math.min(3, Math.floor((Math.hypot(cx - fire[0], cy - fire[1]) / reach) * 4.6))})`, "#1c1628"));
  }

  /* Banners on masts, out where a wide screen has room. */
  for (const [x, z] of banners) for (const side of [-1, 1]) {
    const ground = -stairs.drop * stairs.count;
    const at = (dx, y) => px(side * x + dx, y, z);
    const top = 8.2;
    const wide = 1.15;
    const [a, b] = [at(-wide, top), at(wide, top)];
    const long = 5.4;
    const cloth = [a, b, at(wide, top - long), at(0, top - long - 0.75), at(-wide, top - long)];
    const s = cam.scale([x, 0, z]);
    cold.push(line(d([at(0, ground), at(0, top + 0.7)]), "#2a3a63", s * 0.16), line(d([at(-wide - 0.18, top + 0.06), at(wide + 0.18, top + 0.06)]), "#4d6596", s * 0.13), poly([at(-0.2, top + 0.7), at(0, top + 1.3), at(0.2, top + 0.7)], steel.pale));
    cold.push(poly(cloth, "url(#cloth)"), poly([at(-wide, top), at(-wide * 0.45, top), at(-wide * 0.45, top - long - 0.41), at(-wide, top - long)], "#0c1428", op(0.32)), poly([at(wide * 0.62, top), at(wide, top), at(wide, top - long), at(wide * 0.62, top - long - 0.28)], "#ffffff", op(0.05)));
    cold.push(line(d([at(-wide, top - long), at(0, top - long - 0.75), at(wide, top - long)]), cyan, s * 0.09, op(0.8)));
    const [ex, ey] = at(0, top - 1.75);
    cold.push(`<g transform="translate(${n(ex)} ${n(ey)}) scale(${n(s * 0.82)})">${mark(cyan, "#45a7bf")}</g>`);
    const [tx, ty] = at(0, top - 4.15);
    cold.push(`<path d="${slashes}" transform="translate(${n(tx)} ${n(ty)}) scale(${(s * 0.042).toFixed(3)})" fill="${mix(cyan, "#173458", 0.35)}"/>`);
    // Only the edge towards the fire catches it.
    const near = -side;
    lit.push(poly([at(near * wide, top), at(near * wide * 0.5, top), at(near * wide * 0.5, top - long - 0.375), at(near * wide, top - long)], flame, op(0.2)), line(d([at(near * wide, top), at(near * wide, top - long)]), gold, s * 0.05, op(0.8)), line(d([at(near * 0.07, ground), at(near * 0.07, top - long - 0.72)]) + d([at(near * 0.07, top + 0.12), at(near * 0.07, top + 0.7)]), flame, s * 0.05, op(0.7)));
  }

  const [fx, fy] = fire;
  const round = (id, stops, r = reach) => radial(id, stops, [fx, fy, r]);
  const walls = [px(-open, 0), px(-open, 0, deep), px(open, 0), px(open, 0, deep)].map(([x]) => x);
  const defs = {
    cold:
      linear("square", [[0, "#17223f"], [0.4, "#0d152b"], [1, "#0a1020"]]) + linear("sky", [[0, "#070d1c"], [0.62, "#13203f"], [1, "#13203f"]], [0, 0, 0, H], true) + linear("beam", [[0, "#2c4680", 0], [0.55, "#2c4680", 0.5], [1, "#3a5a9c", 0.85]], [0, 0, 0, horizon + 90], true) +
      `<pattern id="dots" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M3 1.200l1.800 1.800-1.800 1.800-1.800-1.800zM9 7.200l1.800 1.800-1.800 1.800-1.800-1.800z" fill="#6f8fce" fill-opacity=".2"/></pattern>` + linear("fadeTo", [[0, "#000"], [0.3, "#333"], [0.6, "#fff"]]) + `<mask id="fade"><path d="M0 0h${w}v${H}H0z" fill="url(#fadeTo)"/></mask>` +
      corner([...outline(0), ...mouth(0)]) + linear("cloth", [[0, "#1f4a78"], [1, "#152c52"]]) + linear("night", [[0, ink, 0.5], [0.14, ink, 0], [0.82, ink, 0], [1, ink, 0.55]], [0, 0, 0, H], true),
    lit:
      corner([...outline(0), ...mouth(0)]) +
      round("edge", [[0, "#ffe9a8"], [0.22, "#f7b23c"], [0.5, "#d9781c", 0.85], [0.8, "#b4582a", 0.6], [1, "#b4582a", 0]], reach * 1.05) + round("trim", [[0, "#ff9a1f"], [0.3, "#dd6a16"], [0.62, "#a04420"], [1, "#6d3036"]], reach) + round("shine", [[0, "#fff0b8"], [0.28, gold], [0.62, "#e88a1c"], [1, "#b4582a"]], reach) +
      // In an emblem's own units: every one is lit from the same side as its neighbours.
      [["#ffce5c", "#e08a22"], ["#f0b545", "#c4701f"], ["#d3983c", "#a65a22"], ["#b98341", "#8a4d2c"]].map(([top, foot], index) => linear(`gilt${index}`, [[0, top], [1, foot]])).join("") +
      linear("wallL", [[0, "#a8481a"], [0.5, "#74301e"], [1, "#331a24"]], [walls[0], 0, walls[1], 0], true) + linear("wallR", [[0, "#a8481a"], [0.5, "#74301e"], [1, "#331a24"]], [walls[2], 0, walls[3], 0], true) + linear("ceiling", [[0, "#e07a1c"], [0.45, "#96401c"], [1, "#3a1c22"]], [0, px(0, head)[1], 0, px(0, head, deep)[1]], true) +
      radial("lip", [[0, "#ffe08a"], [0.4, gold, 0.9], [1, flame, 0]], [M, horizon + 260, reach]),
  };
  return { cold: svg(w, H, defs.cold, cold.join("") + page("url(#night)")), lit: svg(w, H, defs.lit, lit.join("")) };
}

/** Every sheet of both views, by file name. */
export const gates = () => Object.fromEntries(Object.entries(views).flatMap(([name, view]) => { const { cold, lit } = scene(view); return [[`gate-${name}`, cold], [`gate-${name}-lit`, lit]]; }));
