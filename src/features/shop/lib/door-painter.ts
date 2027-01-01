/**
 * Draws the front of the Shop: a steel shutter with our goal painted over its
 * slats, hung between two rails in a wall, with two lamps over it. The still
 * parts are painted once per size; while the door moves only its slats are laid
 * down again. The ball of the goal is the lock, and it is not in here: it comes
 * off the door and turns into a player (components/front.tsx).
 */
type Box = { x: number; y: number; w: number; h: number };

/** Where everything stands on a front of this size, in px. */
export type FrontPlan = {
  w: number; h: number;
  /** Somebody holds the phone on its side: the goal goes left, the words right of it. */
  low: boolean;
  door: Box; slat: number;
  goal: { x: number; y: number; size: number };
  ball: { x: number; y: number; w: number };
  words: { x: number; y: number; size: number };
  /** The player of the deal, once they stand in the room, and what comes free: `aside` of them, `down` from their middle. */
  star: { x: number; y: number; w: number };
  gift: { w: number; aside: number; down: number };
  /** The button on the door. */
  button: { x: number; y: number };
};

const between = (low: number, value: number, high: number) => Math.max(low, Math.min(value, high));
const barOf = (slat: number) => Math.round(between(20, slat * 1.15, 42));

/** The ball in the mark: 166 of its 512 wide, a little under the middle. */
const ball = { x: 256.5 / 512, y: 266.5 / 512, w: 169 / 512 };

export function planFront(w: number, h: number): FrontPlan {
  const low = h < 430;
  const top = Math.round(between(22, h * 0.072, 62)), floor = Math.round(between(24, h * 0.075, 66)), rail = w < 600 ? 12 : 24;
  // A wide screen sees the wall it is in.
  const wide = w < 1100 ? w - 2 * rail : Math.min(w * 0.8, 1240);
  const door = { x: (w - wide) / 2, y: top, w: wide, h: h - top - floor };
  const slat = door.h / Math.round(door.h / (low ? 22 : w < 600 ? 29 : 37));
  const size = low ? Math.min(door.h * 0.86, 300) : Math.min(door.w * 0.76, door.h * 0.57, 540);
  const goal = { x: low ? door.x + door.w * 0.27 : w / 2, y: low ? door.y + door.h * 0.46 : door.y + door.h * 0.05 + size / 2, size };
  const letters = low ? Math.min(door.w * 0.062, 60) : Math.min(door.w * 0.128, door.h * 0.118, 96);
  const star = Math.min(w * (low ? 0.3 : 0.6), h * (low ? 0.6 : 0.415), 420), roomy = !low && w > 2.9 * star, words = low ? door.y + door.h * 0.36 : goal.y + size / 2 + letters * 0.98;
  const gift = roomy ? star * 0.56 : Math.min(star * 0.44, w * 0.25), middle = low ? w * 0.3 : w / 2;
  return {
    w, h, low, door, slat, goal,
    ball: { x: goal.x + (ball.x - 0.5) * size, y: goal.y + (ball.y - 0.5) * size, w: ball.w * size },
    words: { x: low ? door.x + door.w * 0.7 : w / 2, y: words, size: letters },
    star: { x: middle, y: h * (low ? 0.42 : roomy ? 0.385 : 0.395), w: star },
    gift: { w: gift, aside: roomy ? star * 1.16 : Math.min(star * 0.72, middle - gift / 2 - 10), down: star * (roomy ? 0.1 : 0.42) },
    button: { x: low ? door.x + door.w * 0.7 : w / 2, y: low ? words + letters * 2 : (words + letters * 0.2 + door.y + door.h - barOf(slat)) / 2 },
  };
}

/** The same scratches every time. */
function dice(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
type Ink = CanvasRenderingContext2D;
function sheet(w: number, h: number, scale: number): [HTMLCanvasElement, Ink] {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w * scale)); canvas.height = Math.max(1, Math.round(h * scale));
  const ink = canvas.getContext("2d")!;
  ink.scale(scale, scale);
  return [canvas, ink];
}
function fade(ink: Ink, from: [number, number], to: [number, number], stops: readonly (readonly [number, string])[]) {
  const paint = ink.createLinearGradient(...from, ...to);
  for (const [at, colour] of stops) paint.addColorStop(at, colour);
  return paint;
}
function glowAt(ink: Ink, x: number, y: number, rx: number, ry: number, stops: readonly (readonly [number, string])[]) {
  ink.save(); ink.translate(x, y); ink.scale(1, ry / rx);
  const paint = ink.createRadialGradient(0, 0, 0, 0, 0, rx);
  for (const [at, colour] of stops) paint.addColorStop(at, colour);
  ink.fillStyle = paint; ink.fillRect(-rx, -rx, 2 * rx, 2 * rx); ink.restore();
}
function shape(ink: Ink, points: readonly (readonly [number, number])[]) {
  ink.beginPath(); points.forEach(([x, y], index) => (index ? ink.lineTo(x, y) : ink.moveTo(x, y))); ink.closePath();
}
/** `#rrggbb` with an alpha. */
const soft = (colour: string, alpha: number) => `${colour}${Math.round(alpha * 255).toString(16).padStart(2, "0")}`;

/** Our slashes, `tall` high, from their lower left corner. */
function slashes(ink: Ink, x: number, y: number, tall: number, wide: number, gap: number, count: number) {
  for (let index = 0; index < count; index++) {
    const left = x + index * (wide + gap), lean = tall * 0.42;
    shape(ink, [[left, y], [left + wide, y], [left + wide + lean, y - tall], [left + lean, y - tall]]); ink.fill();
  }
}

export type DoorPaint = { scale: number; door: HTMLCanvasElement; bar: HTMLCanvasElement; wall: HTMLCanvasElement; barHigh: number };
type Paints = { goal: CanvasImageSource; /** The font of our headlines. */ family: string; /** The team behind the door. */ glow: string };

/** The steel, the goal on it, its bottom bar, and the wall with a hole where the door goes. */
export function paintFront(plan: FrontPlan, scale: number, { goal, family, glow }: Paints): DoorPaint {
  const { w, h, door, slat, low } = plan;
  const roll = dice(41);

  /* ---- The door ---- */
  const [steel, ink] = sheet(door.w, door.h, scale);
  ink.fillStyle = fade(ink, [0, 0], [0, door.h], [[0, "#33497f"], [0.55, "#26386a"], [1, "#1c2b56"]]);
  ink.fillRect(0, 0, door.w, door.h);
  // Painted from edge to edge: two broad slashes, tone on tone, and a thin bright one.
  const lean = door.h * 0.42, band = Math.max(door.w * 0.2, 90);
  for (const [at, wide, colour] of [[0.02, band, "#2f4a8f"], [0.02 + (band + 18) / door.w, 14, "#3f7fb8"], [0.72, band, "#223468"], [0.72 + (band + 18) / door.w, 14, "#2c4c86"]] as const) {
    const left = door.w * at - lean * 0.3;
    ink.fillStyle = colour; shape(ink, [[left, door.h], [left + wide, door.h], [left + wide + lean, 0], [left + lean, 0]]); ink.fill();
  }
  const on = { x: plan.goal.x - door.x, y: plan.goal.y - door.y, size: plan.goal.size };
  glowAt(ink, on.x, on.y, on.size * 0.95, on.size * 0.9, [[0, "rgb(92 223 255 / 30%)"], [1, "rgb(92 223 255 / 0%)"]]);
  ink.drawImage(goal, on.x - on.size / 2, on.y - on.size / 2, on.size, on.size);

  // The words are sprayed on, so they have a soft edge and lean like our headlines.
  const words = { x: plan.words.x - door.x, y: plan.words.y - door.y, size: plan.words.size };
  ink.save();
  ink.translate(words.x, words.y); ink.transform(1, 0, -0.21, 1, 0, 0);
  ink.font = `900 ${words.size}px ${family}`; ink.textAlign = "center"; ink.textBaseline = "alphabetic";
  const lines = low ? ["NEW", "DEAL"] : ["NEW DEAL"];
  lines.forEach((text, index) => {
    const y = index * words.size * 1.02;
    ink.fillStyle = "#0b1533"; ink.fillText(text, words.size * 0.05, y + words.size * 0.07);
    ink.fillStyle = fade(ink, [0, y - words.size * 0.75], [0, y], [[0, "#ffffff"], [0.6, "#ffffff"], [1, "#d5e8ff"]]); ink.fillText(text, 0, y);
  });
  ink.restore();

  // Wear: where hands and wind rubbed the paint off the crest of a slat.
  for (let index = 0; index < 90; index++) {
    const row = Math.floor(roll() * (door.h / slat)), x = roll() * door.w, long = 8 + roll() ** 3 * 90;
    ink.fillStyle = `rgb(${roll() < 0.5 ? "24 37 78" : "190 212 245"} / ${n(0.1 + roll() * 0.24)})`;
    ink.fillRect(x, row * slat + slat * (0.2 + roll() * 0.2), long, 0.8 + roll() * 1.2);
  }
  // Each slat is a shallow curve: light on its crest, dark in the joint under it.
  for (let y = 0; y < door.h - 0.5; y += slat) {
    ink.fillStyle = fade(ink, [0, y], [0, y + slat], [[0, "rgb(4 8 22 / 78%)"], [0.07, "rgb(4 8 22 / 40%)"], [0.1, "rgb(255 255 255 / 34%)"], [0.2, "rgb(255 255 255 / 13%)"], [0.46, "rgb(255 255 255 / 0%)"], [0.58, "rgb(4 8 22 / 0%)"], [0.93, "rgb(4 8 22 / 44%)"], [1, "rgb(4 8 22 / 80%)"]]);
    ink.fillRect(0, y, door.w, slat + 0.5);
  }
  // Rivets hold every slat at both ends.
  for (let y = slat * 0.5; y < door.h; y += slat) for (const x of [11, door.w - 11]) {
    ink.fillStyle = "rgb(4 8 22 / 60%)"; disc(ink, x, y + 1, 2.9); ink.fillStyle = "#8ea3d4"; disc(ink, x, y, 2.1); ink.fillStyle = "#e8f0ff"; disc(ink, x - 0.6, y - 0.7, 0.9);
  }
  // Night on all of it, with two lamps holding it off.
  const [night, dark] = sheet(door.w, door.h, scale / 2);
  dark.fillStyle = fade(dark, [0, 0], [0, door.h], [[0, "rgb(3 6 18 / 66%)"], [1, "rgb(3 6 18 / 80%)"]]); dark.fillRect(0, 0, door.w, door.h);
  dark.globalCompositeOperation = "destination-out";
  const lamps = lampsOf(plan).map((x) => x - door.x);
  for (const x of lamps) glowAt(dark, x, door.h * 0.16, door.w * (low ? 0.34 : 0.52), door.h * 0.86, [[0, "rgb(0 0 0 / 88%)"], [0.5, "rgb(0 0 0 / 62%)"], [1, "rgb(0 0 0 / 0%)"]]);
  glowAt(dark, on.x, on.y, on.size * 0.8, on.size * 0.8, [[0, "rgb(0 0 0 / 70%)"], [0.6, "rgb(0 0 0 / 46%)"], [1, "rgb(0 0 0 / 0%)"]]);
  glowAt(dark, words.x, words.y + (low ? words.size * 0.2 : -words.size * 0.35), words.size * (low ? 2.6 : 4.4), words.size * 1.5, [[0, "rgb(0 0 0 / 78%)"], [0.6, "rgb(0 0 0 / 50%)"], [1, "rgb(0 0 0 / 0%)"]]);
  ink.drawImage(night, 0, 0, door.w, door.h);
  ink.globalCompositeOperation = "screen";
  for (const x of lamps) glowAt(ink, x, 0, door.w * 0.3, door.h * 0.42, [[0, "rgb(190 226 255 / 46%)"], [0.4, "rgb(120 178 255 / 16%)"], [1, "rgb(92 160 255 / 0%)"]]);
  ink.globalCompositeOperation = "source-over";

  /* ---- Its bottom bar: a rubber lip, warning paint, a grip, and a bolt at each end ---- */
  const barHigh = barOf(slat);
  const [bar, lip] = sheet(door.w, barHigh, scale);
  lip.fillStyle = fade(lip, [0, 0], [0, barHigh], [[0, "#8fa6da"], [0.1, "#56699f"], [0.5, "#33436f"], [1, "#1b2647"]]); lip.fillRect(0, 0, door.w, barHigh);
  const tape = barHigh * 0.36;
  lip.save(); lip.beginPath(); lip.rect(0, barHigh - tape - 3, door.w, tape); lip.clip();
  lip.fillStyle = "#10182b"; lip.fillRect(0, 0, door.w, barHigh); lip.fillStyle = "#fdc700";
  for (let x = -tape; x < door.w + tape; x += tape * 2.1) { shape(lip, [[x, barHigh], [x + tape, barHigh], [x + tape * 1.7, 0], [x + tape * 0.7, 0]]); lip.fill(); }
  lip.restore();
  lip.fillStyle = "#070b17"; lip.fillRect(0, barHigh - 3, door.w, 3);
  const grip = between(96, door.w * 0.16, 190), mid = low ? plan.words.x - door.x : door.w / 2;
  shape(lip, [[mid - grip / 2 - 10, 0], [mid + grip / 2 + 10, 0], [mid + grip / 2, barHigh - 3], [mid - grip / 2, barHigh - 3]]); lip.fillStyle = fade(lip, [0, 0], [0, barHigh], [[0, "#0a1022"], [0.7, "#1a2649"], [1, "#2b3d70"]]); lip.fill();
  lip.strokeStyle = "#5cdfff"; lip.lineWidth = 2.6; lip.lineJoin = "miter";
  for (const step of [0, 1]) { const y = barHigh * (0.62 - step * 0.26), half = barHigh * 0.24; lip.beginPath(); lip.moveTo(mid - half, y); lip.lineTo(mid, y - half * 0.8); lip.lineTo(mid + half, y); lip.globalAlpha = 1 - step * 0.45; lip.stroke(); }
  lip.globalAlpha = 1;

  /* ---- The wall, with the hole for the door ---- */
  const [wall, brick] = sheet(w, h, scale);
  brick.fillStyle = "#101930"; brick.fillRect(0, 0, w, h);
  const right = door.x + door.w, foot = door.y + door.h, rail = Math.min(door.x, 24);
  if (door.x > 40) {
    const tall = 76;
    for (const [from, to] of [[0, door.x], [right, w]]) for (let row = 0, y = door.y; y < foot; row++, y += tall) {
      for (let x = from - (row % 2 ? 70 : 0); x < to; x += 140) {
        const left = Math.max(x, from), wide = Math.min(x + 140, to) - left, shade = roll();
        if (wide < 2) continue;
        brick.fillStyle = ["#1b2747", "#1f2d52", "#192340", "#22315a"][Math.floor(shade * 4)]; brick.fillRect(left + 1, y + 1, wide - 2, tall - 2);
        brick.fillStyle = "rgb(127 148 192 / 24%)"; brick.fillRect(left + 1, y + 1, wide - 2, 2);
        brick.fillStyle = "rgb(5 9 20 / 40%)"; brick.fillRect(left + 1, y + tall - 6, wide - 2, 5);
      }
    }
    // Our slashes cut through it, with light in them.
    if (door.x > 90) for (const [from, to] of [[0, door.x], [right, w]]) {
      const wide = Math.min(20, (to - from - rail) * 0.085), tall = Math.min(door.h * 0.34, (to - from - rail) * 0.95), set = 3 * wide + 2 * wide * 0.9 + tall * 0.42, x = (from + to) / 2 + (from ? rail : -rail) / 2 - set / 2, y = door.y + door.h * 0.42 + tall / 2;
      brick.save(); brick.shadowColor = "#5cdfff"; brick.shadowBlur = 34 * scale; brick.fillStyle = "#5cdfff"; slashes(brick, x, y, tall, wide, wide * 0.9, 3); brick.restore();
      brick.fillStyle = fade(brick, [0, y - tall], [0, y], [[0, "#e6fbff"], [0.5, "#8feaff"], [1, "#39b9e6"]]); slashes(brick, x, y, tall, wide, wide * 0.9, 3);
    }
    for (const [x, side] of [[door.x, -1], [right, 1]]) { brick.fillStyle = fade(brick, [x, 0], [x + side * door.x, 0], [[0, "rgb(3 6 16 / 10%)"], [1, "rgb(3 6 16 / 72%)"]]); brick.fillRect(side < 0 ? 0 : right, door.y, door.x, door.h); }
  }
  // The rails.
  for (const x of [door.x - rail, right]) {
    brick.fillStyle = fade(brick, [x, 0], [x + rail, 0], [[0, "#0b1226"], [0.12, "#7f94c0"], [0.3, "#45598e"], [0.7, "#2a3a66"], [0.9, "#5c72a8"], [1, "#0b1226"]]); brick.fillRect(x, door.y, rail, door.h + 2);
    for (let y = door.y + 34; y < foot; y += 92) { brick.fillStyle = "#0b1226"; disc(brick, x + rail / 2, y, rail * 0.17); }
  }
  // The box the door winds up into.
  brick.fillStyle = fade(brick, [0, 0], [0, door.y], [[0, "#1a2444"], [0.5, "#34467a"], [0.9, "#1d2a50"], [1, "#0a1022"]]); brick.fillRect(0, 0, w, door.y);
  brick.fillStyle = "#6f86bb"; brick.fillRect(0, door.y - 5, w, 1.5);
  brick.fillStyle = "rgb(92 223 255 / 85%)";
  const tall = door.y * 0.36, wide = tall * 0.42;
  for (const x of low ? [] : [door.x + 18, right - 18 - 3 * wide - 2 * wide * 0.8 - tall * 0.42]) slashes(brick, x, door.y * 0.68, tall, wide, wide * 0.8, 3);
  for (const x of lampsOf(plan)) {
    const half = between(20, door.w * 0.035, 34);
    brick.fillStyle = fade(brick, [0, door.y - 14], [0, door.y + 9], [[0, "#8fa6da"], [1, "#26345f"]]); shape(brick, [[x - half * 0.6, door.y - 12], [x + half * 0.6, door.y - 12], [x + half, door.y], [x - half, door.y]]); brick.fill();
  }
  // The pavement, with its edge lit.
  brick.fillStyle = fade(brick, [0, foot], [0, h], [[0, "#25325a"], [0.16, "#1a2444"], [1, "#0a0f1f"]]); brick.fillRect(0, foot, w, h - foot);
  brick.fillStyle = "rgb(5 9 20 / 60%)";
  for (let index = -9; index <= 9; index++) { const x = w / 2 + index * 132; shape(brick, [[x, foot], [x + 1.5, foot], [x + 1.5 + index * 26, h], [x + index * 26, h]]); brick.fill(); }
  brick.clearRect(door.x, door.y, door.w, door.h);
  // The light that always gets out under a door, in the colour of who is behind it.
  brick.save(); brick.beginPath(); brick.rect(0, foot, w, h - foot); brick.clip(); brick.globalCompositeOperation = "screen";
  glowAt(brick, w / 2, foot, door.w * 0.56, (h - foot) * 0.9, [[0, soft(glow, 0.9)], [0.4, soft(glow, 0.45)], [1, soft(glow, 0)]]); brick.restore();
  return { scale, door: steel, bar, wall, barHigh };
}

const lampsOf = ({ door, low }: FrontPlan) => (low ? [0.27, 0.7] : door.w < 600 ? [0.25, 0.75] : [0.2, 0.5, 0.8]).map((at) => door.x + door.w * at);
const n = (value: number) => value.toFixed(3);
function disc(ink: Ink, x: number, y: number, r: number) { ink.beginPath(); ink.arc(x, y, r, 0, 2 * Math.PI); ink.fill(); }

/** The front with its door `y` up, going at `v`. `bolts` is how far its two bolts are drawn back, 0 to 1. */
export function drawFront(ink: Ink, plan: FrontPlan, paint: DoorPaint, glow: string, { y, v, bolts, time }: { y: number; v: number; bolts: number; time: number }): void {
  const { w, h, door, slat } = plan, { scale } = paint;
  const foot = door.y + door.h, gap = Math.min(y, door.h);
  ink.setTransform(scale, 0, 0, scale, 0, 0);
  ink.clearRect(0, 0, w, h);
  ink.drawImage(paint.wall, 0, 0, w, h);
  // What comes out lies on the pavement, more of it the higher the door is.
  if (gap > 0.5) {
    ink.save(); ink.beginPath(); ink.rect(0, foot, w, h - foot); ink.clip(); ink.globalCompositeOperation = "screen"; ink.globalAlpha = Math.min(1, gap / (door.h * 0.3));
    ink.fillStyle = fade(ink, [0, foot], [0, h], [[0, soft(glow, 0.95)], [0.25, "rgb(255 255 255 / 32%)"], [1, soft(glow, 0.1)]]);
    shape(ink, [[door.x, foot], [door.x + door.w, foot], [door.x + door.w * 1.06, h], [door.x - door.w * 0.06, h]]); ink.fill(); ink.restore();
  }
  if (gap < door.h + paint.barHigh) {
    ink.save(); ink.beginPath(); ink.rect(door.x, door.y, door.w, door.h); ink.clip();
    // Slat by slat: they rattle in the rails, each a little behind the one under it.
    const rattle = Math.min(1, Math.abs(v) / (door.h * 0.9)), rows = Math.round((door.h - paint.barHigh) / slat), body = door.h - paint.barHigh;
    for (let row = 0; row < rows + 1; row++) {
      const from = row * slat, high = Math.min(slat, body - from), to = door.y + from - y;
      if (high <= 0 || to + high < door.y - 2) continue;
      const wave = Math.sin(time * 61 + row * 1.9) * Math.sin(time * 23 + row * 0.7), shift = wave * 2.6 * rattle;
      ink.drawImage(paint.door, 0, from * scale, door.w * scale, high * scale, door.x + shift, to, door.w, high + 0.6);
      if (rattle > 0.04) { ink.fillStyle = wave > 0 ? `rgb(220 238 255 / ${n(wave * 0.2 * rattle)})` : `rgb(2 5 16 / ${n(-wave * 0.34 * rattle)})`; ink.fillRect(door.x, to, door.w, high + 0.6); }
    }
    const lip = foot - paint.barHigh - y;
    ink.drawImage(paint.bar, door.x, lip, door.w, paint.barHigh);
    // The edge of it is lit from inside.
    if (gap > 0.5) { ink.fillStyle = fade(ink, [0, lip + paint.barHigh - 8], [0, lip + paint.barHigh], [[0, soft(glow, 0)], [1, soft(glow, 0.9)]]); ink.fillRect(door.x, lip + paint.barHigh - 8, door.w, 8); }
    bolt(ink, door.x, lip, paint.barHigh, 1, bolts); bolt(ink, door.x + door.w, lip, paint.barHigh, -1, bolts);
    // It hangs inside the wall, so the box and the rails throw a shadow on it.
    ink.fillStyle = fade(ink, [0, door.y], [0, door.y + 30], [[0, "rgb(2 4 12 / 82%)"], [1, "rgb(2 4 12 / 0%)"]]); ink.fillRect(door.x, door.y, door.w, 30);
    for (const [x, side] of [[door.x, 1], [door.x + door.w, -1]]) { ink.fillStyle = fade(ink, [x, 0], [x + side * 22, 0], [[0, "rgb(2 4 12 / 70%)"], [1, "rgb(2 4 12 / 0%)"]]); ink.fillRect(side > 0 ? x : x - 22, door.y, 22, door.h); }
    ink.restore();
  }
  // The tubes under the lamps.
  for (const x of lampsOf(plan)) {
    const half = between(20, door.w * 0.035, 34) * 0.86;
    ink.save(); ink.globalCompositeOperation = "lighter"; glowAt(ink, x, door.y + 2, half * 2.4, 22, [[0, "rgb(190 232 255 / 75%)"], [1, "rgb(92 223 255 / 0%)"]]); ink.restore();
    ink.fillStyle = "#f4fcff"; ink.fillRect(x - half, door.y - 1, 2 * half, 3.4);
  }
}

/** A steel bolt in its keep, with a light that is gold while it holds and lime once it lets go. */
function bolt(ink: Ink, x: number, y: number, high: number, way: 1 | -1, drawn: number) {
  const long = high * 1.7, thick = high * 0.34, top = y + high * 0.16, back = drawn * high * 0.9;
  ink.fillStyle = "#0a1022"; ink.fillRect(way > 0 ? x : x - long * 1.5, top - 3, long * 1.5, thick + 6);
  ink.fillStyle = fade(ink, [0, top], [0, top + thick], [[0, "#f4f8ff"], [0.4, "#a9bbe4"], [1, "#4a5d94"]]); ink.fillRect(way > 0 ? x + back : x - back - long, top, long, thick);
  ink.fillStyle = drawn > 0.6 ? "#51ff94" : "#fdc700"; disc(ink, x + way * long * 1.72, top + thick / 2, high * 0.13);
}
