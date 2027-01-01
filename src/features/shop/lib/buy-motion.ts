import type { Glow, Piece } from "@/features/onboarding/engine/coin-motion";
import type { GoldShow } from "@/features/onboarding/engine/coin-toss";

import { shards, whole } from "./buy-shell";

/*
 * What happens when coins are spent, or bought, `t` seconds after the press.
 * Nothing is remembered between frames: the same t is always the same picture,
 * so a slow phone drops frames and stays in step with the sound.
 *
 * Spent: the coins leave the purse, go round each other faster and faster and
 * melt into one piece of gold. It comes down on the plinth, cracks, and what
 * was bought is inside. Bought: they rain into a heap, and the heap goes to the
 * purse.
 *
 * One step here is a 250th of the player's width; 0, 0 is the middle of the
 * screen and up is up.
 */

export type Spot = { x: number; y: number };
/** Where things are on this screen, in those steps. */
export type Ground = { width: number; height: number; star: Spot; purse: Spot };
type Colour = readonly [number, number, number];
type Quat = Piece["q"];
type Vec = readonly [number, number, number];

const { PI, abs, cos, exp, hypot, max, min, sin } = Math;
const clamp = (v: number) => min(1, max(0, v));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const easeOut = (u: number) => 1 - (1 - u) ** 3;
const smooth = (u: number) => u * u * (3 - 2 * u);
/** 0 before its moment, 1 at it, and dying away after. */
const ring = (t: number, at: number, fast: number) => (t < at ? 0 : exp((at - t) * fast));

const turn = (x: number, y: number, z: number, a: number): Quat => {
  const l = hypot(x, y, z), s = sin(a / 2) / l;
  return [x * s, y * s, z * s, cos(a / 2)];
};
const mul = (a: Quat, b: Quat): Quat => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
/** A point, turned. */
export const rotate = (q: Quat, v: Vec): Vec => {
  const c: Vec = [q[1] * v[2] - q[2] * v[1] + q[3] * v[0], q[2] * v[0] - q[0] * v[2] + q[3] * v[1], q[0] * v[1] - q[1] * v[0] + q[3] * v[2]];
  return [v[0] + 2 * (q[1] * c[2] - q[2] * c[1]), v[1] + 2 * (q[2] * c[0] - q[0] * c[2]), v[2] + 2 * (q[0] * c[1] - q[1] * c[0])];
};
/** The same scatter every time. */
const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** `wave` has the outline of our octagon: it is what spreads from a blow. */
const shape = { soft: 0, star: 1, ring: 2, streak: 4, shade: 6, wave: 8 } as const;
/** How far the slashes of the StatOz mark lean. Light that gets out leans with them. */
const slash = -0.398;
const gold: Colour = [1, 0.68, 0.2], white: Colour = [1, 0.95, 0.82];
/** `#ff9426` as light. */
export const light = (hex: string): Colour => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as unknown as Colour;
function lamps() {
  const list: Glow[] = [];
  const add = (kind: keyof typeof shape, x: number, y: number, w: number, h: number, strength: number, colour: Colour, turned = 0, z = 0) => {
    if (strength > 0.004) list.push([x, y, z, shape[kind], w, h, turned, 0, ...colour, strength]);
  };
  return { list, add };
}

/** How far the gold's corners are from its middle: it covers a player in their frame. */
const size = 142;
/** The floor, below the middle of the player. */
const floor = -size * cos(PI / 8);

/* ---- Spending ---- */

export type Spend = {
  price: number;
  /** How many blows it takes to open, 1 to 4: the better the card, the longer they wait. */
  knocks: number;
  /** How many things come out, one after the other. */
  things: number;
  /** The next one in a row is over sooner. */
  quick: boolean;
  /** The light that is inside. */
  tone: string;
};
export type SpendTimes = { leave: number; flight: number; melt: number; land: number; knocks: number[]; open: number; things: number[]; rested: number };

/** When what happens, in seconds. The sounds, the buzz and the page all go by these. */
export function spendTimes({ knocks, things, quick }: Pick<Spend, "knocks" | "things" | "quick">): SpendTimes {
  const melt = quick ? 0.82 : 1.36, land = melt + (quick ? 0.36 : 0.62);
  // They come faster and faster.
  const waits = [0.25, 0.21, 0.17, 0.14].slice(0, quick ? 1 : knocks);
  const blows = waits.map((_, i) => land + (quick ? 0.16 : 0.24) + waits.slice(0, i).reduce((a, b) => a + b, 0));
  const open = blows.at(-1)! + (quick ? 0.2 : 0.3);
  return { leave: quick ? 0.28 : 0.52, flight: quick ? 0.44 : 0.62, melt, land, knocks: blows, open, things: Array.from({ length: things }, (_, i) => open + i * 0.36), rested: open + (things - 1) * 0.36 + 1.5 };
}

/** More coins for a higher price, and never so many that they are only a cloud. */
export const coinsFor = (price: number) => Math.round(min(54, 8 + 1.75 * Math.sqrt(price)));

export function spendShow(order: Spend, { height, star, purse }: Ground): GoldShow {
  const times = spendTimes(order), { leave, flight, melt, land, knocks, open, things } = times;
  const tone = light(order.tone), roll = dice(41), span = (a: number, b: number) => a + (b - a) * roll();
  const count = coinsFor(order.price);
  /** Two rings of coins, leaning against each other. */
  const coins = Array.from({ length: count }, (_, i) => ({ from: (leave * i) / count, angle: (i * 2 * PI) / count + (i % 2 ? PI : 0) + span(-0.05, 0.05), lean: i % 2 ? 0.56 : -0.56, out: span(0.95, 1.05), r: span(15, 18), high: i % 6 === 3 ? 980 : span(260, 520), side: span(-60, 60), ax: [span(-1, 1), span(-1, 1), span(-0.4, 0.4)] as const, w: span(6, 13) * (roll() < 0.5 ? -1 : 1) }));
  const gathered = leave + flight * 0.75;
  const around = (t: number) => 2.6 * t + 13 * max(0, t - gathered) ** 2;
  /** How wide they go round: out a little, as one does before a jump, and then in. */
  const wide = (t: number) => { const u = seg(t, melt - 0.34, melt); return 186 * (1 + 0.16 * sin(min(1, u * 2.2) * PI)) * (1 - u ** 2.6); };
  const placed = (coin: (typeof coins)[number], t: number): Vec => {
    const a = coin.angle + around(t), r = wide(t) * coin.out, x = r * cos(a), z = r * sin(a), y = z * 0.26;
    return [star.x + x * cos(coin.lean) - y * sin(coin.lean), star.y + x * sin(coin.lean) + y * cos(coin.lean), z];
  };

  const hang = mix(melt, land, 0.5);
  /** The piece of gold: it jumps up out of the light, turning, and comes down facing them. */
  const block = (t: number) => {
    const up = 64 * easeOut(seg(t, melt, hang)) * (1 - seg(t, hang, land) ** 2.6), since = t - land;
    const blows = knocks.reduce((sum, at, i) => sum + ring(t, at, 13) * sin((t - at) * 46) * (i % 2 ? -1 : 1) * (0.05 + 0.02 * i), 0);
    // It can hardly hold it in.
    const strain = t > knocks.at(-1)! ? seg(t, knocks.at(-1)!, open) ** 2 : 0;
    const born = t < melt + 0.16 ? mix(0.3, 1.16, easeOut(seg(t, melt - 0.03, melt + 0.1))) : mix(1.16, 1, smooth(seg(t, melt + 0.16, melt + 0.34)));
    const flat = since > 0 ? 0.07 * exp(-since * 12) * cos(since * 34) : 0;
    const q = mul(turn(0, 0, 1, blows + strain * 0.022 * sin(t * 118)), mul(turn(1, 0, 0, 0.3 * sin(seg(t, melt, land) * PI)), turn(0, 1, 0, -2 * PI * 2 * (1 - seg(t, melt, land - 0.04)) ** 1.5 + (since > 0 ? 0.09 * exp(-since * 5) * sin(since * 21) + 0.2 * sin(since * 3.4) * smooth(min(1, since * 2)) : 0))));
    return { x: star.x, y: star.y + up - size * flat * 0.9, r: size * born * (1 - flat) * (1 - 0.035 * strain), q, glow: 1.5 * ring(t, melt - 0.03, 6) + knocks.reduce((sum, at) => sum + 0.3 * ring(t, at, 14), 0) + 0.35 * strain };
  };
  /** How far the cracks stand open. */
  const gap = (t: number) => knocks.reduce((sum, at, i) => sum + 0.026 * (1 + 0.5 * i) * easeOut(seg(t, at, at + 0.05)), 0) + 0.05 * seg(t, knocks.at(-1)!, open) ** 3;

  const flights = shards.map(({ middle, area }) => {
    const far = hypot(...middle) || 1, push = span(520, 1050) / (0.7 + 2.2 * area);
    return { vx: (middle[0] / far) * push + span(-90, 90), vy: (middle[1] / far) * push * 0.8 + span(120, 420), vz: span(120, 1500), ax: [span(-1, 1), span(-1, 1), span(-0.6, 0.6)] as const, w: span(5, 13) * (roll() < 0.5 ? -1 : 1) };
  });
  const chips = Array.from({ length: 26 }, (_, i) => ({ shape: whole + 1 + (i % shards.length), a: span(0, 2 * PI), v: span(350, 1250), up: span(60, 420), vz: span(-200, 1100), r: span(15, 34), ax: [span(-1, 1), span(-1, 1), span(-1, 1)] as const, w: span(-16, 16) }));
  const sparks = Array.from({ length: 84 }, (_, i) => ({ a: span(0, 2 * PI), v: span(320, 1150), l: span(0.3, 0.85), own: i % 3 > 0, k: i % max(1, things.length) }));
  const gravity = 1650;

  const pieces = (t: number): Piece[] => {
    if (t < melt) return coins.flatMap((coin): Piece[] => {
      const u = seg(t, coin.from, coin.from + flight), e = smooth(u), arc = sin(u * PI), to = placed(coin, t);
      if (t < coin.from) return [];
      const shrink = 1 - 0.5 * seg(t, melt - 0.16, melt);
      return [{ shape: 3, x: mix(purse.x, to[0], e) + coin.side * arc, y: mix(purse.y, to[1], e) - 60 * arc, z: mix(0, to[2], e) + coin.high * arc ** 1.5, r: mix(7, coin.r, seg(u, 0, 0.3)) * shrink, q: turn(...coin.ax, coin.w * (t - coin.from)), glow: 0.5 * exp(-(t - coin.from) * 8) + 1.1 * seg(t, melt - 0.3, melt) ** 2 }];
    });
    if (t < open) {
      const { x, y, r, q, glow } = block(t);
      if (t < knocks[0]) return [{ shape: whole, x, y, z: 0, r, q, glow }];
      const apart = gap(t);
      return shards.map(({ middle }, i) => {
        const out = rotate(q, [middle[0] * apart, middle[1] * apart, 0.05 * apart * sin(i * 2.4) * 8]);
        return { shape: whole + 1 + i, x: x + out[0] * r, y: y + out[1] * r, z: out[2] * r, r, q, glow };
      });
    }
    const s = t - open, apart = 1 + gap(open), slow = (1 - exp(-s * 1.5)) / 1.5, below = -height / 2 - 160, hot = 0.3 * exp(-s * 6);
    return [
      ...shards.map(({ middle }, i): Piece => {
        const way = flights[i], q = turn(...way.ax, way.w * slow), back = rotate(q, [middle[0], middle[1], 0]);
        return { shape: whole + 1 + i, x: star.x + middle[0] * apart * size + way.vx * slow - back[0] * size, y: star.y + middle[1] * apart * size + way.vy * slow - (gravity * s * s) / 2 - back[1] * size, z: way.vz * slow - back[2] * size, r: size, q, glow: hot };
      }),
      ...chips.map((chip): Piece => ({ shape: chip.shape, x: star.x + cos(chip.a) * (60 + chip.v * slow), y: star.y + sin(chip.a) * (60 + chip.v * slow) + chip.up * slow - (gravity * s * s) / 2, z: chip.vz * slow, r: chip.r, q: turn(...chip.ax, chip.w * s), glow: hot })),
    ].filter((piece) => piece.y > below && piece.z < 1240);
  };

  const lights = (t: number): Glow[] => {
    const { list, add } = lamps(), { x, y } = star, base = y + floor;
    // The coins bring their own light with them.
    const full = coins.reduce((sum, coin) => sum + seg(t, coin.from, coin.from + flight), 0) / count;
    if (t < melt) {
      const close = seg(t, melt - 0.34, melt) ** 2;
      add("soft", x, y, 300, 300, 0.34 * full + 0.5 * close, gold);
      add("star", x, y, 90 + 420 * close, 70 + 300 * close, 0.5 * full + 2.2 * close, white, t * 0.9);
      add("soft", x, base, 330, 60, 0.3 * full, gold);
      add("ring", purse.x, purse.y, 16 + 60 * seg(t, 0, 0.34), 16 + 60 * seg(t, 0, 0.34), 1.4 * (1 - seg(t, 0, 0.34)), gold);
      return list;
    }
    add("soft", x, y, 760, 620, 1.5 * ring(t, melt, 9), [1, 0.8, 0.42]);
    add("star", x, y, 760, 420, 2.4 * ring(t, melt, 7), white);
    const wave = 190 + 420 * easeOut(seg(t, melt, melt + 0.36));
    add("wave", x, y, wave, wave, 1.5 * (1 - seg(t, melt, melt + 0.36)) ** 1.4, gold);
    if (t < open) {
      add("shade", x, base - 4, 190, 26, 0.6 * seg(t, hang, land), gold);
      add("soft", x, base, 300, 54, 0.4, gold);
      // What is in there wants out.
      const opened = knocks.filter((at) => t >= at).length / knocks.length, strain = seg(t, knocks.at(-1)!, open) ** 2, out = opened * (0.9 + 0.35 * sin(t * 31)) + 1.6 * strain;
      add("soft", x, y, 210 + 120 * strain, 210 + 120 * strain, 2.6 * out, tone);
      add("star", x, y, 190 + 180 * opened + 160 * strain, 260 + 480 * opened + 460 * strain, 2.1 * out, tone, slash);
      add("star", x, y, 150 * opened + 160 * strain, 320 * opened + 320 * strain, 1.2 * out, white, slash);
    }
    if (t >= land) {
      const k = easeOut(seg(t, land, land + 0.45)), w = 130 + 300 * k;
      add("ring", x, base, w, w * 0.18, 2 * (1 - k), gold);
      add("soft", x, base, 620, 190, 1.2 * ring(t, land, 11), gold);
    }
    things.forEach((at, i) => {
      const k = easeOut(seg(t, at, at + (i ? 0.42 : 0.6))), w = 190 + (i ? 360 : 820) * k, big = i ? 0.5 : 1;
      if (t < at) return;
      add("wave", x, y, w, w, 2.2 * big * (1 - k) ** 1.2, tone);
      add("ring", x, base, 150 + 260 * k, 26 + 46 * k, 1.1 * big * (1 - k), tone);
      add("soft", x, y, 760 * big, 700 * big, 1.35 * big * ring(t, at, 8), mixed(tone, 0.4));
      add("star", x, y, 420 * big, 1150 * big, 2.1 * big * ring(t, at, 9), white, slash);
    });
    for (const spark of sparks) {
      const at = things[spark.k], s = t - at;
      if (s < 0 || s > spark.l) continue;
      const fade = 1 - s / spark.l, v = spark.v * (spark.k ? 0.6 : 1), d = 90 + (v * (1 - exp(-s * 3.4))) / 3.4;
      add("streak", x + cos(spark.a) * d, y + sin(spark.a) * d - 420 * s * s, 2, 30 * fade + 3, 3 * fade, spark.own ? tone : gold, spark.a - PI / 2);
    }
    return list;
  };

  return {
    pieces, lights, fullest: open + 0.05,
    fast: (t) => (t > melt - 0.2 && t < melt + 0.12) || (t > land - 0.14 && t < land + 0.02) || (t >= open && t < open + 0.14),
    shake: (t) => {
      const jolt = (at: number, a: number, fast: number): [number, number] => { const s = t - at; return s <= 0 ? [0, 0] : [sin(s * 71) * a * 0.6 * exp(-s * fast), cos(s * 83) * a * exp(-s * fast)]; };
      return [jolt(melt, 6, 10), jolt(land, 18, 9), ...knocks.map((at, i) => jolt(at, 4 + 2 * i, 13)), ...things.map((at, i) => jolt(at, i ? 9 : 20, 8))].reduce<[number, number]>(([x, y], [dx, dy]) => [x + dx, y + dy], [0, 0]);
    },
    shine: (t) => [(t < melt ? 0.3 : -0.34) + 0.5 * ring(t, land, 8) + knocks.reduce((sum, at) => sum + 0.5 * ring(t, at, 10), 0), 0.2 + 0.9 * ring(t, melt, 4)],
  };
}
/** A colour, some of the way to white. */
const mixed = ([r, g, b]: Colour, k: number): Colour => [mix(r, 1, k), mix(g, 1, k), mix(b, 1, k)];

/* ---- Coins for the purse ---- */

/** `pour` is when the first coin lands, `boom` when the big one does, `go` when they leave, `gone` when the last is in. */
export const packTimes = { pour: 0.3, full: 1.2, boom: 1.52, go: 2.5, gone: 3.4 } as const;
/** A bigger pack is a bigger heap. */
export const heapOf = (pack: number) => [16, 28, 44, 66, 94, 128][min(5, max(0, pack))];

/** The places in a heap, the lowest first: stacks that stand closer and higher in the middle. */
function heap(count: number) {
  const r = 25, stacks = [[0, 0], ...[6, 12].flatMap((n, k) => Array.from({ length: n }, (_, i) => [cos((i * 2 * PI) / n + k * 0.26) * (k + 1) * 2.06 * r, sin((i * 2 * PI) / n + k * 0.26) * (k + 1) * 2.06 * r]))];
  const high = (k: number) => (k ? (k < 7 ? 0.72 : 0.4) : 1);
  const spots = stacks.flatMap(([x, z], k) => Array.from({ length: 24 }, (_, n) => ({ x, z, n, order: n / high(k) + hypot(x, z) * 0.012 })));
  return spots.sort((a, b) => a.order - b.order).slice(0, count).map((spot) => ({ ...spot, r }));
}

export function packShow(pack: number, tint: string, { star, purse, height }: Ground): GoldShow {
  const { pour, full, boom, go, gone } = packTimes, count = heapOf(pack), roll = dice(9 + pack), span = (a: number, b: number) => a + (b - a) * roll();
  const tone = light(tint), flat = turn(1, 0, 0, -1.3), base = star.y + floor + 8, step = 7;
  const coins = heap(count).map((spot, i) => ({ ...spot, at: pour + (full - pour) * (i / count) ** 0.8, x: spot.x + span(-2, 2), fromX: span(-260, 260), fromZ: span(-60, 520), ax: [span(-1, 1), 1, span(-1, 1)] as const, w: span(9, 17), q: mul(flat, turn(0, 0, 1, span(-3, 3))) }));
  const top = max(...coins.map((coin) => coin.n)) * step + 12, big = 84, fall = 0.5;
  const sparks = Array.from({ length: 70 }, () => ({ a: span(0.1, PI - 0.1), v: span(260, 980), l: span(0.3, 0.8), own: roll() < 0.5 }));
  /** Off to the purse, the top of the heap first. */
  const off = (piece: Piece, i: number, t: number): Piece[] => {
    const from = go + ((gone - go - 0.5) * i) / (count + 1), u = seg(t, from, from + 0.5), k = smooth(u), arc = sin(u * PI);
    return u >= 1 ? [] : [{ ...piece, x: mix(piece.x, purse.x, k) + 50 * arc, y: mix(piece.y, purse.y, k ** 0.85) + 40 * arc, z: piece.z * (1 - k) + 420 * arc, r: mix(piece.r, 6, k ** 1.5), q: mul(turn(0.4, 1, 0, u * 9), piece.q) }];
  };
  return {
    fullest: boom + 0.05,
    fast: (t) => t > boom - 0.16 && t < boom + 0.02,
    pieces: (t) => {
      const jump = t > boom ? exp(-(t - boom) * 7) * abs(sin((t - boom) * 11)) : 0;
      const list = coins.flatMap((coin, i): Piece[] => {
        const s = t - (coin.at - fall), u = s / fall;
        if (s < 0) return [];
        const k = min(1, u), rest = base + coin.n * step - coin.z * 0.24 + 16 * jump * (0.4 + coin.n * 0.12);
        const piece: Piece = { shape: 3, x: star.x + mix(coin.fromX, coin.x, k), y: rest + (height / 2 - base + 60) * (1 - k * k), z: mix(coin.fromZ, coin.z, k), r: coin.r, q: k < 1 ? mul(turn(...coin.ax, coin.w * (1 - k) * fall), coin.q) : coin.q, glow: 0.35 * ring(t, coin.at, 9) };
        return t > go ? off(piece, count - i, t) : [piece];
      });
      if (t > boom - 0.34) {
        const u = seg(t, boom - 0.34, boom), s = max(0, t - boom), hop = 1 + 0.14 * exp(-s * 8) * cos(s * 24) * Number(t > boom);
        const coin: Piece = { shape: 0, x: star.x, y: base + top + big * 0.94 * hop + (height / 2 + 120) * (1 - u ** 2), z: 20, r: big * hop, q: mul(turn(0, 1, 0, 9 * (1 - u) + 0.34 * exp(-s * 4) * sin(s * 15)), turn(1, 0, 0, 0)), glow: 0.5 * ring(t, boom, 9) };
        list.push(...(t > go ? off(coin, 0, t) : [coin]));
      }
      return list;
    },
    lights: (t) => {
      const { list, add } = lamps(), on = seg(t, 0, pour) * (1 - seg(t, go, gone)), { x } = star;
      add("soft", x, base, 360, 74, 0.5 * on, gold);
      add("soft", x, base + 90, 380, 300, 0.22 * seg(t, pour, full) * on, gold);
      add("shade", x, base - 4, 150, 30, 0.6 * seg(t, pour, full) * on, gold);
      if (t > boom) {
        const k = easeOut(seg(t, boom, boom + 0.75)), y = base + top + big * 0.9;
        add("wave", x, y, 170 + 700 * k, 170 + 700 * k, 2 * (1 - k) ** 1.3, tone);
        add("ring", x, base, 150 + 280 * k, 26 + 50 * k, 1.3 * (1 - k), gold);
        add("soft", x, y, 820, 700, 1.9 * ring(t, boom, 8), [1, 0.8, 0.42]);
        add("star", x, y, 360, 980, 2.1 * ring(t, boom, 6), white, slash);
        for (const spark of sparks) {
          const s = t - boom, fade = 1 - s / spark.l, d = 70 + (spark.v * (1 - exp(-s * 3.4))) / 3.4;
          if (fade > 0) add("streak", x + cos(spark.a) * d, y + sin(spark.a) * d * 0.9 - 420 * s * s, 2, 28 * fade + 3, 3 * fade, spark.own ? tone : gold, spark.a - PI / 2);
        }
      }
      add("star", purse.x, purse.y, 130, 90, 1.5 * seg(t, go + 0.45, go + 0.6) * (1 - seg(t, gone - 0.1, gone + 0.16)), white, t * 2);
      return list;
    },
    shake: (t) => { const s = t - boom; return s <= 0 ? [0, 0] : [sin(s * 71) * 10 * exp(-s * 8), cos(s * 83) * 18 * exp(-s * 8)]; },
    shine: (t) => [0.4 + 0.8 * ring(t, boom, 7), 0.4 + 0.6 * ring(t, boom, 3)],
  };
}
