/*
 * Where everything in the coin show is, `t` seconds after it starts. Nothing is
 * remembered between frames: the same t is always the same picture, so a slow
 * phone drops frames and never falls out of step with the sound.
 *
 * It is laid out on a board 390 wide and 844 high. The screen shows that board
 * whole, and whatever room is left on either side of it, or above and below.
 */

/** A light gathers over the podium, and the coins burst out of it. */
export const burst = 0.34;
/** The moments a coin lands: 1, 10, 100, and the one that makes 1,000. */
export const hits = [0.94, 1.21, 1.46, 1.9] as const;
export const boom = hits[3];
const shift = boom + 1.25;
/** The player and the button are on the screen from here. */
export const shown = shift + 0.45;
/** Everything has come to rest. */
export const rested = boom + 3.1;
/** How long the coins take to fly off to the wallet. */
export const leaving = 0.78;

export const board = { width: 390, height: 844 } as const;

type Quat = [number, number, number, number];
/** A thing of gold: which shape, where, how big, how it is turned, how much it glows. */
export type Piece = { shape: 0 | 1 | 2 | 3; x: number; y: number; z: number; r: number; q: Quat; glow: number };
/** The part of the board that is on the screen, and where the wallet is on it. */
export type View = { width: number; height: number; wallet: { x: number; y: number } };

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const easeOut = (u: number) => 1 - (1 - u) ** 3;
const easeInOut = (u: number) => (u < 0.5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2);
const overshoot = (u: number) => 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2;
const { PI, abs, cos, exp, sin } = Math;
const around = PI * 2;

const turn = (x: number, y: number, z: number, a: number): Quat => {
  const l = Math.hypot(x, y, z), s = sin(a / 2) / l;
  return [x * s, y * s, z * s, cos(a / 2)];
};
const mul = (a: Quat, b: Quat): Quat => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const between = (a: Quat, b: Quat, k: number): Quat => {
  const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1;
  const q = a.map((v, i) => mix(v, b[i] * d, k)), l = Math.hypot(...q);
  return q.map((v) => v / l) as Quat;
};
/** The same scatter every time. */
const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/* ---- The number grows from the middle: 1, 10, 100, 1,000 ---- */
const R = 41;
const slots = (count: number) => {
  const widths = [1.12 * R, 2 * R, 2 * R, 2 * R], gap = 0.11 * R, comma = count > 3 ? 0.5 * R : 0;
  let x = -(widths.slice(0, count).reduce((a, b) => a + b, 0) + gap * (count - 1) + comma) / 2;
  return widths.slice(0, count).map((width, i) => {
    const at = x + width / 2;
    x += width + gap + (i ? 0 : comma);
    return at;
  });
};
const places = [0, 1, 2, 3, 4].map(slots);
const placeAt = (k: number, t: number) => {
  let x = places[k + 1][k];
  for (let j = k + 1; j < 4; j++) x += (places[j + 1][k] - places[j][k]) * overshoot(seg(t, hits[j] - 0.07, hits[j] + 0.2));
  return x;
};

const roll = dice(77), span = (a: number, b: number) => a + (b - a) * roll();
const flat = turn(1, 0, 0, -1.33);
/** The coins that pour out and fall away. Every seventh comes past the camera. */
const fountain = Array.from({ length: 130 }, (_, i) => ({ t: boom + (i < 60 ? span(0, 0.09) : span(0.05, 0.62)), x: span(-130, 130), y: span(0, 60), z: span(-10, 50), vx: span(-1, 1) * span(60, 430), vy: span(820, 1720), vz: span(-10, 1) ** 2 * 4.6, r: span(11, 19), ax: [span(-1, 1), span(-1, 1), span(-0.4, 0.4)] as const, w: span(5, 15) * (roll() < 0.5 ? -1 : 1), a: span(0, 6) }));
for (let i = 0; i < 12; i++) Object.assign(fountain[i * 7], { r: span(20, 25), vz: span(520, 900), vx: span(-1, 1) * 330, vy: span(900, 1350), w: span(4, 8) });
/** The coins that stay: small stacks at the foot of the number. */
const stacks = [[-157, 96, 0], [-157, 96, 1], [-157, 96, 2], [-156, 96, 3], [-122, 150, 0], [-121, 150, 1], [-84, 174, 0], [157, 92, 0], [158, 92, 1], [157, 92, 2], [122, 148, 0], [123, 148, 1], [122, 148, 2], [122, 148, 3], [84, 176, 0], [85, 175, 1], [-40, 186, 0], [44, 188, 0]]
  .map(([x, z, n]) => ({ x, z, h: n * 4.1, r: 18, t: boom + 0.1 + n * 0.13 + span(0, 0.2), d: span(0.75, 1.05), ax: [span(-1, 1), 1, span(-1, 1)] as const, w: span(8, 14), q: mul(flat, turn(0, 0, 1, span(-0.6, 0.6))) }));
const sparks = Array.from({ length: 64 }, (_, i) => ({ k: i % 4, a: span(0.15, PI - 0.15), v: span(160, 620), l: span(0.25, 0.6) }));

/** Where the podium stands on the board: low at first, and the camera goes down to it with the coins. */
export const floorAt = (t: number) => 560 + 120 * (1 - easeInOut(seg(t, burst, hits[0]))) - 172 * easeInOut(seg(t, shift, shift + 0.8));
export function shakeAt(t: number): [number, number] {
  let x = 0, y = 0;
  hits.forEach((hit, i) => {
    const s = t - hit;
    if (s <= 0 || s >= 0.6) return;
    const a = [5, 6, 8, 17][i] * exp(-s * 8);
    x += sin(s * 71 + i) * a * 0.6;
    y += cos(s * 83) * a;
  });
  return [x, y];
}
/** When the gold moves too fast for one picture a frame. */
export const isFast = (t: number) => t > hits[0] - 0.25 && t < boom;

/** The four coins, and the number they become. */
export function numberAt(t: number): Piece[] {
  if (t < burst) return [];
  const list: Piece[] = [], floor = floorAt(t);
  const size = 1 + (t > boom ? 0.11 * exp(-(t - boom) * 5.5) * cos((t - boom) * 15) : 0);
  for (let i = 0; i < 4; i++) {
    const from = hits[i] - 0.25, u = seg(t, from, hits[i]), out = seg(t, burst, burst + 0.3), open = overshoot(out), side = i - 1.5;
    if (t < hits[i]) {
      // Out of the light, fanned out, then thrown down one at a time. The first lands as the 1.
      const fanX = side * 92 * open, fanY = 360 - 92 * seg(t, burst, burst + 0.48) + abs(side) * 10 * open - 16 * sin(seg(t, from - 0.12, from + 0.06) * PI), k = u ** 2.4;
      const held = mul(turn(0, 1, 0, around * easeOut(seg(t, burst + i * 0.03, burst + 0.44 + i * 0.03)) * (i < 2 ? -1 : 1) - side * 0.2 * open), turn(1, 0, 0, 0));
      const spin = mul(turn(0, 1, 0, i ? 0 : (PI / 2) * u), turn(1, 0, 0, -2 * around * u));
      list.push({ shape: 0, x: mix(fanX, places[i + 1][i], k), y: 422 - mix(fanY, 560 - R, k), z: -i * 34 * (1 - open) + 60 * sin(u * PI), r: mix(43 * easeOut(out) + 24 * sin(out * PI), R, k), q: u > 0 ? mul(spin, between(held, [0, 0, 0, 1], seg(u, 0, 0.5))) : held, glow: 0 });
      continue;
    }
    const s = t - hits[i], pop = 1 + (i > 2 ? 0.16 : 0.3) * exp(-s * 9) * cos(s * 20);
    let hop = 0;
    for (let j = i + 1; j < 4; j++) {
      const d = t - hits[j];
      if (d > 0) hop += [0, 9, 11, 30][j] * exp(-d * 5) * abs(sin(d * 9));
    }
    const wobble = exp(-s * 4.2) * sin(s * 19) * 0.6 + (t > boom ? exp(-(t - boom) * 3) * sin((t - boom) * 13 + i) * 0.3 : 0);
    list.push({ shape: i ? 0 : 1, x: placeAt(i, t) * size, y: 422 - floor + R * size + hop + R * (pop - 1), z: 0, r: R * size * pop, q: turn(0, 1, 0, wobble + side * 0.07), glow: 0.5 * exp(-s * 13) + (t > boom ? 0.35 * exp(-(t - boom) * 9) : 0) });
  }
  if (t >= boom - 0.06) {
    const s = seg(t, boom - 0.06, boom + 0.1);
    list.push({ shape: 2, x: (placeAt(0, t) + 0.9 * R) * size, y: 422 - floor + R * size + 90 * (1 - s), z: 6, r: R * size * mix(1.8, 1, s), q: turn(0, 1, 0, -0.1), glow: 0.6 * exp(-Math.max(0, t - boom) * 9) });
  }
  return list;
}

/** The coins that pour out once it says 1,000. */
export function looseAt(t: number, view: View): Piece[] {
  if (t <= boom) return [];
  const list: Piece[] = [], floor = floorAt(t), gravity = 2150, below = -view.height / 2 - 40;
  for (const coin of fountain) {
    const s = t - coin.t, y = 422 - floor + coin.y + coin.vy * s - (gravity * s * s) / 2;
    if (s < 0 || (y < below && coin.vy < gravity * s)) continue;
    list.push({ shape: 3, x: coin.x + coin.vx * s, y, z: Math.min(620, coin.z + coin.vz * s), r: coin.r * seg(s, 0, 0.08), q: turn(...coin.ax, coin.a + coin.w * s), glow: 0.4 * exp(-s * 9) });
  }
  for (const coin of stacks) {
    const s = t - coin.t, u = s / coin.d, after = s - coin.d, k = Math.min(1, u);
    if (s < 0) continue;
    let y = 0, q = coin.q;
    if (u < 1) {
      y = gravity * 0.5 * s * (coin.d - s);
      q = between(turn(...coin.ax, coin.w * (coin.d - s)), coin.q, seg(u, 0.9, 1));
    } else if (after < 0.2) {
      y = gravity * 0.5 * after * (0.2 - after);
      q = mul(turn(1, 0, 1, 0.3 * sin((after / 0.2) * PI)), coin.q);
    } else if (after < 0.29) y = gravity * 0.4 * (after - 0.2) * (0.29 - after);
    list.push({ shape: 3, x: coin.x * k, y: 422 - floor - coin.z * 0.15 + coin.h + 3 + y + (1 - k) * 40, z: coin.z * k, r: coin.r, q, glow: 0.3 * exp(-s * 6) });
  }
  return list;
}

/** What is left flies up to the wallet in the corner of the next page, one coin after the other. */
export function flyAway(list: readonly Piece[], s: number, { wallet }: View): Piece[] {
  return list.flatMap((piece, i) => {
    const u = seg(s, i * 0.012, i * 0.012 + 0.5), k = u * u * (3 - 2 * u), arc = sin(u * PI);
    if (u >= 1) return [];
    return { ...piece, x: mix(piece.x, wallet.x - 195, k), y: mix(piece.y, 422 - wallet.y, k ** 0.8) + 60 * arc, z: piece.z + 90 * arc, r: mix(piece.r, 5, k ** 1.4), q: mul(turn(0.4, 1, 0, u * 9), piece.q) };
  });
}

/* ---- Light ---- */
/** x, y, z, shape | width, height, turned, - | red, green, blue, strength: as the shader wants them. */
export type Glow = [number, number, number, number, number, number, number, number, number, number, number, number];
type Colour = readonly [number, number, number];
const gold: Colour = [1, 0.68, 0.2], white: Colour = [1, 0.95, 0.82];
const shape = { soft: 0, star: 1, ring: 2, rays: 3, streak: 4, shade: 6, halo: 7 } as const;

/** The light the coins come out of, rings and sparks on each landing, rays behind the finished number. */
export function lightsAt(t: number): Glow[] {
  const list: Glow[] = [], floor = floorAt(t);
  const add = (kind: keyof typeof shape, x: number, y: number, w: number, h: number, strength: number, colour: Colour, turned = 0, z = 0) => {
    if (strength > 0.004) list.push([x - 195, 422 - y, z, shape[kind], w, h, turned, 0, ...colour, strength]);
  };

  // It gathers, and goes off.
  const flare = t < burst ? seg(t, 0, burst) ** 2.2 : 1 - easeOut(seg(t, burst, burst + 0.34));
  add("soft", 195, 362, 60 + 200 * flare, 60 + 150 * flare, 0.9 * flare, gold);
  add("star", 195, 362, 40 + 400 * flare, 30 + 260 * flare, 2.6 * flare, white, 0.5 * (t - burst));
  hits.forEach((hit, i) => {
    const s = t - hit, big = i === 3;
    if (s < 0 || s > 1.2) return;
    const x = big ? 195 : 195 + places[i + 1][i], k = easeOut(seg(s, 0, big ? 0.75 : 0.42)), w = 30 + k * (big ? 430 : 170);
    add("soft", x, floor - R, big ? 560 : 120, big ? 560 : 120, (big ? 1.5 : 0.8) * exp(-s * (big ? 11 : 15)), big ? [1, 0.8, 0.42] : gold);
    add("ring", x, floor + 2, w, w * 0.17, (big ? 2 : 1.3) * (1 - k), gold);
    if (big) add("halo", 195, floor - R, w * 1.1, w * 1.1, 1.2 * (1 - k) ** 1.4, [1, 0.78, 0.36]);
    add("star", x, floor - R, big ? 420 : 170, big ? 300 : 170, 1.5 * exp(-s * (big ? 7 : 12)), white, big ? 0 : 0.3);
  });
  for (const spark of sparks) {
    const s = t - hits[spark.k];
    if (s < 0 || s > spark.l) continue;
    const big = spark.k === 3 ? 1.9 : 1, d = (spark.v * big * (1 - exp(-s * 4))) / 4, fade = 1 - s / spark.l;
    add("streak", 195 + (spark.k === 3 ? 0 : places[spark.k + 1][spark.k]) + cos(spark.a) * d, floor - 8 - sin(spark.a) * d + 500 * s * s, 1.7, 15 * big * fade + 2, 3.2 * fade, gold, spark.a - PI / 2);
  }
  if (t > burst) {
    const landed = hits.filter((hit) => t >= hit).length, grow = [0, 0.16, 0.3, 0.45, 1][landed], on = t > boom ? 1 : grow * 0.7;
    add("shade", 195, floor + 6, 205, 30, 0.6 * grow, gold);
    add("soft", 195, floor + 2, 250, 52, 0.42 * on, gold);
    add("soft", 195, floor - R, 290, 190, 0.2 * on, gold);
    if (t > boom) {
      const s = t - boom;
      add("rays", 195, floor - R, 470, 470, mix(1.5, 0.5, seg(s, 0, 1.4)) * seg(s, 0, 0.06), gold, 0.12 * easeOut(seg(s, 0, 3)));
    }
  }
  for (const coin of stacks) {
    const s = t - coin.t - coin.d;
    if (s > 0) add("shade", 195 + coin.x, floor + coin.z * 0.15 + 2, 22, 7, 0.5 * seg(s, 0, 0.1), gold);
  }
  return list;
}

/** How bright the room is on the gold: brighter with every landing. */
export function shineAt(t: number): [number, number] {
  const base = t > boom ? 0.5 : 0.25;
  return [base + hits.reduce((sum, hit) => sum + (t > hit ? exp(-(t - hit) * 9) : 0), 0), Math.max(0.4 * (1 - easeOut(seg(t, burst, hits[0]))), t > boom ? 0.6 * exp(-(t - boom) * 2) : 0)];
}
