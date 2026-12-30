/**
 * Draws the ground behind Knowledge Arena: a quiz arena at night, seen from its
 * floor. A full crowd, a ring of lamps, and a round stage in the middle with
 * each sport's own floor and kit. One arena, five sports.
 *
 *   node scripts/generate-knowledge-arena-scene.mjs
 *
 * The middle is kept plain: the big screen hangs there, drawn by the page. The
 * lamps' beams are a file of their own, white on nothing, so the page can turn
 * them the colour of the chosen path.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const out = resolve(dirname(fileURLToPath(import.meta.url)), "../public/assets/backgrounds/knowledge-arena");
const W = 1600;
const H = 1000;
const mid = W / 2;

const ink = "#060a13";
const n = (value) => Number(value.toFixed(1));
const poly = (points, fill, more = "") => `<path d="M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}Z" fill="${fill}"${more}/>`;
const line = (points) => `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}`;
const stroke = (d, colour, width, more = "") => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}"${more}/>`;
const at = (x, y, scale, body, more = "") => `<g transform="translate(${n(x)} ${n(y)}) scale(${n(scale)})"${more}>${body}</g>`;

/** The same crowd on every run. */
function dice(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/* ---- The bowl ------------------------------------------------------------------ */

/** The stands wrap round the floor: rows spread from eye level as they come nearer at the sides. */
const eye = 560;
const near = (x) => 1 + 0.95 * ((x - mid) / 860) ** 2;
const row = (height, x) => eye + height * near(x);
const across = Array.from({ length: 33 }, (_, index) => -40 + (index * (W + 80)) / 32);
const band = (top, bottom, fill, more) => poly([...across.map((x) => [x, row(top, x)]), ...[...across].reverse().map((x) => [x, row(bottom, x)])], fill, more);
const rail = (height, colour, width, more) => stroke(line(across.map((x) => [x, row(height, x)])), colour, width, more);

const people = {
  a: `<circle cy="-15" r="7.5"/><path d="M-13 8c0-11 4-15 13-15s13 4 13 15Z"/>`,
  // Arms up.
  b: `<circle cy="-15" r="7.5"/><path d="M-13 8c0-11 4-15 13-15s13 4 13 15ZM-12-4l-7-20 5-2 7 19ZM12-4l7-20-5-2-7 19Z"/>`,
  c: `<circle cy="-15" r="7.5"/><path d="M-13 8c0-11 4-15 13-15s13 4 13 15ZM-9-17c0-12 18-12 18 0l7 1v3h-25Z"/>`,
  d: `<path d="M0-24c7 0 10 5 9 11l2 11H-11l2-11c-1-6 2-11 9-11Z"/><path d="M-13 8c0-11 4-15 13-15s13 4 13 15Z"/>`,
};
const coats = ["#16223a", "#1b2947", "#121c31", "#20304f"];

function crowd(own) {
  const roll = dice(own.seed);
  const rows = [-292, -262, -232, -202, -150, -120, -90, -60, -30];
  const parts = [];
  rows.forEach((height, index) => {
    const tier = index < 4 ? 0 : 1;
    const groups = coats.map(() => []);
    let x = -30 + roll() * 20;
    while (x < W + 30) {
      const size = near(x);
      const aisle = [-560, -300, 300, 560].some((step) => Math.abs(x - mid - step * (tier ? 1 : 0.94)) < 17);
      if (!aisle && roll() > 0.05) {
        const who = roll() < 0.17 ? "b" : roll() < 0.3 ? "c" : roll() < 0.5 ? "d" : "a";
        groups[Math.floor(roll() * coats.length)].push(`<use href="#${who}" transform="translate(${n(x)} ${n(row(height, x) + 8 + roll() * 5)}) scale(${n(size * 0.92)})"/>`);
      }
      x += (25 + roll() * 5) * size;
    }
    parts.push(...groups.map((group, coat) => `<g fill="${coats[(coat + index) % coats.length]}">${group.join("")}</g>`));
    // What the fans of this sport hold up, a few to a row.
    if (index % 2 === 1) {
      for (let hold = 0; hold < 7; hold++) {
        const spot = 40 + (hold + roll() * 0.7) * ((W - 80) / 7);
        if (Math.abs(spot - mid) < 130) continue;
        parts.push(at(spot, row(height, spot) - 16 * near(spot), near(spot) * 0.92, own.holds[Math.floor(roll() * own.holds.length)], ' opacity=".78"'));
      }
    }
  });
  // Phones, lit.
  for (let index = 0; index < 34; index++) {
    const x = roll() * W;
    const height = rows[Math.floor(roll() * rows.length)];
    parts.push(`<circle cx="${n(x)}" cy="${n(row(height, x) - 6)}" r="${n(1.4 + roll() * 1.4)}" fill="#dff6ff" opacity="${n(0.4 + roll() * 0.5)}"/>`);
  }
  return parts.join("");
}

const scarf = (a, b) => `<path d="M-26-10c10-6 18 5 27 0s18-5 26 0v10c-9-5-17 5-26 0s-17 6-27 0Z" fill="${a}"/><path d="M-12-11l7 1v10l-7 1ZM10-12l7-1v10l-7 1Z" fill="${b}"/>`;
const flag = (a, b) => `<path d="M-2 6v-46h3v46Z" fill="#7f93b0"/><path d="M1-40c10-6 17 5 28 0v20c-11 5-18-6-28 0Z" fill="${a}"/><path d="M1-31c10-6 17 5 28 0v5c-11 5-18-6-28 0Z" fill="${b}"/>`;
const card = (text, a) => `<path d="M-13-30h26v24h-26Z" fill="${a}"/><path d="${text === "4" ? "M3-10v-15l-9 10h12" : "M4-24c-8-2-10 4-10 8 0 7 10 7 10 1 0-5-8-5-9 0"}" fill="none" stroke="#0d111a" stroke-width="3"/>`;
const noodle = (a) => `<path d="M-13 0l-4-38h7l4 38ZM7 0l5-38h7l-6 38Z" fill="${a}"/>`;
const chequer = `<path d="M-2 6v-46h3v46Z" fill="#7f93b0"/><path d="M1-40h28v20h-28Z" fill="#dbe5f0"/><path d="M1-40h7v7h-7ZM15-40h7v7h-7ZM8-33h7v6h-7ZM22-33h7v6h-7ZM1-27h7v7h-7ZM15-27h7v7h-7Z" fill="#0d111a"/>`;
const banner = (a) => `<path d="M-32-24h64v18h-64Z" fill="${a}"/><path d="M-24-18h48v2h-48ZM-18-13h36v2h-36Z" fill="#0d111a" opacity=".45"/>`;

/* ---- Kit, on either side of the stage -------------------------------------------- */

const shade = `<path d="M8-29a30 30 0 0 1-2 59 34 34 0 0 0 2-59Z" fill="${ink}" opacity=".35"/><path d="M-22-14a26 26 0 0 1 16-12" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".45"/>`;
const football = `<circle r="30" fill="#c9d6e6"/><path d="M0-13l12 9-5 14h-14l-5-14ZM0-30l10 5-10 7-10-7ZM29-9l-1 12-9-6 3-11ZM-29-9l1 12 9-6-3-11ZM17 25l-10 4 0-11 9-4ZM-17 25l10 4 0-11-9-4Z" fill="#1b2740"/>${shade}`;
const basketball = `<circle r="30" fill="#c96a24"/><path d="M-30 0h60M0-30v60M-21-21c13 12 13 30 0 42M21-21c-13 12-13 30 0 42" fill="none" stroke="#2a1410" stroke-width="3"/>${shade}`;
const cricketBall = `<circle r="30" fill="#a3322f"/><path d="M-9-28c12 16 12 40 0 56M1-30c12 17 12 43 0 60" fill="none" stroke="#e9d9cf" stroke-width="2.6" stroke-dasharray="4 3"/>${shade}`;
const tennisBall = `<circle r="30" fill="#b9cc3a"/><path d="M-24-18c14 6 20 24 13 45M24-18c-14 6-20 24-13 45" fill="none" stroke="#eef3d0" stroke-width="4"/>${shade}`;
const tyre = `<circle r="30" fill="#141a26"/><circle r="29" fill="none" stroke="#33435f" stroke-width="2"/><circle r="22" fill="none" stroke="#d8b45c" stroke-width="3"/><circle r="15" fill="#50648a"/><path d="M0-15v30M-13-7.500l26 15M13-7.500l-26 15" stroke="#141a26" stroke-width="3"/><circle r="4" fill="#dbe5f0"/>${shade}`;
const cup = `<path d="M-15-8h30l3 11h-36Z" fill="#33435f"/><path d="M-4-26h8l4 18H-8Z" fill="#b08a35"/><path d="M-20-72h40c0 26-6 44-20 48-14-4-20-22-20-48Z" fill="#d8a93c"/><path d="M-20-66c-16-2-14 22 4 25M20-66c16-2 14 22-4 25" fill="none" stroke="#d8a93c" stroke-width="5"/><path d="M4-72h16c0 26-6 44-20 48 6-12 6-32 4-48Z" fill="${ink}" opacity=".24"/><path d="M-13-66c0 14 2 24 7 32" stroke="#fff" stroke-width="3.500" stroke-linecap="round" fill="none" opacity=".6"/>`;
const bat = `<g transform="rotate(14)"><path d="M-13-96c0-6 26-6 26 0l3 96c-8 8-24 8-32 0Z" fill="#c69c62"/><path d="M0-100v106c8 0 14-3 16-6l-3-96c0-3-6-4-13-4Z" fill="${ink}" opacity=".22"/><path d="M-5-100v-40c0-6 10-6 10 0v40Z" fill="#27406a"/></g>`;
const racket = `<g transform="rotate(16)"><ellipse cy="-86" rx="30" ry="38" fill="${ink}" opacity=".35"/><path d="M-18-114v56M-9-121v70M0-123v74M9-121v70M18-114v56M-28-100h56M-30-90h60M-30-80h60M-28-70h56" stroke="#c9d6e6" stroke-width="1.300" opacity=".75"/><ellipse cy="-86" rx="30" ry="38" fill="none" stroke="#5cdfff" stroke-width="6"/><path d="M-9-50l6 20h6l6-20" fill="none" stroke="#5cdfff" stroke-width="5"/><path d="M-5-32h10v34h-10Z" fill="#27406a"/></g>`;
const helmet = `<path d="M-34 0c-6-34 8-56 38-56 28 0 40 20 38 44l-4 12Z" fill="#c23b3b"/><path d="M4-40c18-1 34 6 37 20l-3 10H8c-8 0-12-28-4-30Z" fill="${ink}"/><path d="M8-34c12-1 22 3 28 11" stroke="#5cdfff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".8"/><path d="M-30-22c4-16 14-26 28-28" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".45"/><path d="M-36-6h42" stroke="#dbe5f0" stroke-width="4"/>`;

/** A stand with the piece on top, its front lit. */
const plinth = (body, scale) =>
  `<ellipse cy="112" rx="112" ry="17" fill="${ink}" opacity=".6"/>${poly([[-66, 8], [66, 8], [82, 110], [-82, 110]], "url(#stand)")}${poly([[-74, -6], [74, -6], [66, 10], [-66, 10]], "#3a4c6b")}${poly([[-66, 10], [66, 10], [67, 15], [-67, 15]], "#5cdfff", ' opacity=".8"')}${at(0, -6, scale, body)}`;

/* ---- Floors ------------------------------------------------------------------------ */

/** A point on the floor: across and away, from the edge of the stage nearest you (0) to its far edge (1). */
const deck = { cx: mid, cy: 806, rx: 470, ry: 104 };
const spot = (x, y) => [deck.cx + x * deck.rx, deck.cy + y * deck.ry];
const mark = (points, colour, width = 4, more = "") => stroke(line(points.map(([x, y]) => spot(x, y))), colour, width, ` stroke-linejoin="round"${more}`);
const ring = (r, colour, width = 4, x = 0, y = 0) => `<ellipse cx="${n(deck.cx + x * deck.rx)}" cy="${n(deck.cy + y * deck.ry)}" rx="${n(r * deck.rx)}" ry="${n(r * deck.ry)}" fill="none" stroke="${colour}" stroke-width="${width}"/>`;

const sports = {
  football: {
    seed: 11,
    floor: ["#1c5a49", "#113a37"],
    marks: Array.from({ length: 7 }, (_, index) => poly([spot(-1 + index * 0.31, -1), spot(-0.86 + index * 0.31, -1), spot(-0.86 + index * 0.31, 1), spot(-1 + index * 0.31, 1)], "#fff", ' opacity=".05"')).join("") + mark([[0, -1], [0, 1]], "#cfe6e0") + ring(0.42, "#cfe6e0") + ring(0.02, "#cfe6e0", 8),
    left: plinth(at(0, -52, 1.75, football), 1),
    right: plinth(cup, 1.45),
    holds: [scarf("#24648c", "#c9d6e6"), scarf("#8a2b38", "#d8b45c"), flag("#1e6a55", "#c9d6e6"), scarf("#b08a35", "#1b2f57"), banner("#8fa3bb")],
  },
  cricket: {
    seed: 23,
    floor: ["#256046", "#143d34"],
    marks: poly([spot(-0.15, -1), spot(0.15, -1), spot(0.22, 1), spot(-0.22, 1)], "#b99b68", ' opacity=".85"') + mark([[-0.24, -0.62], [0.24, -0.62]], "#e8eef5") + mark([[-0.3, 0.6], [0.3, 0.6]], "#e8eef5", 5) + ring(0.8, "#e8eef5", 3),
    left: plinth(at(0, -52, 1.75, cricketBall), 1),
    right: plinth(at(6, 4, 0.92, bat) + at(-34, -20, 0.66, cricketBall), 1.18),
    holds: [flag("#274b93", "#c9742c"), flag("#1e6a55", "#c9d6e6"), card("4", "#c9d6e6"), card("6", "#d8b45c"), banner("#8fa3bb")],
  },
  basketball: {
    seed: 37,
    floor: ["#8a5a34", "#4b2f24"],
    marks: Array.from({ length: 15 }, (_, index) => mark([[-1 + index * 0.143, -1], [-1 + index * 0.143, 1]], ink, 2, ' opacity=".28"')).join("") + mark([[0, -1], [0, 1]], "#f0dcc4") + ring(0.34, "#f0dcc4") + ring(0.14, "#f0dcc4") + ring(0.6, "#f0dcc4", 4, -1.05) + ring(0.6, "#f0dcc4", 4, 1.05),
    left: plinth(at(0, -52, 1.75, basketball), 1),
    right: plinth(cup, 1.45),
    holds: [noodle("#d8b45c"), noodle("#c9d6e6"), noodle("#c9742c"), banner("#5a3a86"), scarf("#274b93", "#c9d6e6")],
  },
  tennis: {
    seed: 41,
    floor: ["#2a5fa8", "#1a3b72"],
    marks: mark([[-0.72, -1], [-0.72, 1]], "#e8eef5") + mark([[0.72, -1], [0.72, 1]], "#e8eef5") + mark([[-0.72, 0.1], [0.72, 0.1]], "#e8eef5") + mark([[0, 0.1], [0, 1]], "#e8eef5") + mark([[-0.52, -1], [-0.52, 1]], "#e8eef5", 3) + mark([[0.52, -1], [0.52, 1]], "#e8eef5", 3),
    left: plinth(at(0, -52, 1.75, tennisBall), 1),
    right: plinth(at(4, 4, 1, racket), 1.12),
    holds: [flag("#24648c", "#c9d6e6"), flag("#8a2b38", "#c9d6e6"), banner("#8fa3bb"), flag("#b08a35", "#1b2f57")],
  },
  motorsport: {
    seed: 53,
    floor: ["#33405a", "#1c2437"],
    marks: [0, 1].map((step) => Array.from({ length: 24 }, (_, index) => ((index + step) % 2 ? "" : poly([spot(-0.96 + index * 0.08, -0.16 + step * 0.16), spot(-0.88 + index * 0.08, -0.16 + step * 0.16), spot(-0.88 + index * 0.08, step * 0.16), spot(-0.96 + index * 0.08, step * 0.16)], "#dbe5f0", ' opacity=".9"'))).join("")).join("") + mark([[-0.62, 1], [-0.62, 0.42], [-0.18, 0.42], [-0.18, 1]], "#dbe5f0", 5) + mark([[0.18, 1], [0.18, 0.62], [0.62, 0.62], [0.62, 1]], "#dbe5f0", 5),
    left: plinth(at(0, -52, 1.75, tyre), 1),
    right: plinth(at(0, 0, 1.35, helmet), 1.2),
    holds: [chequer, flag("#8a2b38", "#d8b45c"), chequer, flag("#1d6f86", "#c9d6e6"), banner("#8fa3bb")],
  },
};

/* ---- The roof ------------------------------------------------------------------------ */

/** The lamps sit on a ring over the stage, the nearest ones out of the picture. */
const lamps = [-0.98, -0.72, -0.4, 0.4, 0.72, 0.98].map((x) => ({ x: mid + x * 700, y: 34 + 74 * Math.sqrt(1 - x * x) }));

function roof() {
  const arc = (drop, from = -1, to = 1) => Array.from({ length: 37 }, (_, index) => { const x = from + ((to - from) * index) / 36; return [mid + x * 740, 14 + drop + 78 * Math.sqrt(Math.max(0, 1 - x * x))]; });
  const upper = arc(0);
  const lower = arc(26);
  const lattice = upper.map((point, index) => (index < 36 ? `${line([point, lower[index + 1]])}${line([lower[index], upper[index + 1]])}` : "")).join("");
  const beams = [-720, -470, -230, 230, 470, 720].map((x) => stroke(line([[mid + x * 0.36, -10], [mid + x * 1.3, 210]]), "#1a2640", 9)).join("");
  return (
    beams +
    stroke(lattice, "#2b3b5b", 2.5) +
    stroke(line(upper), "#3a4c6b", 6) +
    stroke(line(lower), "#50648a", 6) +
    lamps
      .map(({ x, y }) => {
        const turn = (mid - x) / 24;
        return `<g transform="translate(${n(x)} ${n(y + 24)}) rotate(${n(turn)})"><path d="M-5-14h10v12h-10Z" fill="#50648a"/><path d="M-17-4h34l7 24h-48Z" fill="#22304c"/><path d="M-24 18h48v6h-48Z" fill="#eaf6ff"/><ellipse cy="24" rx="60" ry="26" fill="url(#lamp)"/></g>`;
      })
      .join("")
  );
}

/** Light from the lamps to the stage and out over the stands: white, for the page to colour. */
function beams() {
  const aims = [560, 690, 980, 620, 910, 1040];
  const inner = lamps.map(({ x, y }, index) => poly([[x - 15, y + 44], [x + 15, y + 44], [aims[index] + 105, 860], [aims[index] - 105, 860]], "url(#b)")).join("");
  const wide = [[lamps[0], -120], [lamps[1], 150], [lamps[4], 1450], [lamps[5], 1720]].map(([{ x, y }, aim]) => poly([[x - 13, y + 44], [x + 13, y + 44], [aim + 90, 640], [aim - 90, 640]], "url(#c)")).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><linearGradient id="b" gradientUnits="userSpaceOnUse" x1="0" y1="90" x2="0" y2="860"><stop stop-color="#fff" stop-opacity=".62"/><stop offset=".5" stop-color="#fff" stop-opacity=".17"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><linearGradient id="c" gradientUnits="userSpaceOnUse" x1="0" y1="60" x2="0" y2="640"><stop stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><radialGradient id="p"><stop stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>${wide}${inner}<ellipse cx="${deck.cx}" cy="${deck.cy}" rx="620" ry="170" fill="url(#p)"/><ellipse cx="${deck.cx}" cy="${deck.cy + 9}" rx="${deck.rx + 7}" ry="${deck.ry + 7}" fill="none" stroke="#fff" stroke-width="7"/></svg>`;
}

/* ---- The scene -------------------------------------------------------------------------- */

function scene(own) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>
<linearGradient id="air" x2="0" y2="1"><stop stop-color="#0a0f1b"/><stop offset=".5" stop-color="#15213b"/><stop offset="1" stop-color="#0c1322"/></linearGradient>
<linearGradient id="tier" x2="0" y2="1"><stop stop-color="#1a2846"/><stop offset="1" stop-color="#0e1629"/></linearGradient>
<linearGradient id="board" x2="0" y2="1"><stop stop-color="#1f4c6b"/><stop offset="1" stop-color="#122743"/></linearGradient>
<linearGradient id="ground" gradientUnits="userSpaceOnUse" x1="0" y1="580" x2="0" y2="${H}"><stop stop-color="#1b2946"/><stop offset=".6" stop-color="#111a2e"/><stop offset="1" stop-color="#0b111d"/></linearGradient>
<linearGradient id="deck" x2="0" y2="1"><stop stop-color="${own.floor[1]}"/><stop offset="1" stop-color="${own.floor[0]}"/></linearGradient>
<linearGradient id="rim" x2="1" y2="0"><stop stop-color="#141d32"/><stop offset=".5" stop-color="#3a4c6b"/><stop offset="1" stop-color="#141d32"/></linearGradient>
<linearGradient id="stand" x2="0" y2="1"><stop stop-color="#2b3b5b"/><stop offset="1" stop-color="#111a2d"/></linearGradient>
<radialGradient id="lamp"><stop stop-color="#eaf6ff" stop-opacity=".85"/><stop offset=".4" stop-color="#bfe9ff" stop-opacity=".25"/><stop offset="1" stop-color="#bfe9ff" stop-opacity="0"/></radialGradient>
<radialGradient id="far" gradientUnits="userSpaceOnUse" cx="${mid}" cy="450" r="620"><stop stop-color="#2b466e" stop-opacity=".55"/><stop offset="1" stop-color="#2b466e" stop-opacity="0"/></radialGradient>
<radialGradient id="dim" gradientUnits="userSpaceOnUse" cx="${mid}" cy="520" r="960"><stop offset=".25" stop-color="${ink}" stop-opacity="0"/><stop offset="1" stop-color="${ink}" stop-opacity=".72"/></radialGradient>
<clipPath id="onstage"><ellipse cx="${deck.cx}" cy="${deck.cy}" rx="${deck.rx}" ry="${deck.ry}"/></clipPath>
${Object.entries(people).map(([id, body]) => `<g id="${id}">${body}</g>`).join("")}
</defs>
<path d="M0 0h${W}v${H}h-${W}Z" fill="url(#air)"/>
${band(-326, -176, "url(#tier)")}${band(-168, 8, "url(#tier)")}
<path d="M0 0h${W}v${H}h-${W}Z" fill="url(#far)"/>
${crowd(own)}
${/* The boards round the balcony and the floor. */ ""}
${band(-184, -160, "url(#board)")}${rail(-184, "#5cdfff", 2.5, ' opacity=".8"')}${rail(-160, "#0a101e", 4)}
${stroke(across.slice(1).filter((_, index) => index % 2).map((x) => line([[x - 14, row(-178, x)], [x, row(-172, x)], [x - 14, row(-166, x)]])).join(""), "#5cdfff", 3, ' opacity=".55"')}
${band(-8, 22, "url(#board)")}${rail(-8, "#5cdfff", 3, ' opacity=".9"')}
${stroke(across.slice(1).filter((_, index) => index % 2 === 0).map((x) => line([[x - 26, row(7, x)], [x + 26, row(7, x)]])).join(""), "#5cdfff", 5, ' opacity=".35"')}
${roof()}
${poly([...across.map((x) => [x, row(22, x)]), [W + 40, H], [-40, H]], "url(#ground)")}
${stroke(Array.from({ length: 5 }, (_, index) => `M${n(deck.cx - deck.rx * (1.24 + index * 0.24))} ${deck.cy + 6}a${n(deck.rx * (1.24 + index * 0.24))} ${n(deck.ry * (1.28 + index * 0.34))} 0 1 0 ${n(deck.rx * (2.48 + index * 0.48))} 0a${n(deck.rx * (1.24 + index * 0.24))} ${n(deck.ry * (1.28 + index * 0.34))} 0 1 0 ${n(-deck.rx * (2.48 + index * 0.48))} 0`).join(""), "#33456a", 2, ' opacity=".4"')}
${/* The stage. */ ""}
<ellipse cx="${deck.cx}" cy="${deck.cy + 44}" rx="${deck.rx + 34}" ry="${deck.ry + 22}" fill="${ink}" opacity=".6"/>
<path d="M${deck.cx - deck.rx - 8} ${deck.cy + 8}v26a${deck.rx + 8} ${deck.ry + 8} 0 0 0 ${2 * deck.rx + 16} 0v-26Z" fill="url(#rim)"/>
<ellipse cx="${deck.cx}" cy="${deck.cy + 6}" rx="${deck.rx + 8}" ry="${deck.ry + 8}" fill="#22304c"/>
<ellipse cx="${deck.cx}" cy="${deck.cy}" rx="${deck.rx}" ry="${deck.ry}" fill="url(#deck)"/>
<g clip-path="url(#onstage)"><g opacity=".8">${own.marks}</g></g>
<path d="M0 0h${W}v${H}h-${W}Z" fill="url(#dim)"/>
${at(212, 822, 1, own.left, ' opacity=".9"')}
${at(1388, 822, 1, own.right, ' opacity=".9"')}
</svg>
`.replace(/\n+/g, "");
}

mkdirSync(out, { recursive: true });
for (const [name, svg] of [...Object.entries(sports).map(([sport, own]) => [sport, scene(own)]), ["beams", beams()]]) {
  writeFileSync(resolve(out, `${name}.svg`), svg);
  console.log(name, `${Math.round(svg.length / 1024)} KB`);
}
