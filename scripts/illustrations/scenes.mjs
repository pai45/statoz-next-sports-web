/**
 * The rooms the quizzes are played in, 1440 by 960. A phone sees the middle
 * 444 across, with the game over the top two thirds, so each room keeps its
 * best thing low in the middle, its walls dim, and its sides for wide screens.
 */
import { arc, at, basketball, camera, cricketBall, dice, d, fill, floor, football, ink, line, linear, mix, n, op, paint, poly, radial, range, shadow, svg, tennisBall } from "./kit.mjs";
import { cup, helmet, plate } from "./props.mjs";
import { bust, crest, query, shade } from "./people.mjs";

export const sceneSize = [1440, 960];
const [W, H] = sceneSize;
const M = W / 2;

const moods = {
  football: { light: "#5cdfff", wall: ["#18304f", "#0b1526"], ground: ["#1c7a58", "#0e3f35"] },
  cricket: { light: "#8cc4ff", wall: ["#17315e", "#0a142a"], ground: ["#1c7448", "#0d3a2a"] },
  basketball: { light: "#ffb25c", wall: ["#2f2558", "#130f28"], ground: ["#c67f45", "#5b2f1c"] },
  tennis: { light: "#c9f26b", wall: ["#15403f", "#0a1c22"], ground: ["#2a69c4", "#143a78"] },
  motorsport: { light: "#ff7a6b", wall: ["#3c1b2c", "#170d1a"], ground: ["#39476a", "#1a2238"] },
};
const kitOf = { football: (id, r) => football(id, r, { turn: [16, 26, 10] }), cricket: (id, r) => cricketBall(id, r), basketball: (id, r) => basketball(id, r), tennis: (id, r) => tennisBall(id, r) };
/** The sport's ball standing on y = 0, or its helmet. */
const token = (sport, id, r) => { if (sport === "motorsport") { const one = helmet(id); return { defs: one.defs, body: at(-r * 0.02, 0, r / 40, one.body) }; } const one = kitOf[sport](id, r); return { defs: one.defs, body: at(0, -r, 1, one.body) }; };

const all = (more = "") => `<path d="M0 0h${W}v${H}H0z"${more}/>`;
const ellipse = (x, y, rx, ry, colour, more = "") => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${colour}"${more}/>`;
const glow = (id, colour, strength = 0.8) => radial(id, [[0, colour, strength], [0.35, colour, strength * 0.34], [1, colour, 0]]);
const slashes = (x, y, s, colour, more = "") => fill(range(3).map((index) => `M${n(x + index * s * 0.62)} ${n(y)}l${n(s * 0.42)} ${n(-s)}h${n(s * 0.3)}l${n(-s * 0.42)} ${n(s)}z`).join(""), colour, more);
const beam = (x, y, tx, ty, near, far, id, more = "") => poly([[x - near, y], [x + near, y], [tx + far, ty], [tx - far, ty]], `url(#${id})`, more);

/** Darkness where the game sits, and round the edges. */
const settle = (middle = 0.5, from = 0.62) => ({
  defs: linear("hush", [[0, ink, middle], [from * 0.8, ink, middle * 0.86], [from, ink, middle * 0.36], [from + 0.1, ink, 0], [0.92, ink, 0], [1, ink, 0.55]], [0, 0, 0, H], true) + radial("edge", [[0.45, ink, 0], [1, ink, 0.72]], [M, H * 0.56, 940]),
  body: all(' fill="url(#hush)"') + all(' fill="url(#edge)"'),
});

/** The backs of people watching, along the bottom of the page. */
function audience(seed, rim, { y = 960, big = 1, dark = "#060b16" } = {}) {
  const roll = dice(seed);
  return range(Math.ceil(17 / big)).map((index) => {
    const x = index * 92 * big + roll(-16, 16) - 10;
    const s = big * roll(0.86, 1.08);
    const up = y + roll(-8, 14);
    const shape = "M-52 40c0-34 14-46 38-51v-10c-9-6-14-17-14-30 0-20 11-32 28-32s28 12 28 32c0 13-5 24-14 30v10c24 5 38 17 38 51z";
    return at(x, up - 22 * s, s, `<path d="${shape}" fill="${dark}"/><path d="M-28-51c0-20 11-32 28-32s28 12 28 32" fill="none" stroke="${rim}" stroke-width="2"${op(0.5)}/><path d="M-50 20c4-18 16-26 36-31M50 20c-4-18-16-26-36-31" fill="none" stroke="${rim}" stroke-width="1.600"${op(0.28)}/>`);
  }).join("");
}

/* ---- Daily Quiz: five questions, five microphones ------------------------------------------- */

/** A reporter's microphone with a blank station cube, 120 tall, standing on y = 0. */
const mic = (colour, lean) => `<g transform="rotate(${lean})">${plate(-4.500, -64, 9, 64, 3, "#0b1120")}${plate(-3, -62, 2, 58, 1, "#8fa3c2", op(0.5))}${fill("M-16-88h32v28h-32z", colour)}${fill("M4-88h12v28h-12z", ink, op(0.28))}${fill("M-16-88h32v4h-32z", "#ffffff", op(0.4))}${slashes(-8.500, -67, 13, "#ffffff", op(0.85))}<ellipse cy="-103" rx="14.500" ry="17.500" fill="#1a2336"/><ellipse cy="-103" rx="14.500" ry="17.500" fill="url(#foam)"/><path d="M-9-113c3-5 8-7 13-6" fill="none" stroke="#c9d6e6" stroke-width="2" stroke-linecap="round"${op(0.55)}/></g>${ellipse(0, 0, 21, 5, "#0b1120")}`;

/** A broadcast camera on its legs, seen from behind and to the side; the lens end points at x = 1. */
const tvCamera = (rim) => line("M0-196L-44 0M0-196L46 0M0-196V-4", "#0b1222", 9, ' stroke-linecap="round"') + line("M-2-190L-44-2", rim, 1.800, op(0.5)) + fill("M-26-204h54v14h-54z", "#131d33") + fill("M-66-262h104v58h-104z", "#101a2e") + fill("M38-252l32-8v44l-32-8z", "#0b1222") + fill("M-66-262h104v5h-104z", rim, op(0.55)) + fill("M-54-280h60v14h-60z", "#0b1222") + `<circle cx="-54" cy="-246" r="4.500" fill="#ff4b3e"/><circle cx="-54" cy="-246" r="16" fill="url(#tally)"/>` + plate(-84, -250, 20, 26, 3, "#0b1222") + plate(-81, -247, 14, 19, 1.500, rim, op(0.5));

function press(sport) {
  const { light, wall } = moods[sport];
  const cam = camera({ eye: [0, 1.72, -5.2], look: [0, 1.62, 2.4], fov: 52, w: W, h: H, lift: 34 });
  const back = 2.3;
  const s = cam.scale([0, 1, back]);
  const [, base] = cam.to([0, 0, back]);
  const spot = (x, y) => [M + x * s, base - y * s];
  // The board behind: slashes and blank crests by turns.
  const marks = [];
  for (let row = 0; row < 8; row++) for (let column = -8; column <= 8; column++) {
    const [x, y] = spot(column * 0.6 + (row % 2) * 0.3, 0.35 + row * 0.42);
    if (Math.abs(x - M) > 3.5 * s) continue;
    marks.push((row + column) % 2 ? slashes(x - 13, y + 9, 19, light) : `<path d="M${n(x)} ${n(y - 13)}c4 2 8 3 12 2v12c0 7-5 11-12 14-7-3-12-7-12-14v-12c4 1 8 0 12-2z" fill="none" stroke="${light}" stroke-width="2.200"/>`);
  }
  const [left, top] = spot(-3.6, 3.5);
  const board = fill(`M${n(left)} ${n(top)}H${n(W - left)}V${n(base)}H${n(left)}z`, "url(#board)") + `<g${op(0.24)}>${marks.join("")}</g>` + line(`M${n(left)} ${n(top)}H${n(W - left)}`, light, 4, op(0.9)) + line(`M${n(left)} ${n(top)}V${n(base)}M${n(W - left)} ${n(top)}V${n(base)}`, light, 2, op(0.35));
  const folds = line(range(9).map((index) => `M${n(index * 34 - 6)} 0V${n(base)}M${n(W - index * 34 + 6)} 0V${n(base)}`).join(""), "#050912", 13, op(0.4));
  // The empty chair: yours.
  const [chairX, chairY] = cam.to([0, 0.78, 0.7]);
  const chair = at(chairX, chairY, cam.scale([0, 1, 0.7]) / 100, fill("M-36 4c-5-40-5-62 4-74 10-9 54-9 64 0 9 12 9 34 4 74z", "#0b1222") + fill("M-29 2c-4-36-4-55 3-65 9-7 43-7 52 0 7 10 7 29 3 65z", "#1b2847") + line("M-34-66c12-10 56-10 68 0", light, 2.200, op(0.75)));

  // The table, its edge lit.
  const tz = -0.25;
  const ts = cam.scale([0, 0.78, tz]);
  const [, topY] = cam.to([0, 0.78, tz]);
  const [, farY] = cam.to([0, 0.78, tz + 0.75]);
  const farS = cam.scale([0, 0.78, tz + 0.75]);
  const half = 2.35;
  const [, footY] = cam.to([0, 0.04, tz]);
  const table =
    ellipse(M, footY + 10, half * ts * 1.04, 26, ink, op(0.6)) + poly([[M - half * farS, farY], [M + half * farS, farY], [M + half * ts, topY], [M - half * ts, topY]], "url(#desk)") +
    fill(`M${n(M - half * ts)} ${n(topY)}h${n(half * 2 * ts)}v${n(footY - topY)}h${n(-half * 2 * ts)}z`, "url(#front)") + line(`M${n(M - half * ts)} ${n(topY + 2)}h${n(half * 2 * ts)}`, light, 5) + fill(`M${n(M - half * ts)} ${n(topY + 4)}h${n(half * 2 * ts)}v54h${n(-half * 2 * ts)}z`, "url(#under)") +
    line(range(8).filter((index) => index !== 3 && index !== 4).map((index) => `M${n(M - half * ts + ((index + 0.5) * half * 2 * ts) / 8)} ${n(topY + 24)}v${n(footY - topY - 40)}`).join(""), "#33456a", 1.600, op(0.6)) + slashes(M - 37, topY + 92, 52, light, op(0.95)) + slashes(M - 37, topY + 92, 52, "#ffffff", op(0.3));
  const colours = ["#ff8904", "#5cdfff", "#f4f8fc", "#51ff94", "#c27aff"];
  const mics = [-2, -1, 1, 2, 0].map((step) => { const x = M + step * 70; const y = topY - 3 - (2 - Math.abs(step)) * 1.500; return at(x, y, 1.180, mic(step === 0 ? "#c23b3b" : colours[step + 2], step * -5)); }).join("");
  const ball = token(sport, "ball", 33);
  const kit = at(M + 198, topY + 2, 1, shadow(38, 7, 0, 0.6) + ball.body);
  const glass = at(M - 200, topY - 4, 1, ellipse(0, 0, 17, 4, ink, op(0.5)) + fill("M-13-46h26l-3 45h-20z", "#dff3ff", op(0.2)) + fill("M-11.500-28h23l-2 26h-19z", "#8fd7ef", op(0.45)) + line("M-13-46h26l-3 45h-20z", "#e4f3ff", 1.600, op(0.8)) + line("M-8-40l2 34", "#ffffff", 2, op(0.6)));
  const lamps = [[250, 40], [520, 22], [920, 22], [1190, 40]];
  const lit = lamps.map(([x, y]) => `<g transform="translate(${x} ${y})"><circle r="110" fill="url(#lamp)"/>${plate(-34, -12, 68, 24, 4, "#24355a")}${range(4).map((index) => plate(-29 + index * 15, -7, 12, 14, 2, "#f4fbff")).join("")}</g>`).join("");
  const rays = lamps.map(([x, y]) => beam(x, y + 10, M + (x - M) * 0.28, 720, 26, 170, "ray")).join("");
  const crews = [[212, 1], [1232, -1]].map(([x, way]) => `<g transform="translate(${x} 948) scale(${way * 1.32} 1.320)">${tvCamera(light)}</g>`).join("");
  const end = settle(sport === "motorsport" ? 0.62 : 0.44);
  return svg(W, H,
    linear("wall", [[0, wall[0]], [1, wall[1]]]) + linear("board", [[0, mix(wall[0], "#ffffff", 0.06)], [1, mix(wall[1], light, 0.12)]]) + linear("desk", [[0, "#1b2847"], [1, "#3c4f7c"]]) + linear("front", [[0, "#1c2947"], [1, "#0b1222"]]) + linear("under", [[0, light, 0.42], [1, light, 0]]) + linear("carpet", [[0, mix(wall[1], light, 0.1)], [1, "#070c17"]]) + radial("foam", [[0, "#5d7199", 0.9], [0.5, "#26344f", 0.8], [1, "#0a101d", 0.9]], [-5, -109, 24]) + glow("tally", "#ff4b3e", 0.7) + glow("lamp", "#eaf6ff", 0.8) + linear("ray", [[0, "#eaf6ff", 0.36], [0.14, "#dcefff", 0.11], [0.6, light, 0.08], [1, light, 0]]) + glow("pool", light, 0.4) + ball.defs + end.defs,
    all(' fill="url(#wall)"') + folds + board + fill(`M0 ${n(base)}H${W}V${H}H0z`, "url(#carpet)") + ellipse(M, base + 60, 620, 90, "url(#pool)") + rays + lit + end.body + chair + ellipse(M, topY - 30, 430, 150, "url(#pool)", op(0.8)) + table + glass + kit + mics + crews + audience(sport.length + 4, light),
  );
}

/* ---- Guess the Player: down the tunnel -------------------------------------------------------- */

const clubs = [["halves", ["#b5323a", "#e4eef8"]], ["stripes", ["#1f6fb8", "#e4eef8"]], ["sash", ["#1f8a68", "#f0c04a"]], ["chevron", ["#e08a2c", "#1b2f57"]], ["hoops", ["#6d4bb0", "#e4eef8"]], ["quarters", ["#8fd7ef", "#1b2f57"]]];
/** A crest's outline as heights over its width, so it can hang on a wall seen at an angle. */
const roof = (u) => 0.5 - 0.09 * Math.abs(u) ** 0.8 * 1.1;
const keel = (u) => -0.5 + 0.56 * Math.abs(u * 2) ** 2.3 * 0.86;
function hung([kind, [a, b]], place) {
  const half = 0.42;
  const slice = (from, to, high = () => 9, low = () => -9) => { const steps = range(13).map((index) => from + ((to - from) * index) / 12); return [...steps.map((u) => place(u, Math.max(Math.min(roof(u), high(u)), keel(u)))), ...[...steps].reverse().map((u) => place(u, Math.min(Math.max(keel(u), low(u)), roof(u))))]; };
  const parts = {
    halves: [slice(0, half)], stripes: [slice(-0.28, -0.12), slice(0.02, 0.18), slice(0.3, half)], hoops: [slice(-half, half, () => 0.28, () => 0.1), slice(-half, half, () => -0.06, () => -0.24)],
    sash: [slice(-half, half, (u) => 0.26 - u * 0.9, (u) => 0.02 - u * 0.9)], chevron: [slice(-half, half, (u) => 0.2 - Math.abs(u) * 0.8, (u) => -0.02 - Math.abs(u) * 0.8)], quarters: [slice(0, half, () => 9, () => 0.02), slice(-half, 0, () => 0.02)],
  }[kind];
  return { outline: slice(-half, half), a, b, parts };
}

function tunnel(sport) {
  const { light, wall, ground } = moods[sport];
  const cam = camera({ eye: [0, 1.62, -9], look: [0, 1.62, 0], fov: 52, w: W, h: H, lift: 176 });
  const [half, high, end] = [2.15, 3, 4.2];
  const quad = (points, colour, more) => cam.fill(points, colour, more);
  const wallAt = (side, z0, z1, y0, y1, colour, more) => quad([[side * half, y0, z0], [side * half, y0, z1], [side * half, y1, z1], [side * half, y1, z0]], colour, more);
  const [mx, my] = cam.to([-half, high, end]);
  const [nx, ny] = cam.to([half, 0, end]);
  const [mw, mh] = [nx - mx, ny - my];
  // Outside: the ground, the crowd and the lights.
  const roll = dice(17);
  const horizon = my + mh * 0.6;
  const outside =
    fill(`M${n(mx)} ${n(my)}h${n(mw)}v${n(mh)}h${n(-mw)}z`, "url(#night)") +
    range(6).map((row) => line(`M${n(mx)} ${n(horizon - 8 - row * 11)}h${n(mw)}`, mix("#dfeefc", light, roll(0.1, 0.5)), 6, `${op(0.5)} stroke-dasharray=".1 ${n(roll(8.2, 9.8))}" stroke-dashoffset="${n(roll(0, 9))}" stroke-linecap="round"`)).join("") +
    [0.16, 0.38, 0.62, 0.84].map((t) => `<circle cx="${n(mx + mw * t)}" cy="${n(my + 20)}" r="46" fill="url(#lamp)"/>${plate(mx + mw * t - 13, my + 15, 26, 9, 2, "#ffffff")}`).join("") +
    fill(`M${n(mx)} ${n(horizon)}h${n(mw)}v${n(ny - horizon)}h${n(-mw)}z`, "url(#turf)") + line(`M${n(mx)} ${n(horizon + 1)}h${n(mw)}`, "#ffffff", 2.500, op(0.8));
  // Ribs, light strips and panels.
  const ribs = range(8).map((index) => { const z = -8 + index * 1.72; return cam.line([[-half, 0, z], [-half, high, z], [half, high, z], [half, 0, z]], "#060b16", Math.max(2, cam.scale([0, 1, z]) * 0.05), op(0.75)); }).join("");
  const strips = [-1, 1].map((side) => cam.line([[side * half, high - 0.32, -8.2], [side * half, high - 0.32, end]], light, 5, op(0.95)) + cam.line([[side * half, 0.12, -8.2], [side * half, 0.12, end]], light, 3, op(0.7))).join("") + [-1, 1].map((side) => wallAt(side, -8.2, end, high - 0.9, high - 0.3, `url(#wash${side < 0 ? "L" : "R"})`)).join("");
  const crests = [-1, 1].flatMap((side) => range(6).map((index) => {
    const z = -6.6 + index * 1.72;
    const place = (u, v) => [side * half, 1.62 + v * 1.12, z + u * 1.3 * side * -1];
    const frame = wallAt(side, z - 0.72, z + 0.72, 0.92, 2.32, "#0a1222", op(0.7)) + cam.line([[side * half, 0.92, z - 0.72], [side * half, 0.92, z + 0.72], [side * half, 2.32, z + 0.72], [side * half, 2.32, z - 0.72], [side * half, 0.92, z - 0.72]], light, 2, op(0.5));
    const { outline, a, b, parts } = hung(clubs[(index * 2 + (side > 0 ? 1 : 0)) % clubs.length], place);
    return frame + cam.fill(outline, a) + parts.map((part) => cam.fill(part, b)).join("") + `<path d="${cam.shape(outline)}" fill="none" stroke="#e4eef8" stroke-width="${n(Math.max(1.4, cam.scale([side * half, 1.6, z]) * 0.028))}" stroke-linejoin="round"/>`;
  })).join("");
  const lampsAbove = range(5).map((index) => { const z = -6.4 + index * 2.1; return quad([[-0.7, high, z], [0.7, high, z], [0.7, high, z + 0.9], [-0.7, high, z + 0.9]], "#eaf6ff", op(0.12 + index * 0.13)); }).join("");
  // Someone standing in the light, with their shadow coming towards us.
  const z = -0.4;
  const [px, py] = cam.to([0, 0, z]);
  const tall = cam.scale([0, 1, z]) * 1.98;
  const u = tall / 222;
  const legs = "M-26-2h52c3 22 3 36 1 52l-3 52h-17l-5-70-2-8-2 8-5 70h-17l-3-52c-2-16-2-30 1-52z";
  const spinning = sport === "basketball" ? basketball("spin", 13) : null;
  const figure = at(px, py - 104 * u, u, `<path d="${legs}" fill="#ffffff" stroke="#ffffff" stroke-width="3.200" stroke-linejoin="round"/>` + shade(sport, "#ffffff", "#070d1a") + `<path d="${legs}" fill="#070d1a"/><path d="M-31 100h17v5h-17zM14 100h17v5h-17z" fill="#070d1a"/>` + (spinning ? at(59, -108, 1, spinning.body) : ""));
  const cast = cam.fill([[-0.36, 0.01, z], [0.36, 0.01, z], [0.95, 0.01, -6.4], [-0.95, 0.01, -6.4]], "url(#cast)");
  const finish = settle(0.42, 0.6);
  return svg(W, H,
    linear("side", [[0, mix(wall[0], "#ffffff", 0.05)], [1, wall[1]]]) + linear("washL", [[0, light, 0], [1, light, 0.34]]) + linear("washR", [[0, light, 0], [1, light, 0.34]]) + linear("above", [[0, "#0a1120"], [1, mix(wall[0], "#ffffff", 0.05)]], [0, 0, 0, my], true) + linear("rubber", [[0, mix(ground[1], light, 0.5)], [0.25, "#1b2744"], [1, "#0a1020"]], [0, ny, 0, H], true) + linear("night", [[0, "#16325e"], [1, "#5b9bd6"]]) + linear("turf", [[0, mix(ground[0], "#ffffff", 0.35)], [1, ground[0]]]) + glow("lamp", "#ffffff", 0.95) + radial("burst", [[0, "#ffffff", 0.75], [0.2, light, 0.42], [0.6, light, 0.1], [1, light, 0]]) + linear("cast", [[0, "#03060d", 0.85], [1, "#03060d", 0]], [0, py, 0, py + 220], true) + (spinning?.defs ?? "") + finish.defs,
    all(` fill="${wall[1]}"`) + outside + quad([[-half, high, -8.3], [half, high, -8.3], [half, high, end], [-half, high, end]], "url(#above)") + wallAt(-1, -8.3, end, 0, high, "url(#side)") + wallAt(1, -8.3, end, 0, high, "url(#side)") + quad([[-half, 0, -8.3], [half, 0, -8.3], [half, 0, end], [-half, 0, end]], "url(#rubber)") + lampsAbove + ribs + strips + crests + finish.body +
      ellipse(px, (my + ny) / 2 + 20, 420, 300, "url(#burst)") + poly([[mx, ny], [nx, ny], [nx + 170, ny + 190], [mx - 170, ny + 190]], light, op(0.1)) + cast + figure,
  );
}

/* ---- Higher or Lower: one lift up, one lift down ------------------------------------------------ */

function lifts(sport) {
  const { light, wall, ground } = moods[sport];
  const [up, down] = ["#51ff94", "#ff5f4a"];
  // Bars along the back wall, climbing and falling.
  const roll = dice(23);
  const bars = range(33).map((index) => { const x = 18 + index * 43.500; const wave = 0.5 + 0.5 * Math.sin(index * 0.5 + 0.6); const high = 90 + wave * 250 + roll(-30, 30); return { x, high, colour: index % 2 ? up : down }; });
  const lines = bars.map(({ x, high }) => fill(`M${n(x)} 640v${n(-high)}h26v${n(high)}z`, "url(#bar)") + fill(`M${n(x)} ${n(640 - high)}h26v5h-26z`, light, op(0.75))).join("");
  const [fx, fy, rx, ry] = [M, 850, 560, 118];
  const u = (value) => n(fx + value * rx);
  const v = (value) => n(fy + value * ry);
  const chalk = { football: line(`M${u(0)} ${v(-1)}V${v(1)}`, "#e4f3ee", 4, op(0.6)) + `<ellipse cx="${fx}" cy="${fy}" rx="230" ry="48" fill="none" stroke="#e4f3ee" stroke-width="4"${op(0.6)}/>`, cricket: poly([[u(-0.8), v(-0.3)], [u(0.8), v(-0.3)], [u(0.88), v(0.36)], [u(-0.88), v(0.36)]], "#b8955a", op(0.7)) + line(`M${u(-0.62)} ${v(-0.3)}L${u(-0.68)} ${v(0.36)}M${u(0.62)} ${v(-0.3)}L${u(0.68)} ${v(0.36)}`, "#fff8ea", 4, op(0.7)), basketball: line(range(13).map((index) => `M${u(-0.96 + index * 0.16)} ${v(-1)}L${u((-0.96 + index * 0.16) * 1.1)} ${v(1)}`).join(""), "#4d2614", 2, op(0.5)) + `<ellipse cx="${fx}" cy="${fy}" rx="250" ry="52" fill="none" stroke="#fff3e2" stroke-width="4"${op(0.6)}/>`, tennis: line(`M${u(-0.7)} ${v(-0.62)}H${u(0.7)}L${u(0.8)} ${v(0.62)}H${u(-0.8)}zM${u(-0.75)} ${v(0)}H${u(0.75)}`, "#f6fbff", 4, op(0.7)), motorsport: range(2).flatMap((row) => range(20).map((index) => ((row + index) % 2 ? fill(`M${u(-0.8 + index * 0.08)} ${v(0.52 + row * 0.13)}h${n(0.08 * rx)}v${n(0.13 * ry)}h${n(-0.08 * rx)}z`, "#f4f8fc", op(0.75)) : ""))).join("") }[sport];
  const ring = (x, y, a, b, colour, width, more = "") => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(a)}" ry="${n(b)}" fill="none" stroke="${colour}" stroke-width="${width}"${more}/>`;
  const stage = ellipse(fx, fy + 44, rx + 60, ry + 40, "url(#pool)") + `<path d="M${fx - rx} ${fy}v30a${rx} ${ry} 0 0 0 ${rx * 2} 0v-30z" fill="url(#rim)"/>` + ellipse(fx, fy, rx, ry, "url(#ground)") + `<g clip-path="url(#disc)">${chalk}</g>` + (sport === "motorsport" ? ring(fx, fy, rx - 16, ry - 5, "#f4f8fc", 13) + ring(fx, fy, rx - 16, ry - 5, "#e23b30", 13, ' stroke-dasharray="44 44"') : "") + ring(fx, fy, rx, ry, light, 5) + line(`M${fx - rx} ${fy + 17}a${rx} ${ry} 0 0 0 ${rx * 2} 0`, light, 3, op(0.5));
  /** A round platform on its shaft; the marks on the shaft say which way it is going. */
  const lift = (x, y, colour, way, id) => {
    const [r, squash, foot] = [98, 21, 862];
    const shaft = 44;
    const long = foot - y - 26;
    const steps = Math.max(1, Math.floor(long / 26));
    const chevrons = range(steps).map((index) => `M${x - 20} ${n(y + 48 + index * 26 + (way > 0 ? 11 : 0))}l20 ${way > 0 ? -11 : 11} 20 ${way > 0 ? 11 : -11}`).join("");
    return ellipse(x, foot + 6, 92, 20, ink, op(0.55)) + ellipse(x, foot, 70, 15, "#121b30") + ring(x, foot, 70, 15, colour, 3, op(0.8)) + `<path d="M${x - shaft} ${y + 20}v${n(foot - y - 22)}a${shaft} 9 0 0 0 ${shaft * 2} 0v${n(y - foot + 22)}z" fill="url(#shaft)"/>` + line(chevrons, colour, 6, ' stroke-linecap="round" stroke-linejoin="round"') +
      poly([[x - r + 6, y], [x + r - 6, y], [x + r + 34, y - 330], [x - r - 34, y - 330]], `url(#${id})`) + `<path d="M${x - r} ${y}v20a${r} ${squash} 0 0 0 ${r * 2} 0v-20z" fill="url(#rim)"/>` + line(`M${x - r} ${y + 11}a${r} ${squash} 0 0 0 ${r * 2} 0`, colour, 3, op(0.9)) + ellipse(x, y, r, squash, "#3b4e7c") + ellipse(x, y, r * 0.72, squash * 0.7, "url(#pad)") + ring(x, y, r, squash, colour, 4.500) + ring(x, y, r * 0.6, squash * 0.58, colour, 2.400, op(0.8));
  };
  const ball = token(sport, "ball", 40);
  const [lx, ly, hx, hy] = [608, 822, 832, 712];
  const lamps = range(6).map((index) => 170 + index * 220).map((x) => `<g transform="translate(${x} 26)"><circle r="96" fill="url(#lamp)"/>${plate(-28, -9, 56, 19, 4, "#24355a")}${range(4).map((index) => plate(-24 + index * 12.500, -5, 10, 11, 1.600, "#f4fbff")).join("")}</g>`).join("");
  const end = settle(0.46, 0.6);
  return svg(W, H,
    linear("wall", [[0, wall[0]], [1, wall[1]]]) + linear("bar", [[0, light, 0.34], [1, light, 0.03]]) + linear("floor", [[0, "#131d35"], [1, "#070c17"]]) + linear("rim", [[0, "#41568b"], [1, "#0b1222"]]) + linear("ground", [[0, ground[1]], [1, ground[0]]]) + linear("shaft", [[0, "#0d1528"], [0.35, "#40558a"], [1, "#0a1020"]], [0, 0, 1, 0]) + radial("pad", [[0, "#dff3ff", 0.55], [1, "#dff3ff", 0]]) + linear("bu", [[0, up, 0], [1, up, 0.4]]) + linear("bd", [[0, down, 0], [1, down, 0.36]]) + glow("lamp", "#eaf6ff", 0.7) + glow("pool", light, 0.42) + `<clipPath id="disc"><ellipse cx="${fx}" cy="${fy}" rx="${rx - 2}" ry="${ry - 1}"/></clipPath>` + ball.defs + end.defs,
    all(' fill="url(#wall)"') + lines + fill(`M0 640H${W}V${H}H0z`, "url(#floor)") + line(`M0 640H${W}`, light, 3, op(0.45)) + lamps + end.body + stage + lift(hx, hy, up, 1, "bu") + lift(lx, ly, down, -1, "bd") + at(lx, ly - 2, 1, shadow(44, 9, 0, 0.5) + ball.body) + at(hx, hy - 60, 0.62, `<path d="${query}" fill="none" stroke="${mix(up, ink, 0.7)}" stroke-width="26" stroke-linecap="round" transform="translate(3 3)"/><path d="${query}" fill="none" stroke="#ffffff" stroke-width="18" stroke-linecap="round"/><circle cx="1" cy="46" r="12" fill="#ffffff"/>`),
  );
}

/* ---- Football Grid: the manager's table ----------------------------------------------------------- */

const cross = (x, y, r, colour, width = 9, more = "") => line(`M${n(x - r)} ${n(y - r)}l${n(r * 2)} ${n(r * 2)}M${n(x + r)} ${n(y - r)}l${n(-r * 2)} ${n(r * 2)}`, colour, width, ` stroke-linecap="round"${more}`);
const nought = (x, y, r, colour, width = 9, more = "") => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="none" stroke="${colour}" stroke-width="${width}"${more}/>`;
const run = (data, colour, more = "") => line(data, colour, 7, ` stroke-dasharray="20 15" stroke-linecap="round"${more}`);

function tactics() {
  const accent = "#c27aff";
  const [mine, theirs] = ["#5cdfff", "#ff8904"];
  // The glass board on the wall: half a pitch each side of the grid.
  const board = fill("M60 74h1320v548H60z", "url(#glass)") + line("M60 74h1320v548H60z", "#50648a", 6) + line("M60 74h1320", accent, 4, op(0.9)) + fill("M130 74h270l-210 548H60V256z", "#ffffff", op(0.04)) + fill("M980 74h120L890 622H770z", "#ffffff", op(0.035)) +
    `<g${op(0.5)}>${line("M110 116h1220v464H110zM720 116v464M110 214h190v268H110M110 286h74v124h-74M1330 214h-190v268h190M1330 286h-74v124h74M300 300a74 74 0 0 1 0 96M1140 300a74 74 0 0 0 0 96", "#dff0ff", 4)}<circle cx="720" cy="348" r="92" fill="none" stroke="#dff0ff" stroke-width="4"/></g>`;
  const play = `<g${op(0.85)}>${cross(392, 206, 19, theirs)}${cross(258, 350, 19, theirs)}${cross(404, 470, 19, theirs)}${nought(222, 170, 20, mine)}${nought(176, 498, 20, mine)}${nought(430, 338, 20, mine)}${run("M242 182C300 214 330 250 336 306", mine)}${line("M322 290l14 20 14-20", mine, 7, ' stroke-linecap="round" stroke-linejoin="round"')}${run("M200 488C270 470 306 440 326 396", mine)}${cross(1050, 180, 19, theirs)}${cross(1190, 350, 19, theirs)}${cross(1040, 508, 19, theirs)}${nought(1212, 178, 20, mine)}${nought(1010, 344, 20, mine)}${nought(1240, 506, 20, mine)}${run("M1030 334C1080 290 1110 262 1168 252", mine)}${line("M1150 240l22 11-17 18", mine, 7, ' stroke-linecap="round" stroke-linejoin="round"')}${run("M1062 494C1120 470 1150 446 1168 398", theirs)}${line("M1154 414l15-20 12 22", theirs, 7, ' stroke-linecap="round" stroke-linejoin="round"')}</g>`;

  // The table: a magnetic pitch lying in front of us.
  const cam = camera({ eye: [0, 2.35, -3.1], look: [0, 0.9, 0.35], fov: 50, w: W, h: H, lift: 262 });
  const y = 0.9;
  const on = (points) => floor(points, y);
  const [hw, hd] = [1.02, 0.56];
  const slab = cam.fill(on([[-3, -1.5], [3, -1.5], [3, 1.05], [-3, 1.05]]), "url(#wood)") + line(cam.path(range(11).map((index) => on([[-3, -1.31 + index * 0.23], [3, -1.31 + index * 0.23]]))), "#0a1122", 2, op(0.45)) + cam.line(on([[-3, 1.05], [3, 1.05]]), accent, 3, op(0.8));
  const mat = cam.fill(on([[-hw - 0.07, -hd - 0.07], [hw + 0.07, -hd - 0.07], [hw + 0.07, hd + 0.07], [-hw - 0.07, hd + 0.07]]), "#0b1222") + range(8).map((index) => cam.fill(on([[-hw + (index * hw) / 4, -hd], [-hw + ((index + 1) * hw) / 4, -hd], [-hw + ((index + 1) * hw) / 4, hd], [-hw + (index * hw) / 4, hd]]), index % 2 ? "#23865f" : "#1c7452")).join("");
  const chalk = (points) => cam.line(on(points), "#eaf7f1", 3.200, op(0.9));
  const pitch = chalk([[-hw + 0.04, -hd + 0.04], [hw - 0.04, -hd + 0.04], [hw - 0.04, hd - 0.04], [-hw + 0.04, hd - 0.04], [-hw + 0.04, -hd + 0.04]]) + chalk([[0, -hd + 0.04], [0, hd - 0.04]]) + cam.line(arc(0, 0, 0.17, 0, 360, y, 36), "#eaf7f1", 3.200, op(0.9)) + [-1, 1].map((side) => chalk([[side * (hw - 0.04), -0.3], [side * (hw - 0.3), -0.3], [side * (hw - 0.3), 0.3], [side * (hw - 0.04), 0.3]]) + chalk([[side * (hw - 0.04), -0.15], [side * (hw - 0.14), -0.15], [side * (hw - 0.14), 0.15], [side * (hw - 0.04), 0.15]])).join("");
  const magnet = ([x, z], colour) => { const [cx, cy] = cam.to([x, y, z]); const r = cam.scale([x, y, z]) * 0.062; const flat = 0.62; return ellipse(cx + 5, cy + 5, r * 1.06, r * flat * 1.06, ink, op(0.45)) + fill(`M${n(cx - r)} ${n(cy - r * 0.34)}v${n(r * 0.34)}a${n(r)} ${n(r * flat)} 0 0 0 ${n(r * 2)} 0v${n(-r * 0.34)}z`, mix(colour, ink, 0.45)) + ellipse(cx, cy - r * 0.34, r, r * flat, colour) + `<path d="M${n(cx - r * 0.66)} ${n(cy - r * 0.44)}a${n(r * 0.72)} ${n(r * flat * 0.72)} 0 0 1 ${n(r * 0.9)} ${n(-r * 0.3)}" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round"${op(0.8)}/>`; };
  const ours = [[-0.86, 0], [-0.58, 0.33], [-0.6, -0.3], [-0.28, 0.12], [-0.22, -0.24], [0.2, 0.32], [0.3, -0.06]];
  const rivals = [[0.86, 0], [0.62, 0.28], [0.6, -0.3], [0.36, 0.16], [0.06, -0.36], [-0.06, 0.4], [-0.42, -0.06]];
  const pieces = [...ours.map((spot) => [spot, mine]), ...rivals.map((spot) => [spot, theirs])].sort(([a], [b]) => b[1] - a[1]).map(([spot, colour]) => magnet(spot, colour)).join("");
  const arrow = cam.line(on([[0.3, -0.06], [0.46, -0.13], [0.62, -0.1], [0.78, 0.06]]), "#ffffff", 6, ' stroke-dasharray="15 11" stroke-linecap="round"') + cam.fill(on([[0.72, 0.08], [0.86, 0.12], [0.81, -0.02]]), "#ffffff");
  // A football and a marker beside it, and a mug for a long night.
  const ball = football("ball", 58, { turn: [14, 30, -6] });
  const [bx, by] = cam.to([1.42, y, -0.12]);
  const [gx, gy] = cam.to([-1.4, y, 0.12]);
  const mug = at(gx, gy, 1.250, ellipse(4, 2, 44, 12, ink, op(0.5)) + `<path d="M34-52c26-6 30 30 0 34" fill="none" stroke="#7a3fd0" stroke-width="9"/>` + fill("M-36-68h72v58c0 14-72 14-72 0z", "url(#mug)") + ellipse(0, -68, 36, 9, "#e9dcff") + ellipse(0, -67, 30, 6.500, "#2a160c") + slashes(-17, -22, 24, "#ffffff", op(0.9)));
  const pen = cam.line(on([[-0.95, -0.76], [-0.5, -0.7]]), ink, 17, `${op(0.4)} stroke-linecap="round"`) + cam.line(floor([[-0.95, -0.74], [-0.56, -0.69]], y + 0.03), "#e4eef8", 15, ' stroke-linecap="round"') + cam.line(floor([[-0.62, -0.698], [-0.5, -0.683]], y + 0.03), accent, 16, ' stroke-linecap="round"');
  const lamp = `<path d="M720 0v26" stroke="#50648a" stroke-width="6"/>` + fill("M640 58l26-32h108l26 32z", "#22304c") + line("M640 58h160", "#fff4dc", 6) + ellipse(720, 66, 260, 60, "url(#lamp)");
  const end = settle(0.4, 0.6);
  return svg(W, H,
    linear("wall", [[0, "#1d2544"], [1, "#0d1326"]]) + linear("glass", [[0, "#22335a"], [1, "#152140"]]) + linear("wood", [[0, "#1f2b4d"], [1, "#37497c"]]) + linear("mug", [[0, "#9a5cf0"], [0.4, "#c79bff"], [1, "#5d2ea6"]], [0, 0, 1, 0]) + glow("lamp", "#fff4dc", 0.8) + linear("cone", [[0, "#fff4dc", 0.2], [1, "#fff4dc", 0]]) + glow("pool", "#e9dcff", 0.34) + ball.defs + end.defs,
    all(' fill="url(#wall)"') + board + play + lamp + poly([[650, 62], [790, 62], [1180, 800], [260, 800]], "url(#cone)") + end.body + slab + ellipse(M, 790, 520, 150, "url(#pool)") + mat + pitch + arrow + pieces + pen + mug + at(bx, by, 1, shadow(70, 15, -4, 0.6) + at(0, -56, 1, ball.body)),
  );
}

/* ---- Connections: the detective's desk ---------------------------------------------------------------- */

const faces = [
  { own: { shirt: ["#5cbcf0", "#1b5f94"] }, wall: "#23406e" }, { own: { shirt: ["#ff6b57", "#a8252c"], skin: "#8a563c", hair: "#150f10" }, wall: "#4a2a4a" },
  { own: { shirt: ["#4fd39a", "#16694c"], skin: "#d9a582", hair: "#5a3a24" }, wall: "#1f4a4a" }, { own: { shirt: ["#c79bff", "#6d3fb0"], skin: "#b57a55" }, wall: "#33335f" },
];

function evidence() {
  const gold = "#fdc700";
  const busts = faces.map(({ own }, index) => bust(`p${index}`, "football", own));
  /** A photo print, 96 by 118, its middle at 0,0. */
  const print = (index) => fill("M-46-57h96v118h-96z", ink, op(0.4)) + fill("M-48-59h96v118h-96z", "#f1f5fa") + fill("M-40-51h80v80h-80z", faces[index].wall) + `<use href="#f${index}"/>` + line("M-26 44h52", "#a9bbd4", 5, ' stroke-linecap="round"');
  const pinned = [[170, 210, -7, 0], [392, 150, 5, 1], [300, 398, 4, 2], [116, 470, 8, 3], [1050, 160, -5, 3], [1268, 232, 7, 2], [1140, 400, -6, 0], [1330, 478, 5, 1]];
  const tops = pinned.map(([x, y, lean]) => { const a = (lean * Math.PI) / 180; return [x + Math.sin(a) * 52, y - Math.cos(a) * 52]; });
  const joined = [[0, 1], [0, 2], [1, 2], [2, 3], [1, 4], [4, 5], [4, 6], [5, 6], [6, 7]].map(([a, b]) => { const [p, q] = [tops[a], tops[b]]; return `M${n(p[0])} ${n(p[1])}Q${n((p[0] + q[0]) / 2)} ${n((p[1] + q[1]) / 2 + 26)} ${n(q[0])} ${n(q[1])}`; }).join("");
  const wall = pinned.map(([x, y, lean, who]) => `<g transform="translate(${x} ${y}) rotate(${lean})">${print(who)}</g>`).join("") + line(joined, ink, 7, op(0.3)) + line(joined, gold, 3.600, op(0.9)) + tops.map(([x, y]) => `<circle cx="${n(x)}" cy="${n(y)}" r="9" fill="${gold}"/><circle cx="${n(x - 2.500)}" cy="${n(y - 2.500)}" r="3" fill="#ffffff"/>`).join("");
  const paper = [[600, 170, -4], [830, 220, 5], [640, 420, 3], [900, 470, -5]].map(([x, y, lean]) => `<g transform="translate(${x} ${y}) rotate(${lean})"${op(0.16)}>${fill("M-44-56h88v112h-88z", "#c9d6e6")}${line("M-30-34h60M-30-16h60M-30 2h44M-30 20h52", "#8fa3c2", 5, ' stroke-linecap="round"')}</g>`).join("");

  // On the desk: four prints, one string, one blank crest.
  const club = crest("club", "halves", [mix(gold, "#7a4a00", 0.35), gold], "#fff6d6");
  const laid = [[556, 790, -9, 0], [664, 768, 3, 1], [776, 768, -4, 2], [884, 790, 8, 3]];
  const heads = laid.map(([x, y, lean]) => { const a = (lean * Math.PI) / 180; return [x + Math.sin(a) * -38, y + Math.cos(a) * 38 * 0.9]; });
  const string = heads.map(([x, y]) => `M${n(x)} ${n(y)}Q${n((x + M) / 2)} ${n(y + 42)} ${M} 884`).join("");
  const desk = fill(`M0 676H${W}V${H}H0z`, "url(#desk)") + line(`M0 678H${W}`, "#ffe9b0", 3, op(0.5)) + line("M0 742h1440M0 826h1440M0 922h1440", "#0a1020", 2.500, op(0.4)) + ellipse(M, 800, 470, 170, "url(#warm)");
  const prints = laid.map(([x, y, lean, who]) => `<g transform="translate(${x} ${y}) rotate(${lean}) scale(.98 .88)">${print(who)}</g>`).join("");
  // The lamp leans in from the left, the glass lies on the right.
  const lamp = ellipse(402, 742, 66, 15, ink, op(0.5)) + ellipse(402, 735, 60, 14, "#1b2847") + ellipse(402, 731, 60, 14, "#33456a") + line("M402 730L354 610L470 520", "#0a1120", 15, ' stroke-linecap="round" stroke-linejoin="round"') + line("M402 730L354 610L470 520", "#50648a", 9, ' stroke-linecap="round" stroke-linejoin="round"') + `<circle cx="354" cy="610" r="12" fill="${gold}"/>` + `<g transform="translate(478 522) rotate(-32)">${fill("M-26-34h52l34 62h-120z", "url(#shade)")}${ellipse(0, 28, 60, 13, "#fff4cf")}${line("M-26-34h52", "#ffe9b0", 4)}</g>`;
  const cone = poly([[440, 566], [536, 510], [1090, 860], [450, 1010]], "url(#cone)");
  const loupe = `<g transform="translate(1012 836) rotate(38)">${line("M0 66v84", ink, 24, `${op(0.4)} stroke-linecap="round" transform="translate(6 6)"`)}${line("M0 66v84", "#7a4a16", 20, ' stroke-linecap="round"')}${line("M-4 72v70", "#d99b3a", 5, ` stroke-linecap="round"${op(0.8)}`)}<circle r="60" fill="#8fd7ef"${op(0.2)}/><circle r="60" fill="none" stroke="#0a1120" stroke-width="15"/><circle r="60" fill="none" stroke="url(#brass)" stroke-width="10"/><path d="M-38-18a43 43 0 0 1 34-26" fill="none" stroke="#ffffff" stroke-width="7" stroke-linecap="round"${op(0.8)}/></g>`;
  const end = settle(0.46, 0.58);
  return svg(W, H,
    linear("wall", [[0, "#26304f"], [1, "#10172c"]]) + linear("desk", [[0, "#4a3350"], [0.25, "#33284a"], [1, "#120f22"]]) + linear("shade", [[0, "#ffd95c"], [1, "#b8790e"]], [0, 0, 1, 0]) + linear("brass", [[0, "#fff0b8"], [0.5, "#e0a030"], [1, "#7a4a10"]], [0, 0, 1, 1]) + radial("warm", [[0, "#ffe2a0", 0.6], [0.5, "#ffb648", 0.2], [1, "#ffb648", 0]]) + linear("cone", [[0, "#fff0c4", 0.55], [0.6, "#ffcf70", 0.16], [1, "#ffcf70", 0]], [488, 538, 705, 880], true) + glow("crestlight", gold, 0.7) + `<pattern id="cork" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="5" cy="6" r="1.600" fill="#0a1020"/><circle cx="15" cy="16" r="1.200" fill="#4a5c88"/></pattern><clipPath id="pic"><path d="M-40-51h80v80h-80z"/></clipPath>` + busts.map(({ defs, body }, index) => `${defs}<g id="f${index}" clip-path="url(#pic)">${at(0, 31, 0.72, body)}</g>`).join("") + club.defs + end.defs,
    all(' fill="url(#wall)"') + all(` fill="url(#cork)"${op(0.5)}`) + paper + wall + end.body + desk + prints + line(string, ink, 8, op(0.35)) + line(string, "#fff0b8", 3.800) + heads.map(([x, y]) => `<circle cx="${n(x)}" cy="${n(y)}" r="8" fill="${gold}"/><circle cx="${n(x - 2)}" cy="${n(y - 2)}" r="2.600" fill="#ffffff"/>`).join("") + `<circle cx="${M}" cy="886" r="92" fill="url(#crestlight)"/>` + at(M, 884, 1.620, club.body) + at(M, 886, 0.5, `<path d="${query}" fill="none" stroke="#3a2600" stroke-width="16" stroke-linecap="round"/><circle cx="1" cy="39" r="10" fill="#3a2600"/>`) + loupe + cone + lamp,
  );
}

/* ---- Football Bingo: the cup draw ------------------------------------------------------------------------- */

function draw() {
  const amber = "#ffb968";
  const one = football("one", 21, { turn: [20, 18, 0] });
  const two = football("two", 21, { turn: [-34, 60, 12] });
  const spots = [[-46, 40, 0], [0, 50, 40], [46, 39, 80], [-58, -2, 130], [-18, 10, 20], [26, 5, 200], [62, -4, 60], [-28, -32, 160], [14, -35, 110]];
  /** A glass bowl of balls on a gold stand; its foot is at y = 0. */
  const bowl = (x, y, s, flip) => at(x, y, s, ellipse(0, 4, 84, 16, ink, op(0.5)) + fill("M-56 0c0-18 14-20 20-46h72c6 26 20 28 20 46-28 14-84 14-112 0z", "url(#gold)") + `<g transform="translate(0 -128)"><circle r="86" fill="url(#back)"/><g transform="scale(${flip} 1)">${spots.map(([bx, by, angle], index) => `<use href="#${index % 2 ? "b2" : "b1"}" transform="translate(${bx} ${by}) rotate(${angle})"/>`).join("")}</g><circle r="86" fill="url(#shine)"${op(0.5)}/><circle r="86" fill="none" stroke="#e8f6ff" stroke-width="4"${op(0.85)}/><path d="M-68-24c8-28 28-46 54-52" fill="none" stroke="#ffffff" stroke-width="8" stroke-linecap="round"${op(0.8)}/><path d="M64 36c-6 16-18 28-30 34" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round"${op(0.5)}/></g>` + fill("M-40-56h80l8 18h-96z", "url(#gold)") + ellipse(0, -212, 34, 9, "#8a5312") + ellipse(0, -215, 34, 9, "url(#gold)") + ellipse(0, -215, 25, 6, "#1b2f57"));
  const plinth = (x, top, half, colour) => fill(`M${x - half} ${top}h${half * 2}l10 ${n(900 - top)}h${-half * 2 - 20}z`, "url(#block)") + ellipse(x, top, half, 15, "#50648a") + `<ellipse cx="${x}" cy="${top}" rx="${half}" ry="15" fill="none" stroke="${colour}" stroke-width="4"/>` + slashes(x - 19, top + 62, 27, colour, op(0.85));
  // Arches of light over the stage, and a sky of small lamps.
  const roll = dice(31);
  const arches = range(6).map((index) => { const r = 330 + index * 92; return `<path d="M${M - r} 740A${r} ${r * 0.93} 0 0 1 ${M + r} 740" fill="none" stroke="${index % 2 ? "#5cdfff" : amber}" stroke-width="${index % 2 ? 4 : 7}"${op(0.5 - index * 0.05)}/>`; }).join("");
  const stars = line(range(110).map(() => `M${n(roll(0, W))} ${n(roll(0, 640))}h.1`).join(""), "#dff0ff", 4, `${op(0.5)} stroke-linecap="round"`) + line(range(40).map(() => `M${n(roll(0, W))} ${n(roll(0, 640))}h.1`).join(""), amber, 6, `${op(0.55)} stroke-linecap="round"`);
  const confetti = range(46).map(() => { const [x, y, a] = [roll(20, W - 20), roll(30, 900), roll(0, 180)]; return `<path d="M-6-3h12v6h-12z" fill="${["#5cdfff", amber, "#f4f8fc", "#51ff94", "#ff94c1"][Math.floor(roll(0, 5))]}" transform="translate(${n(x)} ${n(y)}) rotate(${n(a)})"/>`; }).join("");
  const prize = cup("cup");
  const steps = ellipse(M, 900, 700, 84, "#101a30") + `<ellipse cx="${M}" cy="892" rx="690" ry="80" fill="url(#deck)"/><ellipse cx="${M}" cy="892" rx="690" ry="80" fill="none" stroke="${amber}" stroke-width="5"/><ellipse cx="${M}" cy="892" rx="600" ry="66" fill="none" stroke="#8fb4ff" stroke-width="2"${op(0.5)}/>`;
  const lights = [[330, 640], [M, M], [1110, 800]].map(([x, tx]) => beam(x, 0, tx, 800, 16, 130, "ray")).join("");
  const end = settle(0.42, 0.58);
  return svg(W, H,
    linear("wall", [[0, "#101b3a"], [0.7, "#1f3a72"], [1, "#0d1730"]]) + linear("deck", [[0, "#1c2c52"], [1, "#304a80"]]) + linear("block", [[0, "#40558a"], [1, "#0f1830"]]) + linear("gold", [[0, "#ffe9a8"], [0.4, "#f0b040"], [1, "#8a5312"]], [0, 0, 1, 0]) + radial("back", [[0, "#8fb8e8", 0.3], [0.8, "#8fb8e8", 0.16], [1, "#dff0ff", 0.42]]) + linear("shine", [[0, "#ffffff", 0.55], [0.3, "#ffffff", 0.06], [1, "#ffffff", 0.12]], [0, 0, 0.8, 1]) + linear("ray", [[0, "#fff4dc", 0.42], [0.12, "#fff4dc", 0.13], [0.6, "#fff4dc", 0.1], [1, "#fff4dc", 0]]) + glow("halo", "#ffd86b", 0.7) + one.defs + two.defs + `<g id="b1">${one.body}</g><g id="b2">${two.body}</g>` + prize.defs + end.defs,
    all(' fill="url(#wall)"') + stars + arches + lights + end.body + `<g${op(0.8)}>${confetti}</g>` + steps + ellipse(M, 700, 230, 210, "url(#halo)") + plinth(M, 800, 62, amber) + at(M, 800, 1.150, shadow(46, 9, 0, 0.5) + prize.body) + plinth(578, 846, 66, "#5cdfff") + plinth(862, 846, 66, "#5cdfff") + bowl(578, 846, 0.78, 1) + bowl(862, 846, 0.78, -1) + plinth(190, 812, 92, "#5cdfff") + plinth(1250, 812, 92, "#5cdfff") + bowl(190, 812, 1.250, 1) + bowl(1250, 812, 1.250, -1) + audience(12, "#8fb4ff", { y: 985 }),
  );
}

/* ---- Which game plays where --------------------------------------------------------------------------------- */

const each = (sports, name, make) => Object.fromEntries(sports.map((sport) => [`${name}-${sport}`, () => make(sport)]));
export const scenes = {
  ...each(["football", "cricket", "basketball", "tennis", "motorsport"], "daily-quiz", press),
  ...each(["football", "cricket", "basketball"], "guess-player", tunnel),
  ...each(["football", "cricket", "basketball", "tennis", "motorsport"], "higher-lower", lifts),
  "grid-football": tactics,
  "connections-football": evidence,
  "bingo-football": draw,
};
void [d, paint];
