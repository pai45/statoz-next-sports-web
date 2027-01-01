/**
 * The streak's fire. Not a drawing that is moved but hot gas on a small grid:
 * coals heat it, it rises, drags the air along, curls, breaks off and cools.
 * Gusts, crackles and the coals' own moods come at random moments, so it never
 * plays the same second twice. The painter (fire-painter.ts) only colours it.
 */

/** `lit` once today is played, `low` while it still has to be, `out` when there is no streak. */
export type Fire = "lit" | "low" | "out";

/** The air the fire has, in cells. A full fire stands about `tall` of them high, from the first row up. */
export const air = { width: 64, height: 72, tall: 44 } as const;

export type Spark = { x: number; y: number; u: number; v: number; age: number; life: number; size: number };

const { width, height } = air;
const row = width + 2;
const cells = row * (height + 2);
const middle = (width + 1) / 2;

/** How wide the coals burn, how hot, how fast the gas cools, how hard it climbs, the draught through the bowl, and how often it spits. */
const beds: Record<Fire, { reach: number; heat: number; cooling: number; lift: number; draught: number; spit: number }> = {
  lit: { reach: 14.5, heat: 1.2, cooling: 1.85, lift: 180, draught: 70, spit: 3.2 },
  low: { reach: 11.5, heat: 0.8, cooling: 2, lift: 150, draught: 46, spit: 1.1 },
  out: { reach: 2.2, heat: 0.5, cooling: 0.3, lift: 40, draught: 16, spit: 0 },
};

/** Small, quick and repeatable from a seed, so a test can watch the same fire twice. */
function dice(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

export function kindle(seed: number, first: Fire) {
  const random = dice(seed);
  const nudge = () => random() + random() + random() - 1.5;
  let u = new Float32Array(cells);
  let v = new Float32Array(cells);
  let heat = new Float32Array(cells);
  let spareU = new Float32Array(cells);
  let spareV = new Float32Array(cells);
  let spareHeat = new Float32Array(cells);
  const pressure = new Float32Array(cells);
  const spread = new Float32Array(cells);
  const curl = new Float32Array(cells);
  const sparks: Spark[] = [];

  let state = first;
  const bed = { ...beds[first] };
  let surge = 0;
  let wind = 0;
  /** Three hot places among the coals. Each wanders, swells and sinks on its own. */
  const spots = [-0.5, 0.05, 0.55].map((home) => ({ home, place: home, power: random() }));
  let lick = { place: 0, power: 0, left: 0, wait: 0.2 };
  let crackle = 1 + random() * 2;

  const spit = (count: number, force: number) => {
    for (let index = 0; index < count && sparks.length < 70; index += 1) {
      sparks.push({
        x: middle + nudge() * bed.reach * 0.9,
        y: 3 + random() * 8,
        u: nudge() * 26 * force,
        v: (22 + random() * 46) * force,
        age: 0,
        life: 0.5 + random() * random() * 1.9,
        size: 0.45 + random() * 0.75,
      });
    }
  };

  const feed = (dt: number) => {
    for (const spot of spots) {
      spot.place += (spot.home - spot.place) * 1.4 * dt + nudge() * 1.5 * Math.sqrt(dt);
      spot.power = Math.max(0, Math.min(1.3, spot.power + (0.55 - spot.power) * 2.2 * dt + nudge() * 2.6 * Math.sqrt(dt)));
    }
    lick.wait -= dt;
    lick.left -= dt;
    if (lick.wait <= 0) lick = { place: nudge() * 0.75, power: 0.5 + random() * 0.9, left: 0.08 + random() * 0.2, wait: 0.18 + random() * random() * 1.7 };

    const reach = bed.reach * (1 + surge * 0.35);
    for (let x = 1; x <= width; x += 1) {
      const from = (x - middle) / reach;
      const under = 1 - from * from;
      if (under <= 0) continue;
      let hot = 0.5 + 0.2 * under;
      for (const spot of spots) hot += 0.36 * spot.power * Math.exp(-(((from - spot.place) / 0.3) ** 2));
      const kick = lick.left > 0 ? lick.power * Math.exp(-(((from - lick.place) / 0.24) ** 2)) : 0;
      const gives = Math.min(1.25, (hot + kick * 0.6) * bed.heat * under ** 0.7 + surge * 0.5 * under);
      for (let y = 1; y <= 3; y += 1) {
        const cell = x + y * row;
        heat[cell] += (gives - heat[cell]) * Math.min(1, 14 * dt);
        v[cell] += (kick * 420 + surge * 620) * under * dt;
      }
    }
  };

  /** Hot air rises, wind leans on it, and curls that the coarse grid would lose are handed back. */
  const push = (dt: number) => {
    wind += -wind * 0.9 * dt + nudge() * 34 * Math.sqrt(dt);
    for (let y = 1; y <= height; y += 1) {
      for (let x = 1; x <= width; x += 1) {
        const cell = x + y * row;
        curl[cell] = (v[cell + 1] - v[cell - 1] - u[cell + row] + u[cell - row]) * 0.5;
      }
    }
    for (let y = 2; y < height; y += 1) {
      const lean = wind * (y / air.tall);
      for (let x = 2; x < width; x += 1) {
        const cell = x + y * row;
        const slopeX = Math.abs(curl[cell + 1]) - Math.abs(curl[cell - 1]);
        const slopeY = Math.abs(curl[cell + row]) - Math.abs(curl[cell - row]);
        const steep = Math.sqrt(slopeX * slopeX + slopeY * slopeY) + 1e-4;
        const twist = (4 * curl[cell]) / steep;
        /* The bowl draws air: up through the coals and in towards the middle, which gives the fire its body and its point. */
        const off = (x - middle) / bed.reach;
        const pull = Math.exp(-off * off * 1.1) * Math.max(0, 1 - y / 58) * 5 * dt;
        const draw = off * bed.draught * Math.max(-0.75, Math.min(0.34, (y - 15) / 26));
        u[cell] += (slopeY * twist + lean * heat[cell]) * dt - (u[cell] + draw) * pull;
        v[cell] += (-slopeX * twist + bed.lift * heat[cell]) * dt + (bed.draught - v[cell]) * pull;
      }
    }
  };

  /** Air cannot pile up: whatever flows into a place has to flow out of it. Burning gas alone swells. */
  const settle = () => {
    for (let y = 1; y <= height; y += 1) {
      for (let x = 1; x <= width; x += 1) {
        const cell = x + y * row;
        const swell = y < 12 ? heat[cell] * 12 * (1 + surge * 1.5) : 0;
        spread[cell] = (u[cell + 1] - u[cell - 1] + v[cell + row] - v[cell - row]) * 0.5 - swell;
      }
    }
    for (let round = 0; round < 12; round += 1) {
      for (let y = 1; y <= height; y += 1) {
        for (let x = 1; x <= width; x += 1) {
          const cell = x + y * row;
          const below = y === 1 ? pressure[cell] : pressure[cell - row];
          pressure[cell] += 1.6 * ((pressure[cell - 1] + pressure[cell + 1] + below + pressure[cell + row] - spread[cell]) * 0.25 - pressure[cell]);
        }
      }
    }
    for (let y = 1; y <= height; y += 1) {
      for (let x = 1; x <= width; x += 1) {
        const cell = x + y * row;
        const below = y === 1 ? pressure[cell] : pressure[cell - row];
        u[cell] -= (pressure[cell + 1] - pressure[cell - 1]) * 0.5;
        v[cell] -= (pressure[cell + row] - below) * 0.5;
      }
    }
  };

  /** Everything moves along with the air it is in. */
  const carry = (dt: number) => {
    const drag = 1 - 0.7 * dt;
    for (let y = 1; y <= height; y += 1) {
      for (let x = 1; x <= width; x += 1) {
        const cell = x + y * row;
        const fromX = Math.max(0.5, Math.min(width + 0.5, x - u[cell] * dt));
        const fromY = Math.max(0.5, Math.min(height + 0.5, y - v[cell] * dt));
        const left = Math.floor(fromX);
        const low = Math.floor(fromY);
        const right = fromX - left;
        const up = fromY - low;
        const a = left + low * row;
        const wa = (1 - right) * (1 - up);
        const wb = right * (1 - up);
        const wc = (1 - right) * up;
        const wd = right * up;
        spareU[cell] = (u[a] * wa + u[a + 1] * wb + u[a + row] * wc + u[a + row + 1] * wd) * drag;
        spareV[cell] = (v[a] * wa + v[a + 1] * wb + v[a + row] * wc + v[a + row + 1] * wd) * drag;
        const kept = heat[a] * wa + heat[a + 1] * wb + heat[a + row] * wc + heat[a + row + 1] * wd;
        const outside = (x - middle) / bed.reach;
        spareHeat[cell] = Math.max(0, kept - bed.cooling * (0.4 + 0.5 * kept + 0.4 * outside * outside) * dt);
      }
    }
    [u, spareU] = [spareU, u];
    [v, spareV] = [spareV, v];
    [heat, spareHeat] = [spareHeat, heat];
  };

  const fly = (dt: number) => {
    if (random() < bed.spit * dt) spit(1, 1);
    crackle -= dt;
    if (crackle <= 0) {
      if (bed.spit > 0) spit(state === "lit" ? 3 + Math.floor(random() * 7) : 2, 1.25);
      crackle = 0.9 + random() * 4.2;
    }
    for (let index = sparks.length - 1; index >= 0; index -= 1) {
      const spark = sparks[index];
      const cell = Math.max(1, Math.min(width, Math.round(spark.x))) + Math.max(1, Math.min(height, Math.round(spark.y))) * row;
      const follow = Math.min(1, 3.4 * dt);
      spark.u += (u[cell] + wind * 0.25 - spark.u) * follow + nudge() * 30 * Math.sqrt(dt);
      spark.v += (v[cell] + 16 - spark.v) * follow + nudge() * 16 * Math.sqrt(dt);
      spark.x += spark.u * dt;
      spark.y += spark.v * dt;
      spark.age += dt;
      if (spark.age >= spark.life || spark.y > height) sparks.splice(index, 1);
    }
  };

  const fire = {
    sparks: sparks as readonly Spark[],
    /** Heat of every cell, with a border of one cell around the air. */
    get heat() { return heat; },
    get wind() { return wind; },
    /** How bright it burns right now: about 1 for a full fire, and never quite still. */
    get glow() {
      let sum = 0;
      for (let y = 2; y < 30; y += 2) for (let x = 10; x < width - 8; x += 2) sum += heat[x + y * row];
      return sum / 95;
    },
    burn(next: Fire) { state = next; },
    /** A handful of fuel: it leaps up, spits and settles again. */
    flare(force: number) {
      surge = Math.max(surge, force);
      spit(Math.round(26 * force), 1.7);
    },
    /** Air pushed aside, by a finger that goes past. */
    blow(x: number, y: number, pushX: number, pushY: number) {
      for (let dy = -7; dy <= 7; dy += 1) {
        for (let dx = -7; dx <= 7; dx += 1) {
          const toX = Math.round(x) + dx;
          const toY = Math.round(y) + dy;
          if (toX < 1 || toX > width || toY < 1 || toY > height) continue;
          const share = Math.exp(-(dx * dx + dy * dy) / 16);
          u[toX + toY * row] += pushX * share;
          v[toX + toY * row] += pushY * share;
        }
      }
    },
    step(dt = 1 / 60) {
      const want = beds[state];
      const ease = Math.min(1, 2.6 * dt);
      for (const key of Object.keys(bed) as (keyof typeof bed)[]) bed[key] += (want[key] - bed[key]) * ease;
      surge = Math.max(0, surge - surge * 3.2 * dt - 0.06 * dt);
      feed(dt);
      push(dt);
      settle();
      carry(dt);
      fly(dt);
    },
  };
  return fire;
}

export type Blaze = ReturnType<typeof kindle>;
