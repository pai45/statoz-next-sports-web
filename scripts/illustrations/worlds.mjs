/**
 * The sport backgrounds: each sport's own ground on a big night, seen from
 * where the game is decided. They stand behind home, the Quiz tab, the match
 * pages, the picks and the player pages, so the middle stays readable and the
 * light comes from the edges.
 */
import { arc, at, basketball, camera, card, cricketBall, crowd, d, dice, fill, flag, floor, football, held, hoop, ink, line, linear, n, offset, op, ovalEdge, paint, poly, radial, range, roundedEdge, scarf, shadow, strip, svg, tennisBall, turn } from "./kit.mjs";
import { bat, carRear, cup, helmet, plate, stumps } from "./props.mjs";

export const formats = { wide: [1440, 960], portrait: [480, 960] };

const navy = { night: "#070c17", air: "#101b33", haze: "#2a4674", tier: ["#1b2a49", "#0f182c"], steel: "#3a4c6b", pale: "#c9d6e6", cyan: "#5cdfff", board: ["#1d4866", "#10233d"] };
const looks = ["#1b2948", "#273962", "#131c33"];

/* ---- What every ground has ----------------------------------------------------------- */

/** Stands, crowd, boards, roof and lamps round an edge. Returns the parts, back to front. */
export function venue(cam, edge, { seed, tiers, boards, roof, accents, accent = navy.cyan, lampEvery = 5, prefix = "c", person, gap, some, block, things, count, size, clear, boxes = "#ffc27a" }) {
  const top = tiers[tiers.length - 1];
  const people = crowd(cam, edge, tiers, { seed, looks, accents, prefix, person, gap, some, block });
  const faces = tiers.map(({ out, y, rows, run, rise }) => strip(cam, edge, [out, y], [out + rows * run, y + rows * rise], "url(#tier)")).join("");
  const walls = tiers.map(({ out, y, rows, run, rise }, index) => {
    const next = tiers[index + 1];
    const back = [out + rows * run, y + rows * rise];
    // The dark gap under the tier above, with its lit rail.
    const high = (next ? next.y - 1.5 : roof ? roof.y - 1 : back[1] + 2) - back[1];
    const wall = next ? strip(cam, edge, back, [back[0], next.y], "#080e1b") : strip(cam, edge, back, [back[0], roof ? roof.y + 1 : back[1] + 2], "#080e1b");
    // Lit rooms along the back wall.
    const px = cam.scale([0, back[1], edge[Math.floor(edge.length / 2)].p[1] + back[0]]);
    const rooms = high > 0.9 && boxes ? cam.line(offset(edge, back[0], back[1] + Math.min(1.5, high * 0.6)), boxes, Math.min(0.5, high * 0.3) * px, `${op(0.42)} stroke-dasharray="${[0.9, 0.22, 0.9, 0.22, 0.9, 0.22, 0.9, 2.6].map((part) => n(px * part)).join(" ")}"`) : "";
    return wall + rooms;
  }).join("");
  const rails = tiers.slice(1).map(({ out, y }) => strip(cam, edge, [out, y - 1.5], [out, y], "url(#board)") + cam.line(offset(edge, out, y), accent, 2.5, op(0.85)) + cam.line(offset(edge, out, y - 0.75), accent, 4, `${op(0.4)} stroke-dasharray="26 20"`)).join("");
  const rim = boards ? strip(cam, edge, [boards.out, 0], [boards.out, boards.high], "url(#board)") + slashes(cam, edge, boards.out, boards.high * 0.22, boards.high * 0.8, { every: boards.every ?? 4.4, colour: "#dff6ff", bar: boards.bar }) + cam.line(offset(edge, boards.out, boards.high), accent, 3, op(0.9)) : "";
  let cover = "";
  let lamps = [];
  if (roof) {
    const outer = offset(edge, top.out + top.rows * top.run + 0.5, roof.y + roof.lean);
    const inner = offset(edge, roof.out, roof.y);
    cover = cam.fill([...outer, ...[...inner].reverse()], "url(#roof)");
    cover += line(cam.path(edge.map((_, index) => (index % 2 ? [outer[index], inner[index]] : [])).filter((pair) => pair.length)), "#243353", 3, op(0.9));
    cover += cam.line(offset(edge, roof.out, roof.y), "#50648a", 5) + cam.line(offset(edge, roof.out, roof.y - 0.8), "#2b3b5b", 4);
    lamps = edge.map(({ p, n: [nx, nz] }, index) => ({ at: [p[0] + nx * roof.out, roof.y - 0.5, p[1] + nz * roof.out], index })).filter(({ index }) => Math.abs(index - (edge.length - 1) / 2) % lampEvery === Math.floor(lampEvery / 2));
  }
  return { defs: people.defs, back: walls + faces, crowd: people.body + (things ? `<g${op(0.9)}>${held(people.seats, things, { seed: seed + 5, count, size, clear })}</g>` : ""), rails, boards: rim, roof: cover, lamps };
}

/** Along the boards: three slashes and a bar, again and again. */
function slashes(cam, edge, out, low, high, { every, colour, bar = 1.5 }) {
  const walk = [];
  const points = offset(edge, out, 0);
  let gone = 0;
  points.forEach((point, index) => { if (index) gone += Math.hypot(point[0] - points[index - 1][0], point[2] - points[index - 1][2]); walk.push(gone); });
  const place = (s) => { const index = Math.max(1, walk.findIndex((value) => value >= s)); const t = (s - walk[index - 1]) / (walk[index] - walk[index - 1] || 1); const [a, b] = [points[index - 1], points[index]]; return [a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t]; };
  const piece = (from, to, lean) => { const [a, b, c, e] = [from, to, to + lean, from + lean].map(place); return cam.shape([[a[0], low, a[1]], [b[0], low, b[1]], [c[0], high, c[1]], [e[0], high, e[1]]]); };
  let slash = "";
  let bars = "";
  const lean = (high - low) * 0.45;
  for (let s = 0.3; s < gone - every; s += every) {
    const [x, y, z] = cam.to([place(s)[0], low, place(s)[1]]);
    if (z < 1 || x < -160 || x > cam.w + 160 || y < -50) continue;
    for (let index = 0; index < 3; index++) slash += piece(s + index * lean * 0.95, s + index * lean * 0.95 + lean * 0.5, lean);
    bars += piece(s + lean * 4.2, s + lean * 4.2 + bar, 0);
  }
  return fill(slash, colour, op(0.62)) + fill(bars, colour, op(0.2));
}

/** Banks of lamps with their glow, and the beams they throw. */
export function lighting(cam, lamps, { aim, tint = "#dff3ff", size = 1.5, beams = 0.5 }) {
  const seen = lamps.map(({ at: point }) => ({ point, page: cam.to(point) })).filter(({ page: [x, y, z] }) => z > 1 && x > -80 && x < cam.w + 80 && y > -60 && y < cam.h * 0.7);
  const bank = seen.map(({ point, page: [x, y] }) => {
    const px = cam.scale(point) * size;
    return `<g transform="translate(${n(x)} ${n(y)})"><circle r="${n(px * 3.4)}" fill="url(#glow)"/><path d="M${n(-px)} ${n(-px * 0.3)}h${n(px * 2)}v${n(px * 0.62)}h${n(-px * 2)}z" fill="#31456c"/><path d="${range(4).map((index) => `M${n(-px * 0.9 + index * px * 0.46)} ${n(-px * 0.18)}h${n(px * 0.36)}v${n(px * 0.38)}h${n(-px * 0.36)}z`).join("")}" fill="#f4fbff"/></g>`;
  }).join("");
  const rays = seen.map(({ point, page: [x, y] }, index) => {
    const px = cam.scale(point) * size;
    const [tx, ty] = aim(index, seen.length, x);
    return poly([[x - px * 0.7, y + 2], [x + px * 0.7, y + 2], [tx + 90, ty], [tx - 90, ty]], "url(#ray)");
  }).join("");
  return { bank, rays: beams ? `<g${op(beams)}>${rays}</g>` : "" , tint };
}

export const sharedDefs = ({ h, tint = "#cfeaff", rayTo = 0.8, rayFrom = 0.06, tier = navy.tier, board = navy.board }) =>
  linear("tier", [[0, tier[0]], [1, tier[1]]]) +
  linear("board", [[0, board[0]], [1, board[1]]]) +
  linear("roof", [[0, "#0a1120"], [1, "#1c2a48"]]) +
  radial("glow", [[0, "#f4fbff", 0.95], [0.18, tint, 0.5], [0.5, tint, 0.13], [1, tint, 0]]) +
  linear("ray", [[0, tint, 0.5], [0.45, tint, 0.14], [1, tint, 0]], [0, h * rayFrom, 0, h * rayTo], true);

/** Night over everything: a touch of the sport's own colour, then darkness at the edges. */
const finish = (w, h, { glow, cx = 0.5, cy = 0.42, bloom = 0.26, foot = 0.55 }) => ({
  defs: radial("bloom", [[0, glow, bloom], [1, glow, 0]], [w * cx, h * cy, Math.max(w, h) * 0.55]) + radial("dim", [[0.3, ink, 0], [0.72, ink, 0.32], [1, ink, 0.82]], [w / 2, h * 0.5, Math.hypot(w, h) * 0.62]) + linear("ground", [[0, ink, 0], [1, ink, foot]], [0, h * 0.62, 0, h], true),
  body: `<path d="M0 0h${w}v${h}H0z" fill="url(#bloom)"/><path d="M0 0h${w}v${h}H0z" fill="url(#ground)"/><path d="M0 0h${w}v${h}H0z" fill="url(#dim)"/>`,
});

/* ---- Football: the penalty, with the whole end behind the goal ------------------------- */

function footballWorld(w, h) {
  const tall = h > w;
  const cam = tall
    ? camera({ eye: [0, 2.3, -24], look: [0, 4.6, 0], fov: 64, w, h })
    : camera({ eye: [0, 2.2, -21], look: [0, 3.9, 0], fov: 58, w, h });
  const edge = roundedEdge({ side: 23, back: 6.5, corner: 13, near: -30 });
  const place = venue(cam, edge, {
    seed: 11,
    tiers: [{ out: 1.6, y: 1.5, rows: 9, run: 1.05, rise: 0.56 }, { out: 9.6, y: 8.4, rows: 9, run: 1.05, rise: 0.78 }],
    boards: { out: 0, high: 1.15 },
    roof: { out: 6.5, y: 18.6, lean: 1.4 },
    accents: ["#2a7296", "#8296b4", "#8a3442"],
    block: { colour: "#8f3443", share: 0.62, where: ({ x, y }) => !tall && x > w * 0.79 && y < h * 0.42 },
    lampEvery: 3,
    things: [flag("#2f8fb3", "#e4eef8"), scarf("#2f8fb3", "#e4eef8"), scarf("#a63a48", "#e8c46a"), flag("#e08a2c", "#1b2f57"), card("#c9d6e6", "#4a5f86")],
    count: tall ? 9 : 24,
  });
  const lights = lighting(cam, place.lamps, { aim: (index, count) => [w * (0.12 + (0.76 * index) / Math.max(1, count - 1)), h * 0.8], beams: 0.42 });

  // The pitch: mown in bands across the page, as from behind the spot.
  const wide = 17.5;
  const bands = range(9).map((index) => cam.fill(floor([[-60, 6.5 - index * 4], [60, 6.5 - index * 4], [60, 2.5 - index * 4], [-60, 2.5 - index * 4]]), index % 2 ? "#175c4a" : "#1f7259")).join("");
  const chalk = "#e4f3ee";
  const box = (half, deep) => paint(cam, floor([[-half, 0], [-half, -deep], [half, -deep], [half, 0]]), 0.14, chalk);
  const marks =
    paint(cam, floor([[-wide, 0], [wide, 0]]), 0.14, chalk) + paint(cam, floor([[-wide, 0], [-wide, -40]]), 0.14, chalk) + paint(cam, floor([[wide, 0], [wide, -40]]), 0.14, chalk) +
    box(5.6, 3.4) + box(11, 10.2) + hoop(cam, 0, -7.4, 5.2, 0.12, chalk, { from: 212.5, to: 327.5, steps: 22 }) + hoop(cam, 0, -7.4, 0.12, 0.2, chalk, { steps: 14 }) +
    hoop(cam, -wide, 0, 1.1, 0.12, chalk, { from: 270, to: 360, steps: 10 }) + hoop(cam, wide, 0, 1.1, 0.12, chalk, { from: 180, to: 270, steps: 10 });

  // The goal, with a net that really has depth.
  const [gw, gh, deep] = [4.6, 3.05, 2.1];
  const post = (points, width, colour) => cam.line(points, colour, width * cam.scale([0, 1, 0]), ' stroke-linejoin="round" stroke-linecap="round"');
  const net = [];
  for (let index = 0; index <= 23; index++) { const x = -gw + (index * 2 * gw) / 23; net.push([[x, gh, 0], [x, gh, deep * 0.5], [x, 0, deep]]); }
  for (let index = 0; index <= 8; index++) { const t = index / 8; net.push([[-gw, gh * (1 - t), deep * (0.5 + 0.5 * t)], [gw, gh * (1 - t), deep * (0.5 + 0.5 * t)]]); }
  for (let index = 1; index < 3; index++) net.push([[-gw, gh, (deep * 0.5 * index) / 3], [gw, gh, (deep * 0.5 * index) / 3]]);
  for (const x of [-gw, gw]) {
    for (let index = 1; index <= 8; index++) { const y = gh * (1 - index / 8); net.push([[x, y, 0], [x, y, deep * (0.5 + (0.5 * index) / 8)]]); }
    for (let index = 1; index < 5; index++) net.push([[x, gh, (deep * 0.5 * index) / 5], [x, 0, (deep * index) / 5]]);
  }
  const goal =
    cam.fill([[-gw, 0, 0.05], [gw, 0, 0.05], [gw, 0, deep], [-gw, 0, deep]], ink, op(0.35)) +
    fill(cam.shape([[-gw, gh, deep * 0.5], [gw, gh, deep * 0.5], [gw, 0, deep], [-gw, 0, deep]]), "#0b1526", op(0.4)) +
    line(cam.path(net), "#dcebf7", 1.5, op(0.62)) +
    post([[-gw, 0, deep], [-gw, gh, deep * 0.5]], 0.07, "#9fb2ca") + post([[gw, 0, deep], [gw, gh, deep * 0.5]], 0.07, "#9fb2ca") +
    post([[-gw, 0, 0], [-gw, gh, 0], [gw, gh, 0], [gw, 0, 0]], 0.2, "#8ea4c4") + post([[-gw - 0.02, 0, 0], [-gw - 0.02, gh + 0.03, 0], [gw - 0.03, gh + 0.03, 0], [gw - 0.03, 0, 0]], 0.13, "#ffffff");

  const r = tall ? 56 : 74;
  const ball = football("ball", r, { turn: [16, 26, 10] });
  const [bx, by] = tall ? [w * 0.5, h * 0.83] : [w * 0.5, h * 0.845];
  const end = finish(w, h, { glow: "#2f8fd0" });
  return svg(w, h,
    sharedDefs({ h }) + place.defs + linear("sky", [[0, navy.night], [0.6, navy.air], [1, navy.air]]) + radial("far", [[0, "#6fa8e8", 0.34], [1, "#6fa8e8", 0]], [w / 2, cam.to([0, 4, 8])[1], w * (tall ? 0.95 : 0.52)]) + radial("pool", [[0, "#c9ffe9", 0.32], [1, "#c9ffe9", 0]]) + ball.defs + end.defs,
    `<path d="M0 0h${w}v${h}H0z" fill="url(#sky)"/>` + place.roof + place.back + place.crowd + place.rails + `<path d="M0 0h${w}v${h}H0z" fill="url(#far)"/>` + place.boards + bands +
      `<ellipse cx="${n(w / 2)}" cy="${n(h * 0.74)}" rx="${n(w * 0.55)}" ry="${n(h * 0.13)}" fill="url(#pool)"/>` + marks + goal + lights.rays + lights.bank + end.body +
      at(bx, by, 1, shadow(r * 1.25, r * 0.22, r * 0.93, 0.62) + ball.body),
  );
}

/* ---- Cricket: the last over, from behind the lit stumps --------------------------------- */

/** A floodlight tower: a tapering lattice with a bank of lamps on top. */
function tower(cam, [x, z], high) {
  const [bx, by] = cam.to([x, 0, z]);
  const [tx, ty] = cam.to([x, high, z]);
  const px = cam.scale([x, high, z]);
  const [half, thin] = [1.5 * px, 0.7 * px];
  const left = [[bx - half, by], [tx - thin, ty]];
  const right = [[bx + half, by], [tx + thin, ty]];
  const on = (side, t) => side[0].map((value, axis) => value + (side[1][axis] - value) * t);
  const steps = 11;
  const lattice = range(steps).map((index) => d([on(left, index / steps), on(right, (index + 1) / steps)]) + d([on(right, index / steps), on(left, (index + 1) / steps)])).join("");
  const [bw, bh] = [5.4 * px, 3.9 * px];
  return `<g>${line(d(left) + d(right), "#3f5480", 0.42 * px)}${line(lattice, "#2b3c60", 0.2 * px)}` + at(tx, ty, 1,
    `<circle r="${n(px * 15)}" fill="url(#glow)"/>` + plate(-bw, -bh, bw * 2, bh * 2, 0.3 * px, "#24355a") +
    fill(range(20).map((index) => { const [column, row] = [index % 5, Math.floor(index / 5)]; const [cx, cy] = [-bw * 0.8 + column * bw * 0.4, -bh * 0.72 + row * bh * 0.48]; const r = 0.62 * px; return `M${n(cx - r)} ${n(cy)}a${n(r)} ${n(r)} 0 1 0 ${n(r * 2)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-r * 2)} 0z`; }).join(""), "#f6fbff")) + "</g>";
}

function cricketWorld(w, h) {
  const tall = h > w;
  const cam = tall
    ? camera({ eye: [0, 1.75, -5.2], look: [0, 3.2, 10], fov: 62, w, h })
    : camera({ eye: [0, 1.7, -4.6], look: [0, 2.35, 10], fov: 54, w, h });
  const cz = 12;
  const edge = ovalEdge({ rx: 33, rz: 30, cz, from: 192, to: -12, steps: 60 });
  const place = venue(cam, edge, {
    seed: 23,
    tiers: [{ out: 1.4, y: 1.6, rows: 9, run: 1.15, rise: 0.56 }, { out: 11.2, y: 8.6, rows: 7, run: 1.15, rise: 0.72 }],
    boards: { out: 0, high: 1.1, every: 5.2 },
    accents: ["#2c7fd0", "#d9822f", "#8296b4"],
    some: 0.05,
    person: 0.56, gap: 1.08,
    things: [flag("#2c7fd0", "#e4eef8"), flag("#e08a2c", "#e4eef8"), card("#e4eef8", "#c23b3b"), card("#f0c04a", "#1b2f57"), flag("#1f8a68", "#f0c04a")],
    count: tall ? 8 : 22,
    // Leave the sight screen's bay alone.
    clear: ({ x }) => Math.abs(x - w / 2) > 70,
  });
  // White canopies over the top tier, each hung from its own mast.
  const [low, high, rear] = [15.6, 18.1, 16.6];
  const front = offset(edge, 11.6, low);
  const back = offset(edge, 20.6, rear);
  const sails = [];
  for (let index = 0; index + 3 < edge.length; index += 3) {
    const hang = (from, to, sag) => range(6).map((step) => { const t = step / 5; return from.map((value, axis) => value + (to[axis] - value) * t - (axis === 1 ? sag * Math.sin(Math.PI * t) : 0)); });
    const mid = front[index + 1].map((value, axis) => (axis === 1 ? high : (value + front[index + 2][axis]) / 2));
    const [left, right] = [hang(front[index], mid, 0.75), hang(mid, front[index + 3], 0.75)];
    const [a, b] = [cam.face([...left, back[index + 1], back[index]]), cam.face([...right, back[index + 3], back[index + 1]])];
    if (!a || !b) continue;
    const [top, foot] = [cam.to(mid), cam.to([mid[0], low - 5.2, mid[2]])];
    sails.push(poly(a, "#a9c0e0") + poly(b, "#7f9ac4") + line(cam.path([left, right]), "#eef5ff", 2.4, op(0.9)) + line(`M${n(top[0])} ${n(top[1] - 9)}V${n(foot[1])}`, "#c9d6e6", 2.6, op(0.75)));
  }
  const towers = [[-27, 60], [27, 60], [-50, 44], [50, 44]].map(([x, z]) => tower(cam, [x, z], tall ? 33 : 27));

  const [, horizon] = cam.to([0, 0, 400]);
  const grass = ["#1d6b46", "#19603f"];
  // Mown in rings round the middle.
  const rings = [30, 26, 22, 18, 14, 10].map((r, index) => cam.fill(arc(0, cz, r, 0, 360, 0, 44, 0.92), grass[index % 2])).join("");
  const chalk = "#f0f6fb";
  const strip3 = [[-1.75, -40], [-1.75, 21.8], [1.75, 21.8], [1.75, -40]];
  const inner = hoop(cam, 0, cz - 1, 19, 0.16, chalk, { steps: 50, more: op(0.55) });
  const rope = hoop(cam, 0, cz, 28.6, 0.42, "#f4f8fc", { steps: 54, squash: 0.95, more: op(0.8) });
  const crease = (z, way) => paint(cam, floor([[-1.7, z + way * 1.2], [1.7, z + way * 1.2]]), 0.07, chalk) + paint(cam, floor([[-1.35, z], [1.35, z]]), 0.06, chalk) + [-1.32, 1.32].map((x) => paint(cam, floor([[x, z - way * 0.3], [x, z + way * 2.3]]), 0.06, chalk)).join("");
  const wear = range(9).map((index) => { const [x, z, r] = [[-0.5, 3.2, 0.3], [0.45, 4.6, 0.34], [0.1, 6.4, 0.4], [-0.7, 8.4, 0.3], [0.7, 9.6, 0.34], [-0.2, 12, 0.5], [0.4, 15, 0.4], [-0.5, 17.2, 0.4], [0.9, 1.9, 0.24]][index]; return cam.fill(arc(x, z, r, 0, 360, 0, 14, 1.8), "#8f6a3f", op(0.24)); }).join("");

  const [sx, sy] = cam.to([0, 0, 18.6]);
  const far = 0.95 * cam.scale([0, 0, 18.6]);
  const screen = (() => { const z = cz + 29.5; const at2 = (x, y) => cam.to([x, y, z]); const [l, t] = at2(-3.4, 4.6); const [r, b] = at2(3.4, 0.2); return plate(l, t, r - l, b - t, 2, "#b4c6de", op(0.92)) + line(range(6).map((index) => `M${n(l)} ${n(t + ((b - t) * (index + 1)) / 7)}H${n(r)}`).join(""), "#9fb2ca", 1.4, op(0.7)); })();

  const near = stumps("near", tall ? 210 : 236);
  const away = stumps("away", far, { lit: false });
  const [nx, ny] = cam.to([0, 0, 0]);
  const blade = bat("bat");
  const r = tall ? 34 : 42;
  const ball = cricketBall("ball", r);
  const baseY = Math.min(ny, h * 0.93);
  const lights = lighting(cam, [], { aim: () => [0, 0] });
  const end = finish(w, h, { glow: "#3f8fe0", cy: 0.36 });
  const beam = (x, tx) => poly([[x - 26, h * 0.12], [x + 26, h * 0.12], [tx + 170, h * 0.8], [tx - 170, h * 0.8]], "url(#ray)");
  const heads = [[-27, 60], [27, 60], [-50, 44], [50, 44]].map(([x, z]) => cam.to([x, tall ? 33 : 27, z])[0]).filter((x) => x > -60 && x < w + 60);
  const stars = dice(5);
  return svg(w, h,
    sharedDefs({ h, tint: "#d6ebff", rayFrom: 0.1 }) + place.defs + linear("sky", [[0, "#060b18"], [0.55, "#14274a"], [1, "#24508a"]], [0, 0, 0, horizon], true) + linear("dirt", [[0, "#a5824f"], [0.5, "#c9a467"], [1, "#dab778"]], [0, cam.to([0, 0, 21])[1], 0, h], true) + radial("far", [[0, "#7db4f0", 0.36], [1, "#7db4f0", 0]], [w / 2, horizon - 20, w * (tall ? 0.95 : 0.5)]) + near.defs + away.defs + blade.defs + ball.defs + end.defs,
    `<path d="M0 0h${w}v${h}H0z" fill="url(#sky)"/>` + line(range(tall ? 26 : 60).map(() => `M${n(stars(0, w))} ${n(stars(0, h * 0.3))}h.1`).join(""), "#dfeeff", 1.7, `${op(0.6)} stroke-linecap="round"`) + towers.join("") + place.back + place.crowd + place.rails + sails.join("") + `<path d="M0 0h${w}v${h}H0z" fill="url(#far)"/>` +
      cam.fill(floor([[-90, 60], [90, 60], [90, -40], [-90, -40]]), grass[1]) + rings + rope + inner + cam.fill(floor(strip3), "url(#dirt)") + wear + crease(0, 1) + crease(18.6, -1) + place.boards + screen +
      at(sx, sy, 1, shadow(far * 0.4, far * 0.08) + away.body) + `<g${op(0.34)}>${heads.map((x, index) => beam(x, w * (0.3 + (0.4 * index) / Math.max(1, heads.length - 1)))).join("")}</g>` + lights.bank + end.body +
      at(nx, baseY, 1, shadow(tall ? 88 : 104, 13, 2, 0.6) + at(tall ? -62 : -84, 4, tall ? 0.94 : 1.06, turn(17, blade.body)) + near.body) + at(nx + (tall ? 104 : 142), baseY - r * 0.62, 1, shadow(r * 1.25, r * 0.24, r * 0.92) + ball.body),
  );
}

/* ---- Basketball: the free throw ------------------------------------------------------------ */

function basketballWorld(w, h) {
  const tall = h > w;
  const cam = tall
    ? camera({ eye: [0, 1.9, -8.6], look: [0, 3.2, 0], fov: 62, w, h })
    : camera({ eye: [0, 2.05, -8.2], look: [0, 2.95, 0], fov: 60, w, h });
  const base = 1.5;
  const deep = 4.4;
  const edge = roundedEdge({ side: 15.5, back: base + deep, corner: 8, near: -14 });
  const place = venue(cam, edge, {
    seed: 37,
    tiers: [{ out: 0.6, y: 0.85, rows: 9, run: 0.72, rise: 0.4 }, { out: 6.8, y: 6, rows: 8, run: 0.72, rise: 0.52 }],
    boards: { out: 0, high: 0.75, every: 2.9, bar: 1 },
    roof: { out: 2.6, y: 12.4, lean: 1 },
    accents: ["#c2701f", "#b58a2e", "#6d4bb0"],
    some: 0.05, person: 0.36, gap: 0.7, accent: "#ffb25c", lampEvery: 3,
    things: [card("#d9a83c", "#5a2f12"), card("#c9d6e6", "#c96a24"), scarf("#c96a24", "#e4eef8"), flag("#7c56b8", "#f0c04a")],
    count: tall ? 8 : 18, size: 0.026,
    clear: ({ x }) => Math.abs(x - w / 2) > (tall ? 90 : 170),
  });
  const lights = lighting(cam, place.lamps, { aim: (index, count) => [w * (0.16 + (0.68 * index) / Math.max(1, count - 1)), h * 0.86], beams: 0.4, size: 1.1 });
  // Banners in the roof, for the seasons won.
  const hung = place.lamps.map(({ at: point }) => cam.to(point)).filter(([, , z]) => z > 1).sort((a, b) => a[0] - b[0]);
  const banner = (x, y, bw, colour) => at(x - bw / 2, y, 1, fill(`M0 0h${n(bw)}v${n(bw * 1.6)}l${n(-bw / 2)} ${n(-bw * 0.28)}l${n(-bw / 2)} ${n(bw * 0.28)}z`, colour) + fill(`M0 0h${n(bw)}v${n(bw * 0.14)}h${n(-bw)}z`, "#ffffff", op(0.45)) + `<circle cx="${n(bw / 2)}" cy="${n(bw * 0.68)}" r="${n(bw * 0.23)}" fill="#ffffff"${op(0.45)}/>`);
  const banners = hung.slice(1).map((next, index) => { const [x, y] = [(next[0] + hung[index][0]) / 2, (next[1] + hung[index][1]) / 2]; const bw = Math.min(62, (next[0] - hung[index][0]) * 0.27); return next[0] - hung[index][0] > 90 ? banner(x, y + 4, bw, ["#5b3f93", "#a8561d", "#27538a", "#a8561d", "#5b3f93"][index % 5]) : ""; }).join("");

  const chalk = "#fff3e2";
  const planks = cam.path(range(61).map((index) => floor([[-24 + index * 0.8, base + deep], [-24 + index * 0.8, -8]])));
  const joints = cam.path(range(40).map((index) => { const x = -16 + (index % 20) * 1.6; const z = -6.2 + ((index * 7) % 10); return floor([[x, z], [x + 0.8, z]]); }));
  const marks =
    paint(cam, floor([[-10.5, base], [10.5, base]]), 0.1, chalk) + paint(cam, floor([[-10.5, base], [-10.5, -14]]), 0.1, chalk) + paint(cam, floor([[10.5, base], [10.5, -14]]), 0.1, chalk) +
    paint(cam, floor([[-2.6, base], [-2.6, -4.6], [2.6, -4.6], [2.6, base]]), 0.09, chalk) + hoop(cam, 0, -4.6, 1.9, 0.08, chalk, { from: 180, to: 360, steps: 30 }) +
    range(4).flatMap((index) => [-1, 1].map((side) => paint(cam, floor([[side * 2.6, -0.5 - index * 0.95], [side * 2.85, -0.5 - index * 0.95]]), 0.08, chalk))).join("") +
    hoop(cam, 0, -0.4, 7.3, 0.09, chalk, { from: 195, to: 345, steps: 50 }) + hoop(cam, 0, -0.4, 1.35, 0.07, chalk, { from: 180, to: 360, steps: 22 });

  // The basket: stanchion, glass, rim and net, all where the camera puts them.
  const [bw, low, high] = [1.32, 3.02, 4.6];
  const rimY = 3.34;
  const box = (x0, x1, y0, y1, z, colour, more) => cam.fill([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], colour, more);
  const frame = (x0, x1, y0, y1, width, colour) => cam.line([[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0], [x0, y0, 0], [x1, y0, 0]], colour, width * cam.scale([0, 3, 0]), ' stroke-linejoin="round"');
  const [rx, ry] = cam.to([0, rimY, -0.55]);
  const px = cam.scale([0, rimY, -0.55]);
  const rr = 0.33 * px;
  const tilt = rr * 0.3;
  const netH = 0.52 * px;
  const strings = range(9).map((index) => { const a = (index / 8) * Math.PI; const [x, y] = [-Math.cos(a) * rr, Math.sin(a) * tilt]; const next = ((index + 1) / 8) * Math.PI; const prev = ((index - 1) / 8) * Math.PI; const lower = (angle, t) => [-Math.cos(angle) * rr * (1 - 0.42 * t), Math.sin(angle) * tilt * (1 - 0.4 * t) + netH * t]; return [next, prev].filter((angle) => angle >= -0.01 && angle <= Math.PI + 0.01).map((angle) => d([[x, y], lower((a + angle) / 2, 0.36), lower(a, 0.7), lower((a + angle) / 2, 1)])).join(""); }).join("");
  const basket =
    cam.fill([[-0.5, 0, 2.9], [0.5, 0, 2.9], [0.4, 1.9, 2.7], [-0.4, 1.9, 2.7]], "url(#pad)") + cam.fill([[-0.5, 1.02, 2.8], [0.5, 1.02, 2.8], [0.49, 1.14, 2.8], [-0.49, 1.14, 2.8]], "#ff8a3c") + cam.fill([[-0.24, 1.9, 2.7], [0.24, 1.9, 2.7], [0.16, 3.6, 1], [-0.16, 3.6, 1]], "#2a2f52") +
    box(-bw, bw, low, high, 0, "#bfe4ff", op(0.2)) + poly([[-bw, high], [-0.35, high], [-bw * 0.98, low + 0.25]].map(([x, y]) => cam.to([x, y, 0])), "#ffffff", op(0.16)) + poly([[0.2, high], [0.75, high], [-0.5, low], [-1.05, low]].map(([x, y]) => cam.to([x, y, 0])), "#ffffff", op(0.09)) +
    frame(-bw, bw, low, high, 0.09, "#f4f8fc") + frame(-0.42, 0.42, rimY + 0.06, rimY + 0.7, 0.07, "#f4f8fc") + frame(-0.42, 0.42, rimY + 0.06, rimY + 0.7, 0.03, "#ff7a2c") +
    box(-bw - 0.02, bw + 0.02, low - 0.16, low, 0, "#c9541c") +
    at(rx, ry, 1, `<path d="M${n(-rr)} 0a${n(rr)} ${n(tilt)} 0 0 1 ${n(rr * 2)} 0" fill="none" stroke="#a83f12" stroke-width="${n(px * 0.045)}"/>` + plate(-px * 0.13, -px * 0.03, px * 0.26, px * 0.11, 2, "#c9541c") + line(strings, "#f4f8fc", Math.max(1.6, px * 0.018), op(0.88)) + `<path d="M${n(-rr)} 0a${n(rr)} ${n(tilt)} 0 0 0 ${n(rr * 2)} 0" fill="none" stroke="#ff7a2c" stroke-width="${n(px * 0.06)}"/>` + `<path d="M${n(-rr)} -1a${n(rr)} ${n(tilt)} 0 0 0 ${n(rr * 2)} 0" fill="none" stroke="#ffc48f" stroke-width="${n(px * 0.016)}"${op(0.8)}/>`);

  const r = tall ? 58 : 78;
  const ball = basketball("ball", r);
  const floorTop = cam.to([0, 0, base + deep])[1];
  const shine = place.lamps.map(({ at: point }) => cam.to(point)).filter(([x]) => x > -40 && x < w + 40).map(([x]) => `<ellipse cx="${n(x)}" cy="${n(floorTop + (h - floorTop) * 0.36)}" rx="${n(w * (tall ? 0.09 : 0.034))}" ry="${n((h - floorTop) * 0.42)}" fill="url(#gloss)"/>`).join("");
  const end = finish(w, h, { glow: "#6f5cff", cy: 0.3, bloom: 0.17, foot: 0.36 });
  return svg(w, h,
    sharedDefs({ h, tint: "#ffe9cc", tier: ["#2a2547", "#15132b"], board: ["#5e3a24", "#2a1a1c"] }) + place.defs + linear("sky", [[0, "#0a0a18"], [1, "#1b1a36"]]) + linear("wood", [[0, "#a8683a"], [0.4, "#d18a49"], [1, "#e9a65f"]], [0, floorTop, 0, h], true) + linear("key", [[0, "#8f3d1a"], [1, "#cc5f25"]], [0, floorTop, 0, h * 0.8], true) + linear("pad", [[0, "#343a63"], [1, "#14162c"]]) + radial("gloss", [[0, "#fff1d8", 0.5], [1, "#fff1d8", 0]]) + radial("far", [[0, "#8f86ff", 0.2], [1, "#8f86ff", 0]], [w / 2, cam.to([0, 3.4, 4])[1], w * (tall ? 0.95 : 0.5)]) + ball.defs + end.defs,
    `<path d="M0 0h${w}v${h}H0z" fill="url(#sky)"/>` + place.roof + place.back + place.crowd + place.rails + banners + `<path d="M0 0h${w}v${h}H0z" fill="url(#far)"/>` + place.boards +
      cam.fill(floor([[-60, base + deep], [60, base + deep], [60, -14], [-60, -14]]), "url(#wood)") + line(planks, "#6e3f1d", 1.4, op(0.42)) + line(joints, "#6e3f1d", 1.4, op(0.4)) + cam.fill(floor([[-2.6, base], [2.6, base], [2.6, -4.6], [-2.6, -4.6]]), "url(#key)", op(0.88)) + shine + marks +
      basket + lights.rays + lights.bank + end.body + at(w * 0.5, h * (tall ? 0.83 : 0.85), 1, shadow(r * 1.25, r * 0.22, r * 0.94, 0.55) + ball.body),
  );
}

/* ---- Tennis: match point, from the baseline ------------------------------------------------- */

function tennisWorld(w, h) {
  const tall = h > w;
  const cam = tall
    ? camera({ eye: [0, 3.5, -8.6], look: [0, 3.3, 12], fov: 62, w, h })
    : camera({ eye: [0, 3.3, -6.8], look: [0, 1.9, 12], fov: 52, w, h });
  const edge = roundedEdge({ side: 13.5, back: 31, corner: 9, near: -9 });
  const place = venue(cam, edge, {
    seed: 41,
    tiers: [{ out: 0.8, y: 2, rows: 9, run: 1, rise: 0.56 }, { out: 8.8, y: 8.6, rows: 8, run: 1, rise: 0.8 }],
    boards: { out: 0, high: 1.35, every: 4.6, bar: 1.6 },
    roof: { out: 5, y: 18.4, lean: 1.4 },
    accents: ["#b9cc3a", "#8296b4", "#2f7fae"],
    some: 0.05, person: 0.52, gap: 1, accent: "#c9f26b", lampEvery: 3,
    things: [flag("#24648c", "#e4eef8"), card("#e4eef8", "#24648c"), flag("#a63a48", "#e4eef8"), card("#c9dc5a", "#1b2f57")],
    count: tall ? 8 : 20,
  });
  const lights = lighting(cam, place.lamps, { aim: (index, count) => [w * (0.14 + (0.72 * index) / Math.max(1, count - 1)), h * 0.78], beams: 0.4 });
  const chalk = "#f6fbff";
  const [single, double, mid, long] = [4.115, 5.485, 11.885, 23.77];
  const rect = (half, from, to) => floor([[-half, from], [half, from], [half, to], [-half, to]]);
  const rule = (points, width = 0.09) => paint(cam, floor(points), width, chalk);
  const marks =
    rule([[-double, 0], [double, 0]], 0.13) + rule([[-double, long], [double, long]], 0.12) + [-1, 1].map((side) => rule([[side * double, 0], [side * double, long]]) + rule([[side * single, 0], [side * single, long]])).join("") +
    rule([[-single, mid - 6.4], [single, mid - 6.4]]) + rule([[-single, mid + 6.4], [single, mid + 6.4]]) + rule([[0, mid - 6.4], [0, mid + 6.4]]) + rule([[0, 0], [0, 0.4]]);
  // The net sags to its strap.
  const top = (x) => 1.07 - 0.156 * (1 - (x / 6.4) ** 2);
  const across = range(33).map((index) => -6.4 + (index * 12.8) / 32);
  const mesh = [...across.flatMap((x) => [[[x, 0, mid], [x, top(x), mid]], [[x + 0.2, 0, mid], [x + 0.2, top(x + 0.2), mid]]]).filter(([[x]]) => x <= 6.4), ...range(7).map((index) => across.map((x) => [x, (top(x) * (index + 0.5)) / 7, mid]))];
  const px = cam.scale([0, 1, mid]);
  const net =
    cam.fill([...across.map((x) => [x, 0, mid]), ...[...across].reverse().map((x) => [x, top(x), mid])], "#0a1322", op(0.5)) + line(cam.path(mesh), "#dcebf7", 1.1, op(0.45)) +
    cam.fill([...across.map((x) => [x, top(x) - 0.12, mid]), ...[...across].reverse().map((x) => [x, top(x), mid])], "#f4f8fc") + cam.line([[0, 0, mid], [0, 0.92, mid]], "#f4f8fc", px * 0.07) +
    [-6.4, 6.4].map((x) => cam.line([[x, 0, mid], [x, 1.12, mid]], "#8fa3c2", px * 0.11, ' stroke-linecap="round"')).join("");
  // The umpire, up in the chair.
  const chair = (() => { const [x, y] = cam.to([-7.7, 0, mid]); const s = px * 0.01; return at(x, y, s, shadow(62, 11, 0, 0.5) + line("M-44 0l20-176M44 0l-20-176M-38-52h76M-33-98h66M-28-142h56", "#c9d6e6", 8, ' stroke-linecap="round"') + fill("M-34-186h68v14h-68zM-34-250h11v66h-11z", "#50648a") + fill("M-20-186c-4-34 2-54 20-54s24 20 20 54z", "#1f3f73") + `<circle cy="-256" r="14" fill="#b58d78"/>` + fill("M-16-258c0-20 32-20 32 0h8v5h-40z", "#f4f8fc") + fill("M-58-318c30-24 86-24 116 0v7h-116z", "#a8c934") + line("M0-312v40", "#8fa3c2", 4)); })();
  // A racket lying by the baseline, true to the ground it lies on.
  const [ox, oz, lean] = [3.05, 2.5, -0.95];
  const grow = 1.75;
  const lay = (x, z) => [ox + grow * (x * Math.cos(lean) - z * Math.sin(lean)), 0.03, oz + grow * (x * Math.sin(lean) + z * Math.cos(lean))];
  const oval = (rx, rz) => range(41).map((step) => { const a = (step / 40) * Math.PI * 2; return lay(rx * Math.cos(a), rz * Math.sin(a)); });
  const strings = [...range(11).map((index) => { const x = -0.3 + index * 0.06; const z = 0.42 * Math.sqrt(1 - (x / 0.34) ** 2); return [lay(x, -z), lay(x, z)]; }), ...range(13).map((index) => { const z = -0.38 + index * 0.0633; const x = 0.33 * Math.sqrt(1 - (z / 0.43) ** 2); return [lay(-x, z), lay(x, z)]; })];
  const near = cam.scale([ox, 0, oz]) * grow;
  const lying = (!tall ? `<g transform="translate(5 8)"${op(0.4)}>${line(cam.path([oval(0.35, 0.45)]), ink, near * 0.06)}${line(cam.path([[lay(0, -0.62), lay(0, -1.2)]]), ink, near * 0.07)}</g>` + line(cam.path(strings), "#eef6ff", 1.3, op(0.8)) + line(cam.path([[lay(-0.2, -0.36), lay(0, -0.66)], [lay(0.2, -0.36), lay(0, -0.66)]]), "#7dbb2f", near * 0.04) + line(cam.path([oval(0.35, 0.45)]), "#4d7f1c", near * 0.058) + line(cam.path([oval(0.35, 0.455)]), "#a9e34a", near * 0.036) + line(cam.path([[lay(0, -0.64), lay(0, -1.2)]]), "#27508f", near * 0.066, ' stroke-linecap="round"') + line(cam.path([[lay(-0.012, -0.66), lay(-0.012, -1.18)]]), "#6f9be0", near * 0.014, op(0.8)) : "");

  const r = tall ? 46 : 58;
  const ball = tennisBall("ball", r);
  const end = finish(w, h, { glow: "#3f9be0", cy: 0.36 });
  const [, far] = cam.to([0, 0, 31]);
  return svg(w, h,
    sharedDefs({ h, tint: "#e4f4ff", board: ["#1d5a4a", "#0f2c33"] }) + place.defs + linear("sky", [[0, navy.night], [1, "#152a50"]]) + linear("hard", [[0, "#1c4f9c"], [1, "#2f74cf"]], [0, far, 0, h], true) + linear("run", [[0, "#164a3f"], [1, "#23705a"]], [0, far, 0, h], true) + radial("far", [[0, "#7db4f0", 0.32], [1, "#7db4f0", 0]], [w / 2, far - 60, w * (tall ? 0.95 : 0.5)]) + radial("pool", [[0, "#d9f0ff", 0.3], [1, "#d9f0ff", 0]]) + ball.defs + end.defs,
    `<path d="M0 0h${w}v${h}H0z" fill="url(#sky)"/>` + place.roof + place.back + place.crowd + place.rails + `<path d="M0 0h${w}v${h}H0z" fill="url(#far)"/>` + place.boards +
      cam.fill(floor([[-60, 31], [60, 31], [60, -9], [-60, -9]]), "url(#run)") + cam.fill(rect(double, 0, long), "url(#hard)") + `<ellipse cx="${n(w / 2)}" cy="${n(cam.to([0, 0, 6])[1])}" rx="${n(w * (tall ? 0.7 : 0.34))}" ry="${n(h * 0.1)}" fill="url(#pool)"/>` + marks + chair + net + lying +
      lights.rays + lights.bank + end.body + at(w * 0.5, h * (tall ? 0.84 : 0.86), 1, shadow(r * 1.2, r * 0.24, r * 0.96, 0.55) + ball.body),
  );
}

/* ---- Motorsport: five red lights ------------------------------------------------------------- */

function motorsportWorld(w, h) {
  const tall = h > w;
  const cam = tall
    ? camera({ eye: [0, 2.5, -7.4], look: [0, 3.2, 12], fov: 62, w, h })
    : camera({ eye: [0, 2.35, -6.4], look: [0, 2.7, 12], fov: 54, w, h });
  const half = 6.4;
  // One long grandstand down the left; the pits down the right.
  const edge = range(25).map((index) => ({ p: [-half - 6.5, -6.4 + index * 4.1], n: [-1, 0] }));
  const place = venue(cam, edge, {
    seed: 53,
    tiers: [{ out: 0.8, y: 1.6, rows: 8, run: 1, rise: 0.62 }, { out: 8, y: 8.2, rows: 7, run: 1, rise: 0.85 }],
    boards: { out: 0, high: 1.2, every: 5 },
    roof: { out: 2.4, y: 17, lean: 1.4 },
    accents: ["#c23b3b", "#e08a2c", "#8296b4"],
    some: 0.06, person: 0.54, gap: 1.02, accent: "#ff6f61", lampEvery: 4,
    things: [flag("#c23b3b", "#e4eef8"), flag("#e08a2c", "#1b2f57"), card("#e4eef8", "#c23b3b"), flag("#1f8a68", "#e4eef8")],
    count: tall ? 5 : 15,
  });
  const lights = lighting(cam, place.lamps, { aim: (index, count, x) => [x + (w / 2 - x) * 0.75, h * 0.84], beams: 0.3 });
  const chalk = "#eef4fa";
  const road = (x0, x1, from, to, colour, more) => cam.fill(floor([[x0, from], [x1, from], [x1, to], [x0, to]]), colour, more);
  const kerb = (side) => range(26).map((index) => road(side * half, side * (half + 0.9), -6 + index * 3, -3 + index * 3, index % 2 ? "#e9eff6" : "#d1382f")).join("");
  const slot = (x, z) => paint(cam, floor([[x - 1.35, z - 1.4], [x - 1.35, z], [x + 1.35, z], [x + 1.35, z - 1.4]]), 0.14, chalk);
  const grid = [slot(0, 1.6), slot(-3.3, 6.2), slot(3.3, 9.2), slot(-3.3, 12.6)].join("");
  const cheque = range(3).flatMap((row) => range(16).map((index) => ((row + index) % 2 ? road(-half + index * 0.8, -half + (index + 1) * 0.8, 17 + row * 0.8, 17.8 + row * 0.8, "#f4f8fc") : ""))).join("");
  // Rubber laid down by everyone before.
  const rubber = [-1.5, 1.3].map((x) => road(x - 0.34, x + 0.34, -6, 70, "#04060c", op(0.3))).join("");

  // The pit building: lit garages under a glass balcony.
  const right = half + 5.4;
  const wall = (y0, y1, from, to, colour, more, x = right) => cam.fill([[x, y0, from], [x, y0, to], [x, y1, to], [x, y1, from]], colour, more);
  const garages = range(14).map((index) => { const z = -2 + index * 6; return wall(0.1, 3.3, z + 0.5, z + 5.5, "url(#garage)") + wall(3.3, 3.75, z + 0.5, z + 5.5, ["#d1382f", "#1fa8d8", "#e08a2c", "#8fa3c2", "#1f8a68"][index % 5]) + wall(4.7, 7.2, z + 0.3, z + 5.7, "#8fc7ee", op(0.36)); }).join("");
  const pits = wall(0, 9.4, -4, 88, "#17223c") + garages + cam.fill([[right, 9.4, -4], [right, 9.4, 88], [right - 2.2, 9.7, 88], [right - 2.2, 9.7, -4]], "#2a3a5c") + cam.line([[right - 2.2, 9.7, -4], [right - 2.2, 9.7, 88]], "#ff6f61", 3, op(0.9)) + cam.line([[right, 4.2, -4], [right, 4.2, 88]], "#c9d6e6", 2.4, op(0.6)) + cam.line([[right, 7.6, -4], [right, 7.6, 88]], "#ffc27a", 3, op(0.5));
  const pitWall = wall(0, 1.05, -6, 88, "url(#board)", "", half + 2.4) + cam.line([[half + 2.4, 1.05, -6], [half + 2.4, 1.05, 88]], "#ff6f61", 2.6, op(0.9));
  // The gantry and its five lights, all on.
  const gz = 17;
  const gy = 6.6;
  const bar = (points, width, colour) => cam.line(points, colour, width * cam.scale([0, gy, gz]), ' stroke-linecap="round" stroke-linejoin="round"');
  const g = cam.scale([0, gy, gz]);
  const span = half + 1.3;
  const truss = cam.path(range(18).map((index) => { const x = -span + (index * span * 2) / 18; return [[x, index % 2 ? gy : gy + 1, gz], [x + (span * 2) / 18, index % 2 ? gy + 1 : gy, gz]]; }));
  const lamp = range(5).map((index) => { const [x, y] = cam.to([-3 + index * 1.5, gy - 0.72, gz]); return at(x, y, g / 100, plate(-58, -92, 116, 196, 20, "#0a101d") + plate(-58, -92, 116, 8, 4, "#50648a") + [-42, 46].map((cy) => `<circle cy="${cy}" r="130" fill="url(#red)"/><circle cy="${cy}" r="37" fill="#ff2f24"/><circle cx="-9" cy="${cy - 11}" r="15" fill="#ffd2cb"${op(0.9)}/>`).join("")); }).join("");
  const gantry = [-span, span].map((x) => bar([[x, 0, gz], [x, gy + 1, gz]], 0.34, "#3a4c6b") + bar([[x - 0.08, 0, gz], [x - 0.08, gy + 1, gz]], 0.07, "#8fa3c2")).join("") + bar([[-span, gy, gz], [span, gy, gz]], 0.16, "#50648a") + bar([[-span, gy + 1, gz], [span, gy + 1, gz]], 0.16, "#50648a") + line(truss, "#3a4c6b", g * 0.08) + lamp;

  const small = (x, z, id, livery, second, trim) => { const [cx, cy] = cam.to([x, 0, z]); const s = (cam.scale([x, 0, z]) * 2.05) / 400; const car = carRear(id, { livery, second, trim }); return { defs: car.defs, body: at(cx, cy, s, shadow(218, 26, 0, 0.6) + car.body) }; };
  const mates = [small(3.3, 7.7, "m1", ["#ffb36b", "#e0741c", "#6b2c08"], "#1b2f57", "#f4f8fc"), small(-3.3, 4.8, "m2", ["#d7e2f0", "#8fa3c2", "#33456a"], "#c23b3b", "#c23b3b")];
  const hero = carRear("hero");
  const [hx, hy] = cam.to([0, 0, 0.2]);
  const scale = (cam.scale([0, 0, 0.2]) * (tall ? 2.05 : 2.15)) / 400;
  const [, sky] = cam.to([0, 0, 500]);
  const end = finish(w, h, { glow: "#ff4a3c", cy: 0.42 });
  // The city behind the first corner.
  const roll = dice(9);
  const towers = range(tall ? 16 : 40).map((index) => { const x = (index * w) / (tall ? 16 : 40); const high = roll(14, 74) * (1 - Math.abs(x / w - 0.5) * 0.7); return { x, high, wide: w / (tall ? 16 : 40) + 1 }; });
  const city = fill(towers.map(({ x, high, wide }) => `M${n(x)} ${n(sky)}v${n(-high)}h${n(wide)}v${n(high)}z`).join(""), "#1a2b50") + fill(towers.flatMap(({ x, high, wide }) => range(Math.floor(high / 14)).map((floorAt) => (roll() > 0.35 ? `M${n(x + roll(3, wide - 8))} ${n(sky - 9 - floorAt * 13)}h4v4h-4z` : ""))).join(""), "#ffd9a0", op(0.6));
  return svg(w, h,
    sharedDefs({ h, tint: "#ffe6de", board: ["#5a2230", "#251522"] }) + place.defs + linear("sky", [[0, "#090a18"], [0.62, "#1c2247"], [1, "#5a2f4c"]], [0, 0, 0, sky], true) + linear("tar", [[0, "#2f3b55"], [0.5, "#263049"], [1, "#1a2236"]], [0, sky, 0, h], true) + linear("garage", [[0, "#ffe2b0"], [0.5, "#c98a4a"], [1, "#4a3340"]]) + linear("turf", [[0, "#154a40"], [1, "#1b6450"]], [0, sky, 0, h], true) + radial("red", [[0, "#ff3b30", 0.8], [0.3, "#ff3b30", 0.3], [1, "#ff3b30", 0]]) + radial("wash", [[0, "#ff5a48", 0.3], [1, "#ff5a48", 0]]) + mates.map(({ defs }) => defs).join("") + hero.defs + end.defs,
    `<path d="M0 0h${w}v${h}H0z" fill="url(#sky)"/>` + city + place.roof + place.back + place.crowd + place.rails + pits +
      road(-60, 60, -6, 400, "url(#turf)") + road(half + 2.4, right, -6, 90, "#1e2940") + pitWall + place.boards + road(-half - 0.9, half + 0.9, -6, 400, "url(#tar)") + kerb(-1) + kerb(1) + rubber + [-1, 1].map((side) => paint(cam, floor([[side * (half - 0.25), -6], [side * (half - 0.25), 300]]), 0.14, chalk)).join("") +
      cheque + grid + `<ellipse cx="${n(w / 2)}" cy="${n(cam.to([0, 0, 6])[1])}" rx="${n(w * (tall ? 0.6 : 0.3))}" ry="${n(h * 0.1)}" fill="url(#wash)"/>` + gantry + mates.map(({ body }) => body).join("") + lights.rays + lights.bank + end.body +
      at(hx, Math.min(hy, h * 0.93), scale, shadow(228, 30, 0, 0.7) + hero.body),
  );
}

/* ---- Everything at once: five sports, five lights -------------------------------------------- */

function trendingWorld(w, h) {
  const tall = h > w;
  const cam = tall
    ? camera({ eye: [0, 4.4, -21], look: [0, 4.6, 0], fov: 62, w, h })
    : camera({ eye: [0, 4, -17], look: [0, 4.2, 0], fov: 56, w, h });
  const edge = roundedEdge({ side: 21, back: 13, corner: 14, near: -24 });
  const place = venue(cam, edge, {
    seed: 71,
    tiers: [{ out: 0.8, y: 1.6, rows: 9, run: 1.05, rise: 0.56 }, { out: 9, y: 8.6, rows: 9, run: 1.05, rise: 0.78 }],
    boards: { out: 0, high: 1.2 },
    roof: { out: 6, y: 18.4, lean: 1.4 },
    accents: ["#2a7296", "#c2701f", "#8296b4"], some: 0.05, lampEvery: 3,
    things: [flag("#2f8fb3", "#e4eef8"), scarf("#c96a24", "#e4eef8"), flag("#a63a48", "#e4eef8"), card("#c9dc5a", "#1b2f57"), card("#c9d6e6", "#4a5f86")],
    count: tall ? 8 : 20,
  });
  const stage = { y: 0.55, r: 7.6, z: -2 };
  const disc = (r, y) => arc(0, stage.z, r, 0, 360, y, 60);
  const [, cyTop] = cam.to([0, stage.y, stage.z]);
  const kitScale = (x, z) => cam.scale([x, stage.y, z]);
  // Football, basketball, cricket, tennis and motorsport, each in its own light.
  const colours = ["#5cdfff", "#ffb25c", "#e4eef8", "#c9f26b", "#ff6f61"];
  const spread = tall ? 1.85 : 3;
  const spots = [[-2, 1.2], [-1, -1.1], [0, -2.3], [1, -1.1], [2, 1.2]].map(([step, depth], index) => ({ x: step * spread, z: stage.z + depth, colour: colours[index] }));
  const throne = { x: 0, z: stage.z + 3, colour: "#ffd86b" };
  const stand = ({ x, z, colour }, high = 1) => {
    const [sx, sy] = cam.to([x, stage.y, z]);
    return at(sx, sy, kitScale(x, z), `<ellipse rx="1.25" ry=".3" fill="${ink}"${op(0.5)}/><path d="M-.78 0l.12-${high}h1.32l.12 ${high}c-.4.2-1.16.2-1.56 0z" fill="url(#plinth)"/><ellipse cy="-${high}" rx=".7" ry=".17" fill="#50648a"/><ellipse cy="-${high}" rx=".7" ry=".17" fill="none" stroke="${colour}" stroke-width=".07"/>`);
  };
  const lip = offset(edge, 6, 17.4).map(cam.to).filter(([, , z]) => z > 2);
  const heads = spots.map((_, index) => { const x = w / 2 + (index - 2) * w * (tall ? 0.21 : 0.2); return lip.reduce((best, point) => (Math.abs(point[0] - x) < Math.abs(best[0] - x) ? point : best)); });
  const beams = spots.map(({ x, z }, index) => { const [sx, sy] = cam.to([x, stage.y, z]); const px = kitScale(x, z); const [tx, ty] = heads[index]; return poly([[tx - 9, ty], [tx + 9, ty], [sx + px * 1.25, sy], [sx - px * 1.25, sy]], `url(#b${index})`); }).join("");
  const cans = heads.map(([x, y], index) => at(x, y, 1, `<circle r="58" fill="url(#h${index})"/>` + fill("M-13-17h26l4 15c0 5-34 5-34 0z", "#22304c") + `<ellipse cy="-1" rx="12" ry="4" fill="${colours[index]}"/><ellipse cy="-1" rx="6" ry="2" fill="#ffffff"/>`)).join("");
  const beamDefs = colours.map((colour, index) => linear(`b${index}`, [[0, colour, 0.62], [0.6, colour, 0.2], [1, colour, 0.1]], [0, h * 0.13, 0, cyTop], true) + radial(`h${index}`, [[0, colour, 0.8], [0.3, colour, 0.28], [1, colour, 0]])).join("");
  const quiet = place.lamps.filter(({ at: point }) => { const [x] = cam.to(point); return heads.every(([hx]) => Math.abs(hx - x) > 48); });
  const size = (index) => kitScale(spots[index].x, spots[index].z);
  const items = [football("t0", size(0) * 0.78), basketball("t1", size(1) * 0.76), cricketBall("t2", size(2) * 0.62), tennisBall("t3", size(3) * 0.68), helmet("t4")];
  const prize = cup("t5");
  const put = ({ x, z }, body, up, scale = 1) => { const [sx, sy] = cam.to([x, stage.y, z]); return at(sx, sy - kitScale(x, z) * up, scale, body); };
  const end = finish(w, h, { glow: "#4a7dff", cy: 0.4 });
  return svg(w, h,
    sharedDefs({ h }) + place.defs + beamDefs + linear("sky", [[0, navy.night], [1, navy.air]]) + linear("ground2", [[0, "#1a2a4a"], [1, "#0a1120"]], [0, cam.to([0, 0, 13])[1], 0, h], true) + linear("deck", [[0, "#22365f"], [1, "#2f4a7e"]]) + linear("side", [[0, "#3d5285"], [1, "#111a2e"]]) + linear("plinth", [[0, "#3f5480"], [1, "#141d32"]]) + radial("far", [[0, "#6fa8e8", 0.3], [1, "#6fa8e8", 0]], [w / 2, cam.to([0, 4, 13])[1], w * (tall ? 0.95 : 0.52)]) + items.map(({ defs }) => defs).join("") + prize.defs + end.defs,
    `<path d="M0 0h${w}v${h}H0z" fill="url(#sky)"/>` + place.roof + place.back + place.crowd + place.rails + `<path d="M0 0h${w}v${h}H0z" fill="url(#far)"/>` + place.boards + cam.fill(floor([[-70, 13], [70, 13], [70, -20], [-70, -20]]), "url(#ground2)") +
      [9.6, 11.6, 13.8].map((r) => cam.line(disc(r, 0), "#4a6399", 2, op(0.45))).join("") + cam.fill(disc(stage.r + 0.5, 0), ink, op(0.6)) + cam.fill([...arc(0, stage.z, stage.r, 180, 360, stage.y, 40), ...arc(0, stage.z, stage.r + 0.12, 360, 180, 0, 40)], "url(#side)") + cam.fill(disc(stage.r, stage.y), "url(#deck)") + cam.line(disc(stage.r - 0.12, stage.y), "#5cdfff", 4, op(0.95)) + cam.line(disc(stage.r - 0.7, stage.y), "#8fb4ff", 1.6, op(0.45)) +
      lighting(cam, quiet, { aim: () => [w / 2, h], beams: 0 }).bank + beams + cans + end.body +
      stand(throne, 2.5) + put(throne, prize.body, 2.5, kitScale(0, throne.z) / 58) +
      [0, 4, 1, 3, 2].map((index) => stand(spots[index]) + put(spots[index], items[index].body, [1.72, 1.7, 1.56, 1.62, 1.02][index], index === 4 ? size(4) / 66 : 1)).join(""),
  );
}

export const worlds = { trending: trendingWorld, football: footballWorld, cricket: cricketWorld, basketball: basketballWorld, tennis: tennisWorld, motorsport: motorsportWorld };
