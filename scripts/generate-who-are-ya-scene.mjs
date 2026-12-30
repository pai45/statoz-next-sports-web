/**
 * Draws the ground behind Who Are Ya: a dressing room at night. A faceless
 * portrait hangs over every locker, and the one lit locker in the middle is
 * where the mystery card stands. One room, with each sport's own kit in it.
 *
 *   node scripts/generate-who-are-ya-scene.mjs
 *
 * The lit locker is centred and open from top to bench, so the card stands in
 * it at any screen size and wherever the layout puts it.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const out = resolve(dirname(fileURLToPath(import.meta.url)), "../public/assets/backgrounds/who-are-ya");
const W = 1600;
const H = 1000;
const mid = W / 2;

const ink = "#070b14";
const n = (value) => Number(value.toFixed(1));
const poly = (points, fill, more = "") => `<path d="M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}Z" fill="${fill}"${more}/>`;
const box = (x, y, w, h, fill, more = "") => `<path d="M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}Z" fill="${fill}"${more}/>`;
const path = (d, fill, more = "") => `<path d="${d}" fill="${fill}"${more}/>`;
const stroke = (d, colour, width, more = "") => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}"${more}/>`;
const at = (x, y, scale, body, more = "") => `<g transform="translate(${n(x)} ${n(y)}) scale(${scale})"${more}>${body}</g>`;

/* ---- The people over the lockers --------------------------------------------- */

const head = `<path d="M-17-52c0-15 7-23 17-23s17 8 17 23c0 13-7 25-17 25s-17-12-17-25Z"/><path d="M-8-32h16v16l24 9c9 4 13 12 13 22v5h-90v-5c0-10 4-18 13-22l24-9Z"/>`;
const hair = {
  crop: `<path d="M-19-54c-2-17 6-26 19-26s21 9 19 26l-4-9c-9 3-21 3-30 0Z"/>`,
  curls: `<path d="M0-90c9 0 13 4 16 8 8 2 11 10 9 17 3 7 0 14-6 17l-4-13H-15l-4 13c-6-3-9-10-6-17-2-7 1-15 9-17 3-4 7-8 16-8Z"/>`,
  bun: `<circle cy="-86" r="9"/><path d="M-19-52c-2-17 6-27 19-27s21 10 19 27l-5-11h-28Z"/>`,
  long: `<path d="M0-82c15 0 23 11 23 29 0 13 3 21 5 28l-14 3-2-34h-24l-2 34-14-3c2-7 5-15 5-28 0-18 8-29 23-29Z"/>`,
  spikes: `<path d="M-19-54l-3-17 8 3 0-14 9 7 6-13 7 12 10-7-1 13 7-2-5 18-6-8h-26Z"/>`,
  beard: `<path d="M-18-55c-1-16 6-24 18-24s19 8 18 24l-5-8h-26Z"/><path d="M-18-49l5 7h26l5-7c1 16-6 27-18 27s-19-11-18-27Z"/>`,
  cap: `<path d="M-21-58c0-15 8-25 21-25s20 9 21 21l14 4c1 4-1 6-5 6h-51Z"/>`,
  helmet: `<path d="M-24-48c-3-24 6-39 24-39s26 13 25 30l12 5-1 6h-24l-2 20h-6l-1-23h-19l-2 14Z"/>`,
  band: `<path d="M-19-56c-1-16 7-25 19-25s20 9 19 25Z"/><path d="M-19-63h38v7h-38Z" fill="#5cdfff" opacity=".5"/>`,
  braids: `<path d="M-20-54c-1-18 7-27 20-27s21 9 20 27l3 26h-6l-3-30h-28l-3 30h-6Z"/>`,
};

/** A photo frame with the StatOz cut corners and nobody's face in it. */
function portrait(x, y, who) {
  return at(
    x,
    y,
    1,
    poly([[-46, -54], [58, -54], [58, 48], [46, 60], [-58, 60], [-58, -42]], "url(#frame)") +
      poly([[-44, -51], [55, -51], [55, 47], [45, 57], [-55, 57], [-55, -41]], "url(#photo)") +
      `<g clip-path="url(#inframe)"><g transform="translate(0 48) scale(1)" fill="${ink}">${head}${hair[who]}</g></g>` +
      poly([[-44, -51], [6, -51], [-55, 40], [-55, -41]], "#eaf6ff", ' opacity=".05"'),
  );
}

/* ---- Kit --------------------------------------------------------------------- */

const shirtShape = "M-27 0c8 13 46 13 54 0l27 8 38 42-26 27-14-13 2 126c-34 6-74 6-108 0l2-126-14 13-26-27 38-42Z";
const longShape = "M-27 0c8 11 46 11 54 0l27 8c17 13 24 40 30 112l-24 5-9-60 3 125c-34 6-74 6-108 0l3-125-9 60-24-5c6-72 13-99 30-112Z";
const vestShape = "M-38-2c2 32-6 50-20 60v132c36 6 80 6 116 0v-132c-14-10-22-28-20-60l-18 0c-3 34-37 34-40 0Z";
const hanger = stroke("M0-12c0-9 11-7 11-15 0-7-11-9-13-1M0-12l-46 20h92Z", "#7f93b0", 3.4, ' stroke-linejoin="round" stroke-linecap="round" opacity=".8"');

const marks = {
  plain: () => "",
  stripes: (c) => [-44, -14, 16, 46].map((x) => box(x - 7, -4, 14, 210, c)).join(""),
  hoops: (c) => [34, 82, 130].map((y) => box(-100, y, 200, 24, c)).join(""),
  sash: (c) => poly([[-70, 20], [-46, 0], [74, 150], [58, 190]], c),
  halves: (c) => box(0, -4, 110, 210, c),
  band: (c) => box(-100, 66, 200, 34, c),
  sleeves: (c) => [-1, 1].map((side) => poly([[44, -10], [52, 64], [64, 132], [130, 132], [130, -10]].map(([x, y]) => [x * side, y]), c)).join(""),
  sides: (c) => path("M-52 60c14 40 14 88-2 130l-6-60v-70ZM52 60c-14 40-14 88 2 130l6-60v-70Z", c),
};

/** A shirt on its hanger, lit from above and folded down one side. */
function shirt(cut, base, mark, second, trim) {
  const shape = { shirt: shirtShape, long: longShape, vest: vestShape }[cut];
  const edge =
    cut === "vest"
      ? stroke("M-20-2c3 34 37 34 40 0M-38-2c2 32-6 50-20 60M38-2c-2 32 6 50 20 60", trim, 5)
      : stroke("M-27 0c8 13 46 13 54 0", trim, 6) + (cut === "long" ? stroke("M0 9v34", trim, 4) : stroke("M-90 52l24 23M90 52l-24 23", trim, 4));
  return `${hanger}<g clip-path="url(#${cut})">${path(shape, base)}${marks[mark](second)}${path("M14 0h100v200h-100c12-60 14-130 0-200Z", ink, ' opacity=".26"')}${path("M-34 70c6 40 4 84-2 122h10c6-40 6-84-8-122ZM30 96c-8 34-8 66-2 96h8c-4-34-4-64-6-96Z", ink, ' opacity=".22"')}${box(-110, -6, 220, 60, "url(#lit)")}</g>${edge}`;
}

const football = `<circle r="30" fill="#c9d6e6"/><path d="M0-13l12 9-5 14h-14l-5-14ZM0-30l10 5-10 7-10-7ZM29-9l-1 12-9-6 3-11ZM-29-9l1 12 9-6-3-11ZM17 25l-10 4 0-11 9-4ZM-17 25l10 4 0-11-9-4Z" fill="#1b2740"/><path d="M8-29a30 30 0 0 1-2 59 34 34 0 0 0 2-59Z" fill="${ink}" opacity=".35"/>`;
const basketball = `<circle r="30" fill="#c96a24"/><path d="M-30 0h60M0-30v60M-21-21c13 12 13 30 0 42M21-21c-13 12-13 30 0 42" fill="none" stroke="#2a1410" stroke-width="3"/><path d="M8-29a30 30 0 0 1-2 59 34 34 0 0 0 2-59Z" fill="${ink}" opacity=".35"/>`;
const cricketBall = `<circle r="17" fill="#a3322f"/><path d="M-7-15c7 9 7 21 0 30M-1-17c7 10 7 24 0 34" fill="none" stroke="#e9d9cf" stroke-width="1.8" stroke-dasharray="3 2.4"/>`;
const cricketHelmet = `<path d="M-34 14c-4-34 12-50 36-50 25 0 38 18 36 42l12 5-1 7h-34l-3-6Z" fill="#23558a"/><path d="M-34 14c-4-34 12-50 36-50l-4 54Z" fill="#fff" opacity=".1"/><path d="M14 12h32M14 22h30M16 32h24M24 10v24M36 10v24" stroke="#9fb2ca" stroke-width="3" fill="none"/>`;
const boot = (c) => `<path d="M-34 0c-3-9-3-19 0-28 6 5 14 5 20-1 5 8 13 13 27 15 11 2 17 6 17 14Z" fill="${c}"/><path d="M-34 0h64c1 4-2 6-6 6h-54c-3 0-5-3-4-6Z" fill="#dbe5f0"/><path d="M-30 6h7l-1 6h-5ZM-18 6h7l-1 6h-5ZM4 6h7l-1 6h-5ZM16 6h7l-1 6h-5Z" fill="#7f93b0"/><path d="M-12-22l8-6M-5-17l8-6M3-13l7-6" stroke="#eaf0f7" stroke-width="2.4"/><path d="M-26-6c12-2 18-6 24-12" stroke="#fff" stroke-width="3" fill="none" opacity=".45"/>`;
const boots = (c) => at(-10, -5, 0.94, boot(c), ' opacity=".62"') + at(12, 0, 1, boot(c));
const hightop = (c) => `<path d="M-32-4c-3-18-3-38 1-54h23c2 18 6 28 15 34 13 6 23 8 23 20Z" fill="${c}"/><path d="M-34-6h65c2 6 1 10-2 11h-61c-3-2-3-7-2-11Z" fill="#dbe5f0"/><path d="M-10-44l11-3M-8-35l12-4M-4-27l12-5" stroke="#eaf0f7" stroke-width="2.8"/><path d="M-29-52h22v7h-22Z" fill="#fff" opacity=".35"/><circle cx="-20" cy="-30" r="5" fill="#fff" opacity=".35"/>`;
const hightops = (c) => at(-14, -4, 0.94, hightop(c), ' opacity=".62"') + at(12, 0, 1, hightop(c));
const bat = `<path d="M-13-120c0-6 26-6 26 0l3 118c-8 9-24 9-32 0Z" fill="#c69c62"/><path d="M0-124v128c8 0 14-3 16-6l-3-118c0-3-6-4-13-4Z" fill="${ink}" opacity=".22"/><path d="M-5-124v-52c0-6 10-6 10 0v52Z" fill="#27406a"/><path d="M-12-96h24v26h-24Z" fill="#a3322f" opacity=".8"/>`;
const pads = `<path d="M-24 0v-92c0-16 40-16 40 0v92Z" fill="#c9d6e6"/><path d="M-14 0v-94M-4 0v-98M6 0v-96" stroke="#7f93b0" stroke-width="3"/><path d="M-26-58h44v14h-44Z" fill="#dbe5f0"/>`;
const bag = (c) => `<path d="M-26-54c2-34 50-34 52 0" fill="none" stroke="#50648a" stroke-width="5"/><path d="M-70 0c-7-20-6-42 6-56h128c12 14 13 36 6 56Z" fill="${c}"/><path d="M-70 0c-7-20-6-42 6-56h16c-9 16-10 36-5 56ZM70 0c7-20 6-42-6-56h-16c9 16 10 36 5 56Z" fill="${ink}" opacity=".34"/><path d="M-64-56h128c2 3 4 5 5 8h-138c1-3 3-5 5-8Z" fill="#fff" opacity=".16"/><path d="M-30-56h9v56h-9ZM21-56h9v56h-9Z" fill="#dbe5f0" opacity=".5"/><path d="M-14-34h28v20h-28Z" fill="${ink}" opacity=".25"/><path d="M-70 0c-1-3-2-6-3-9h146c-1 3-2 6-3 9Z" fill="${ink}" opacity=".3"/>`;
const bottle = `<path d="M-9 0v-40l4-7v-9h10v9l4 7v40Z" fill="#5cdfff" opacity=".55"/><path d="M-6-62h12v7h-12Z" fill="#dbe5f0"/>`;
const towel = `<path d="M-34 6v-10c0-5 3-7 7-7h54c4 0 7 2 7 7v10Z" fill="#8fa3bb"/><path d="M-36-9v-10c0-5 3-7 7-7h56c4 0 7 2 7 7v10Z" fill="#b9c8da"/><path d="M-16-26v32M-9-26v32" stroke="#2d6f8c" stroke-width="3"/><path d="M14-26h14c4 0 7 2 7 7v10h1v15h-22Z" fill="${ink}" opacity=".18"/>`;
const gloves = (c) => `<path d="M-30 4v-28c0-5 7-5 7 0v-9c0-5 8-5 8 0v-3c0-5 8-5 8 0v6c0-5 7-5 7 0v20l6-6c5-2 7 3 4 7l-9 13Z" fill="${c}"/><path d="M-30 4h31v9h-31Z" fill="#dbe5f0"/>`;

const kit = {
  football: {
    cut: "shirt",
    shirts: [
      ["#1d6f86", "stripes", "#123a52", "#bcd7e6"], ["#8a2b38", "plain", "", "#e3c9b0"], ["#274b93", "sash", "#c9d6e6", "#c9d6e6"], ["#a9b8cb", "band", "#24406f", "#24406f"],
      ["#1e6a55", "hoops", "#b9cbd8", "#b9cbd8"], ["#24406f", "stripes", "#8a2b38", "#d8b45c"], ["#b08a35", "sleeves", "#1b2f57", "#1b2f57"], ["#8a2b38", "halves", "#1f3c78", "#c9d6e6"],
    ],
    people: ["curls", "crop", "bun", "spikes", "beard", "long", "crop", "curls"],
    shelf: [football, at(0, 23, 1, towel), at(6, 26, 1, gloves("#b08a35")), football, at(4, 19, 0.95, boots("#8a2b38")), football, at(0, 23, 1, towel), at(6, 26, 1, gloves("#1d6f86"))],
    floor: [boots("#1d6f86"), boots("#b08a35"), boots("#a9b8cb"), boots("#8a2b38"), boots("#1e6a55"), boots("#a9b8cb"), boots("#1d6f86"), boots("#b08a35")],
    front: (x) => (x < mid ? at(0, 0, 2.5, football) : at(0, 62, 1.7, bag("#1f3c78"))),
  },
  cricket: {
    cut: "long",
    shirts: [
      ["#274b93", "sleeves", "#c9742c", "#c9d6e6"], ["#b08a35", "plain", "", "#24406f"], ["#1e6a55", "band", "#b08a35", "#d8b45c"], ["#1d5f9c", "sides", "#c9742c", "#c9d6e6"],
      ["#8a2b38", "sleeves", "#1a1f33", "#d8b45c"], ["#a9b8cb", "sides", "#8fa3bb", "#24406f"], ["#5a3a86", "band", "#b08a35", "#d8b45c"], ["#1d6f86", "sleeves", "#123a52", "#bcd7e6"],
    ],
    people: ["helmet", "cap", "beard", "crop", "cap", "helmet", "crop", "beard"],
    shelf: [at(0, 6, 0.95, cricketHelmet), at(0, 14, 1, cricketBall), at(0, 23, 1, towel), at(0, 6, 0.95, cricketHelmet), at(6, 26, 1, gloves("#a9b8cb")), at(0, 6, 0.95, cricketHelmet), at(0, 14, 1, cricketBall), at(0, 23, 1, towel)],
    floor: [bag("#24406f"), boots("#a9b8cb"), boots("#1d5f9c"), boots("#a9b8cb"), boots("#a9b8cb"), boots("#8a2b38"), boots("#a9b8cb"), bag("#5a3a86")].map((item, index) => (index % 7 ? item : at(0, 0, 0.7, item))),
    lean: (index) => (index % 2 ? "" : at(66, 634, 1.05, `<g transform="rotate(9)">${bat}</g>`)),
    front: (x) => (x < mid ? at(-10, 62, 1.7, bag("#274b93")) : at(0, 62, 1.5, pads + at(46, 0, 1, pads))),
  },
  basketball: {
    cut: "vest",
    shirts: [
      ["#5a3a86", "sides", "#b08a35", "#d8b45c"], ["#1e6a55", "plain", "", "#c9d6e6"], ["#274b93", "sides", "#b08a35", "#d8b45c"], ["#8a2b38", "band", "#1a1f33", "#c9d6e6"],
      ["#a9b8cb", "sides", "#1d5f9c", "#1d5f9c"], ["#1d5f9c", "band", "#c9742c", "#c9d6e6"], ["#c9742c", "sides", "#3b2457", "#3b2457"], ["#1a2747", "sides", "#8a2b38", "#a9b8cb"],
    ],
    people: ["band", "curls", "crop", "beard", "braids", "band", "beard", "curls"],
    shelf: [basketball, at(0, 23, 1, towel), basketball, at(4, 26, 0.75, hightops("#1d5f9c")), basketball, at(0, 23, 1, towel), at(4, 26, 0.75, hightops("#8a2b38")), basketball],
    floor: [hightops("#5a3a86"), hightops("#a9b8cb"), hightops("#274b93"), hightops("#8a2b38"), hightops("#1d5f9c"), hightops("#a9b8cb"), hightops("#c9742c"), hightops("#1a2747")].map((item) => at(0, 2, 0.8, item)),
    front: (x) => (x < mid ? at(0, -6, 2.7, basketball) : at(0, 62, 1.7, bag("#5a3a86"))),
  },
};

/* ---- The room ------------------------------------------------------------------ */

const top = 78;
const seat = 640;
const lockerWidth = 206;
const openHalf = 132;
/** Left edges of the four lockers on each side, from the far left. */
const edges = [4, 3, 2, 1].map((step) => mid - openHalf - step * lockerWidth).concat([0, 1, 2, 3].map((step) => mid + openHalf + step * lockerWidth));

function locker(x, index, own) {
  const w = lockerWidth;
  const left = x + 9;
  const right = x + w - 9;
  const middle = x + w / 2;
  // Seen from the middle of the room, so the wall nearer the middle hides and the far one shows.
  const lean = x < mid ? -1 : 1;
  const depth = 15;
  const inner = lean < 0 ? [left, right - depth] : [left + depth, right];
  const wall = lean < 0 ? [[right, 214], [right - depth, 226], [right - depth, seat - 14], [right, seat]] : [[left, 214], [left + depth, 226], [left + depth, seat - 14], [left, seat]];
  return [
    // The panel with the portrait on it.
    box(x + 3, top, w - 6, 130, "url(#panel)"),
    portrait(middle, top + 63, own.people[index]),
    // The open part.
    box(left, 214, w - 18, seat - 214, "#0a101e"),
    box(inner[0], 226, inner[1] - inner[0], seat - 226, "url(#back)"),
    poly(wall, lean < 0 ? "#22304c" : "#22304c"),
    Array.from({ length: 5 }, (_, line) => box(middle - 40, 340 + line * 9, 80, 3, ink, ' opacity=".35"')).join(""),
    box(left, 214, w - 18, 4, "#5cdfff", ' opacity=".7"'),
    poly([[left, 218], [right, 218], [right - 26, 420], [left + 26, 420]], "url(#cool)"),
    at(middle, 274, 0.94, own.shelf[index]),
    box(left, 304, w - 18, 7, "#3a4c6b"),
    box(left, 311, w - 18, 12, ink, ' opacity=".5"'),
    stroke(`M${left} 336H${right}`, "#50648a", 4),
    at(middle, 366, 0.93, shirt(own.cut, ...own.shirts[index])),
    at(middle - (own.lean ? 14 : 0), seat - 8, 0.78, index % 3 === 1 ? bag(own.shirts[index][0]) : index % 3 === 2 ? at(-34, 0, 1.05, towel) + at(34, 4, 0.95, bottle) : at(0, 0, 1.05, towel)),
    own.lean ? at(middle, 0, 1, own.lean(index)) : "",
    // The post between two lockers.
    box(x - 6, top - 6, 12, seat - top + 6, "url(#post)"),
    box(x + w - 6, top - 6, 12, seat - top + 6, "url(#post)"),
  ].join("");
}

function scene(own) {
  const l = mid - openHalf;
  const r = mid + openHalf;
  const horizon = 430;
  const floor = 742;
  const tiles = Array.from({ length: 25 }, (_, index) => {
    const x = mid + (index - 12) * 150;
    const from = mid + ((x - mid) * (floor - horizon)) / (H - horizon);
    return `M${n(from)} ${floor}L${n(x)} ${H}`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>
<linearGradient id="wall" x2="0" y2="1"><stop stop-color="#0d111a"/><stop offset="1" stop-color="#141f38"/></linearGradient>
<linearGradient id="panel" x2="0" y2="1"><stop stop-color="#131c31"/><stop offset="1" stop-color="#1b2740"/></linearGradient>
<linearGradient id="post" x2="1" y2="0"><stop stop-color="#3a4c6b"/><stop offset=".35" stop-color="#273551"/><stop offset="1" stop-color="#141d32"/></linearGradient>
<linearGradient id="back" x2="0" y2="1"><stop stop-color="#1c3350"/><stop offset=".5" stop-color="#121e36"/><stop offset="1" stop-color="#0c1324"/></linearGradient>
<linearGradient id="frame" x2="1" y2="1"><stop stop-color="#7f93b0"/><stop offset=".5" stop-color="#33456a"/><stop offset="1" stop-color="#5cdfff"/></linearGradient>
<linearGradient id="photo" x2="0" y2="1"><stop stop-color="#2d6f8c"/><stop offset="1" stop-color="#17304f"/></linearGradient>
<linearGradient id="cool" x2="0" y2="1"><stop stop-color="#5cdfff" stop-opacity=".3"/><stop offset="1" stop-color="#5cdfff" stop-opacity="0"/></linearGradient>
<linearGradient id="lit" x2="0" y2="1"><stop stop-color="#dff6ff" stop-opacity=".3"/><stop offset="1" stop-color="#dff6ff" stop-opacity="0"/></linearGradient>
<linearGradient id="warmback" x2="0" y2="1"><stop stop-color="#6a3a1a"/><stop offset=".4" stop-color="#2f2530"/><stop offset="1" stop-color="#141a2c"/></linearGradient>
<linearGradient id="side" x2="0" y2="1"><stop stop-color="#b8682a"/><stop offset=".5" stop-color="#49323a"/><stop offset="1" stop-color="#22253a"/></linearGradient>
<linearGradient id="beam" x2="0" y2="1"><stop stop-color="#ffe2bd" stop-opacity=".72"/><stop offset=".55" stop-color="#ff9a2e" stop-opacity=".2"/><stop offset="1" stop-color="#ff8904" stop-opacity="0"/></linearGradient>
<linearGradient id="bench" x2="1" y2="0"><stop stop-color="#1b2740"/><stop offset=".34" stop-color="#33435f"/><stop offset=".5" stop-color="#d98a3c"/><stop offset=".66" stop-color="#33435f"/><stop offset="1" stop-color="#1b2740"/></linearGradient>
<linearGradient id="front" x2="1" y2="0"><stop stop-color="#111a2d"/><stop offset=".36" stop-color="#1d2a45"/><stop offset=".5" stop-color="#6e4422"/><stop offset=".64" stop-color="#1d2a45"/><stop offset="1" stop-color="#111a2d"/></linearGradient>
<linearGradient id="floor" x2="0" y2="1"><stop stop-color="#1a2946"/><stop offset="1" stop-color="#0d1424"/></linearGradient>
<radialGradient id="pool"><stop stop-color="#ff9a2e" stop-opacity=".55"/><stop offset="1" stop-color="#ff8904" stop-opacity="0"/></radialGradient>
<radialGradient id="dim" gradientUnits="userSpaceOnUse" cx="${mid}" cy="430" r="900" gradientTransform="matrix(1 0 0 .8 0 86)"><stop offset=".2" stop-color="${ink}" stop-opacity="0"/><stop offset=".62" stop-color="${ink}" stop-opacity=".34"/><stop offset="1" stop-color="${ink}" stop-opacity=".78"/></radialGradient>
<clipPath id="inframe"><path d="M-44-51h99v98l-10 10h-100v-98Z"/></clipPath>
<clipPath id="shirt"><path d="${shirtShape}"/></clipPath><clipPath id="long"><path d="${longShape}"/></clipPath><clipPath id="vest"><path d="${vestShape}"/></clipPath>
</defs>
${box(0, 0, W, H, "url(#wall)")}
${box(0, top - 18, W, 14, "#22304c")}${box(0, top - 6, W, 4, "#0a101e")}
${edges.map((x, index) => locker(x, index, own)).join("\n")}
${/* Everyone else is in the half dark. */ ""}
${box(0, 0, W, seat, ink, ' opacity=".2"')}
${/* The lit locker. */ ""}
${box(l, top - 6, openHalf * 2, seat - top + 6, "url(#warmback)")}
${Array.from({ length: 6 }, (_, index) => box(l + 30 + index * ((openHalf * 2 - 60) / 6), top + 20, 2.5, seat - top - 40, ink, ' opacity=".2"')).join("")}
${poly([[l, top - 6], [l + 28, top + 18], [l + 28, seat - 22], [l, seat]], "url(#side)")}
${poly([[r, top - 6], [r - 28, top + 18], [r - 28, seat - 22], [r, seat]], "url(#side)")}
${poly([[l, top - 6], [r, top - 6], [r - 28, top + 18], [l + 28, top + 18]], "#2b1c17")}
${poly([[mid - 66, top + 2], [mid + 66, top + 2], [mid + 54, top + 13], [mid - 54, top + 13]], "#ffe9cc")}
${poly([[mid - 58, top + 12], [mid + 58, top + 12], [r - 12, seat], [l + 12, seat]], "url(#beam)")}
${poly([[l - 7, top - 12], [r + 7, top - 12], [r + 7, seat], [r, seat], [r, top - 5], [l, top - 5], [l, seat], [l - 7, seat]], "#ff8904")}
${poly([[l - 7, top - 12], [r + 7, top - 12], [r + 7, top - 9], [l - 4, top - 9], [l - 4, seat], [l - 7, seat]], "#ffd9a8")}
${/* The bench runs the width of the room; under it, the shoes. */ ""}
${box(0, seat + 40, W, floor - seat - 40, "#080d19")}
${box(0, floor, W, H - floor, "url(#floor)")}
${stroke(tiles, "#33456a", 2, ' opacity=".5"')}
${stroke([floor + 34, floor + 88, floor + 170].map((y) => `M0 ${y}H${W}`).join(""), "#33456a", 2, ' opacity=".5"')}
${box(0, floor, W, 3, "#33456a")}
<ellipse cx="${mid}" cy="${floor + 70}" rx="430" ry="120" fill="url(#pool)"/>
${edges.map((x, index) => at(x + lockerWidth / 2, floor + 14, 0.95, `<ellipse cx="-2" cy="9" rx="62" ry="8" fill="${ink}" opacity=".5"/>${own.floor[index]}`)).join("")}
${poly([[0, seat - 4], [W, seat - 4], [W, seat + 18], [0, seat + 18]], "url(#bench)")}
${box(0, seat + 18, W, 26, "url(#front)")}${box(0, seat + 44, W, 10, ink, ' opacity=".6"')}
${box(0, 0, W, H, "url(#dim)")}
${at(150, 868, 1, `<ellipse cx="0" cy="72" rx="120" ry="16" fill="${ink}" opacity=".6"/>${own.front(0)}`, ' opacity=".7"')}
${at(1430, 868, 1, `<ellipse cx="0" cy="64" rx="150" ry="16" fill="${ink}" opacity=".6"/>${own.front(W)}`, ' opacity=".7"')}
</svg>
`.replace(/\n+/g, "");
}

mkdirSync(out, { recursive: true });
for (const [sport, own] of Object.entries(kit)) {
  const svg = scene(own);
  writeFileSync(resolve(out, `${sport}.svg`), svg);
  console.log(sport, `${Math.round(svg.length / 1024)} KB`);
}
