import { card, createPen, enough, inkOn, line, slip, type Mark } from "./ink";

/** Where the card's middle is on the screen, and how big it is. */
export type Pose = { x: number; y: number; s: number };
export type Box = { left: number; top: number; width: number; height: number };

export const poseIn = (box: Box): Pose => ({ x: box.left + box.width / 2, y: box.top + box.height / 2, s: box.width / card.width });

const both = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
const out = (p: number) => 1 - (1 - p) ** 4;
/** A little too far, and back. */
const over = (p: number) => 1 + 2.35 * (p - 1) ** 3 + 1.35 * (p - 1) ** 2;
const mix = (a: number, b: number, p: number) => a + (b - a) * p;

/** The card on its way to the login page: up in a bow, and once round. */
export function flight(from: Pose, to: Pose, p: number): Pose & { turn: number } {
  const q = both(p), up = Math.sin(Math.PI * q);
  return { x: mix(from.x, to.x, q), y: mix(from.y, to.y, q) - 64 * up, s: mix(from.s, to.s, q) + 0.06 * up, turn: 360 * q };
}

/** How long the pen waits after the last stroke before the signature counts, and how long the key takes to fill. In ms. */
const wait = 250, fills = 900;
/** The pen shows what to do this many times, this far apart. */
const shows = 3, apart = 3800;

type Job = { ms: number; wait: number; step?: (p: number) => void; done?: () => void; name?: string; from: number | null };

export type CardShow = {
  enter: () => void;
  /** Ends with `done` once nothing of it is left on the screen. */
  close: (done: () => void) => void;
  /** They have pressed the key, or signed: from here the card only waits for the page to come. */
  go: () => void;
  /** Over to its place on the page that has come. Without a place, or without movement, it just makes room. */
  land: (stand: HTMLElement | null, done: () => void) => void;
  ink: () => readonly Mark[];
  free: () => void;
};

/**
 * Runs the login pop-up: the card that comes up, the pen, the lights that go on
 * and the flight to the login page. `root` holds the parts by their `data-part`.
 * `still` is for somebody who wants less movement. `onSigned` comes when the
 * signature is written and seen.
 */
export function startCardShow(root: HTMLElement, { still, onSigned }: { still: boolean; onSigned: () => void }): CardShow {
  const part = <T extends Element = HTMLElement>(name: string) => root.querySelector(`[data-part="${name}"]`) as unknown as T;
  const holder = part("holder"), body = part("card"), shade = part("shade"), slot = part("slot"), sheet = part("sheet"), dim = part("dim");
  const lit = part("lit"), foil = part("foil"), glare = part("glare"), sweep = part("sweep"), white = part("white"), label = part("label");
  const ask = part("ask"), ghost = part<SVGPathElement>("example"), pen = part("pen"), canvas = part<HTMLCanvasElement>("ink");
  const beam = part("beam"), warm = part("beam-lit"), key = part("key"), fill = part("fill");
  const flashes = [...root.querySelectorAll<HTMLElement>('[data-part="flash"]')];
  const paper = inkOn(canvas), hand = createPen(), heard = new AbortController();
  const length = ghost.getTotalLength();
  /** A short, wide screen has the card beside the words, where the sheet fades in place of coming up. */
  const beside = () => getComputedStyle(sheet).getPropertyValue("--beside").trim() === "1";

  let mode: "open" | "signed" | "going" | "landing" | "closed" = "open";
  /** Where the card stands in the pop-up, and whether it has got there. */
  let home: Pose = { x: 0, y: 0, s: 1 }, arrived = false;
  let pose = home, turn = 0, light = 0, shine = 0, veil = 1, slid = 0;
  let marks: Mark[] = [], written = 0, writing = false, tip = line as { x: number; y: number };
  const tilt = { x: 0, y: 0, toX: 0, toY: 0, vx: 0, vy: 0 };
  let jobs: Job[] = [], frame = 0, before = 0, freed = false;

  /* ---- One clock for all of it ---- */

  function run(ms: number, step?: Job["step"], done?: () => void, options: { wait?: number; name?: string } = {}) {
    jobs.push({ ms: still ? 1 : ms, wait: still ? 0 : options.wait ?? 0, step, done, name: options.name, from: null });
    wake();
  }
  const drop = (name: string) => { jobs = jobs.filter((job) => job.name !== name); };
  const wake = () => { if (!frame && !freed) { before = 0; frame = requestAnimationFrame(tick); } };

  function tick(now: number) {
    frame = 0;
    for (const job of [...jobs]) {
      if (!jobs.includes(job)) continue;
      job.from ??= now;
      const p = (now - job.from - job.wait) / job.ms;
      if (p < 0) continue;
      job.step?.(Math.min(1, p));
      if (p < 1) continue;
      jobs = jobs.filter((other) => other !== job);
      job.done?.();
      if (freed) return;
    }
    // The card leans as fast on every screen, however often that screen is drawn.
    const steps = before ? Math.min(4, Math.max(1, Math.round((now - before) / 16.7))) : 1;
    for (let i = 0; i < steps; i++) {
      tilt.vx = (tilt.vx + (tilt.toX - tilt.x) * 0.09) * 0.78;
      tilt.vy = (tilt.vy + (tilt.toY - tilt.y) * 0.09) * 0.78;
      tilt.x += tilt.vx;
      tilt.y += tilt.vy;
    }
    show();
    const leaning = Math.abs(tilt.vx) + Math.abs(tilt.vy) + Math.abs(tilt.toX - tilt.x) + Math.abs(tilt.toY - tilt.y) > 0.02;
    if ((jobs.length || leaning) && !frame) { before = now; frame = requestAnimationFrame(tick); }
  }

  /* ---- Where everything is, and how the light falls on it ---- */

  function show() {
    const ry = turn + tilt.y, rx = tilt.x, slide = tilt.y * 5 + tilt.x * 3 + shine * 420;
    holder.style.transform = `translate(${pose.x.toFixed(2)}px, ${pose.y.toFixed(2)}px) scale(${pose.s.toFixed(4)})`;
    body.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    // A card seen from its edge throws next to no shadow.
    const wide = Math.abs(Math.cos((ry * Math.PI) / 180));
    shade.style.transform = `scaleX(${(0.25 + 0.75 * wide).toFixed(3)})`;
    shade.style.opacity = (wide * wide).toFixed(3);
    foil.style.backgroundPosition = `${slide.toFixed(1)}px 0, ${(-slide * 0.6).toFixed(1)}px 0`;
    foil.style.opacity = (0.3 + 0.28 * light + Math.min(0.3, (Math.abs(rx) + Math.abs(tilt.y)) * 0.03)).toFixed(3);
    glare.style.transform = `translate(${(tilt.y * 7).toFixed(1)}px, ${(-rx * 9).toFixed(1)}px)`;
    sweep.style.transform = `translateX(${(-170 + shine * 560).toFixed(1)}px) skewX(-18deg)`;
    lit.style.opacity = String(light);
    warm.style.opacity = String(light * veil);
    beam.style.opacity = String((1 - light * 0.8) * veil);
  }
  function lay(up: number, behind = up) {
    const aside = beside();
    slid = (1 - up) * (aside ? 40 : sheet.offsetHeight + 20);
    sheet.style.transform = `translateY(${slid.toFixed(1)}px)`;
    sheet.style.opacity = aside ? String(up) : "1";
    veil = behind;
    dim.style.opacity = String(behind);
  }
  /** Where the sheet keeps room for the card, whatever the sheet itself is doing. */
  function rest(): Pose {
    const box = slot.getBoundingClientRect();
    return poseIn({ left: box.left, top: box.top - slid, width: box.width, height: box.height });
  }
  /** The lights hang over the card. */
  function aim() {
    const at = rest();
    root.style.setProperty("--card-x", `${at.x}px`);
    root.style.setProperty("--card-y", `${at.y}px`);
    return at;
  }
  const movePen = (x: number, y: number, seen: boolean) => {
    tip = { x, y };
    pen.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 18px) rotate(-52deg)`;
    pen.style.opacity = seen ? "1" : "0";
  };
  const layPen = () => movePen(line.x, line.y, mode === "open");
  const press = (down: boolean) => { if (down) key.dataset.down = ""; else delete key.dataset.down; };

  /* ---- The pen shows what to do ---- */

  function showHow(times: number, after: number) {
    drop("how");
    ghost.style.opacity = "0";
    layPen();
    if (!times || still) return;
    ghost.style.strokeDasharray = `${length} ${length}`;
    run(1500, (p) => {
      const q = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2, at = ghost.getPointAtLength(q * length);
      ghost.style.opacity = "0.62";
      ghost.style.strokeDashoffset = String(length * (1 - q));
      movePen(at.x, at.y, true);
    }, () => {
      run(450, (p) => { ghost.style.opacity = String(0.62 * (1 - p)); }, () => showHow(times - 1, apart), { wait: 500, name: "how" });
    }, { wait: after, name: "how" });
  }

  /* ---- Signing ---- */

  const at = (event: PointerEvent) => ({ x: event.offsetX, y: event.offsetY, t: event.timeStamp });
  const level = () => { tilt.toX = tilt.toY = 0; wake(); };
  function wipe() {
    paper?.wipe();
    marks = [];
    written = 0;
    ask.style.opacity = "1";
  }
  function down(event: PointerEvent) {
    if (mode !== "open" || !paper || writing || event.button > 0) return;
    event.preventDefault();
    try { canvas.setPointerCapture(event.pointerId); } catch { /* A finger that has left already. */ }
    drop("counts");
    fill.style.transform = "scaleX(0)";
    showHow(0, 0);
    ask.style.opacity = "0";
    writing = true;
    const point = at(event), mark = hand.down(point);
    marks.push(mark);
    paper.draw([mark]);
    movePen(point.x, point.y, true);
    level();
  }
  function move(event: PointerEvent) {
    if (mode !== "open") return;
    const point = at(event);
    if (!writing) {
      if (event.pointerType !== "mouse" || still) return;
      tilt.toY = (point.x / card.width - 0.5) * 20;
      tilt.toX = (0.5 - point.y / card.height) * 16;
      return wake();
    }
    const made = hand.move(point);
    if (!made) return;
    marks.push(made.mark);
    written += made.length;
    paper?.draw([made.mark]);
    movePen(point.x, point.y, true);
  }
  function up() {
    if (!writing) return;
    writing = false;
    if (written < slip) wipe();
    if (written < enough) return layPen();
    run(fills, (p) => { fill.style.transform = `scaleX(${p})`; }, signed, { wait, name: "counts" });
  }
  const options = { signal: heard.signal };
  canvas.addEventListener("pointerdown", down, options);
  canvas.addEventListener("pointermove", move, options);
  canvas.addEventListener("pointerup", up, options);
  canvas.addEventListener("pointercancel", up, options);
  canvas.addEventListener("pointerleave", () => { if (!writing) level(); }, options);
  // A turned phone moves its place, and so does a title that takes another line once its letters have come.
  const resized = new ResizeObserver(() => {
    if (mode === "landing" || mode === "closed") return;
    home = aim();
    if (arrived) { pose = home; show(); }
  });
  resized.observe(root);
  resized.observe(sheet);

  /** The lights go on, the press is there, and the key goes down by itself. */
  function signed() {
    if (mode !== "open") return;
    mode = "signed";
    const from = tip;
    run(360, (p) => movePen(from.x + 90 * p * p, from.y - 170 * p * p, p < 1));
    if (!still) {
      flashes.forEach((flash, i) => run(300, (p) => { flash.style.opacity = String(p < 0.14 ? p / 0.14 : (1 - (p - 0.14) / 0.86) ** 2); }, undefined, { wait: 60 + i * 270 }));
      run(260, (p) => { white.style.opacity = String(0.5 * (1 - p)); }, undefined, { wait: 60 });
      run(800, (p) => { shine = p; }, () => { shine = 0; }, { wait: 200 });
    }
    run(480, (p) => { light = p * p * (3 - 2 * p); }, undefined, { wait: 90 });
    run(90, undefined, onSigned, { wait: 1150 });
  }

  show();

  return {
    enter() {
      mode = "open";
      // React starts this twice in development, and the first one has moved the sheet away.
      lay(1);
      home = aim();
      if (still) {
        pose = home;
        arrived = true;
        layPen();
        return show();
      }
      const from = window.innerHeight + card.height * home.s;
      lay(0);
      pose = { ...home, y: from };
      turn = -180;
      show();
      run(420, (p) => lay(out(p), Math.min(1, p * 1.4)));
      const come = () => {
        if (freed || mode !== "open") return;
        run(900, (p) => { pose = { ...home, y: mix(from, home.y, over(p)) }; turn = -180 * (1 - out(p)); }, () => { pose = home; turn = 0; arrived = true; }, { name: "come" });
        run(900, (p) => { shine = p; }, () => { shine = 0; }, { wait: 710 });
        showHow(shows, 1060);
      };
      // An empty card is nothing to see, but nobody waits long for a picture.
      const pictures = [...body.querySelectorAll("img")].map((image) => image.decode().catch(() => {}));
      void Promise.race([Promise.all(pictures), new Promise((done) => setTimeout(done, 700))]).then(come);
    },
    close(done) {
      if (mode !== "open") return;
      mode = "closed";
      jobs = [];
      showHow(0, 0);
      const y = pose.y, low = window.innerHeight + card.height * pose.s;
      run(still ? 1 : 260, (p) => { lay(1 - p * p, 1 - p); pose = { ...pose, y: mix(y, low, p * p) }; }, done);
    },
    go() {
      if (mode === "going" || mode === "landing" || mode === "closed") return;
      const from = light;
      mode = "going";
      drop("counts");
      showHow(0, 0);
      ask.style.opacity = "0";
      level();
      press(true);
      // Nobody has to sign: the lights go on for them as well, while the page comes.
      if (from < 1) run(450, (p) => { light = Math.max(light, mix(from, 1, p)); });
    },
    land(stand, done) {
      if (mode === "landing" || mode === "closed") return;
      mode = "landing";
      press(false);
      if (!stand?.offsetWidth || still) return run(220, (p) => { lay(still ? 1 : 1 - p, 1 - p); root.style.opacity = String(1 - p); }, done);
      // Somebody quick is here before the card has come all the way up.
      drop("come");
      const from = pose, spun = turn;
      run(430, (p) => lay(1 - p * p, 1 - p));
      run(1050, (p) => {
        const now = flight(from, poseIn(stand.getBoundingClientRect()), p);
        pose = now;
        turn = now.turn + spun * (1 - p);
        // Too small to read where it is going.
        label.style.opacity = String(Math.max(0, 1 - p * 2.5));
      }, () => {
        turn = 0;
        run(480, (p) => {
          const to = poseIn(stand.getBoundingClientRect());
          pose = { ...to, y: to.y - Math.abs(Math.sin(p * Math.PI * 1.5)) * 7 * (1 - p) ** 2 };
        }, done);
      });
    },
    ink: () => marks,
    free() {
      freed = true;
      cancelAnimationFrame(frame);
      resized.disconnect();
      heard.abort();
    },
  };
}
