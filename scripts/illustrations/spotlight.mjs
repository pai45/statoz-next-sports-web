/**
 * The set the player stands on, in the Shop and on their own profile: a
 * lighting truss their banner hangs from, and the round plinth under them. Two
 * sheets, so the banner hangs between them. `wide` is drawn for a 640 banner,
 * `phone` for a 340 one; both are wider than any screen that shows them and
 * fade out at the ends. The close one has its light on a third sheet.
 */
const n = (value) => +value.toFixed(1);

function rig({ w, h, from, to, y, deep, straps, hem, lamps, k }) {
  let lattice = "";
  for (let x = from; x < to - 1; x += deep * 1.5) lattice += `M${n(x)} ${y + deep}L${n(x + deep * 0.75)} ${y}L${n(Math.min(to, x + deep * 1.5))} ${y + deep}`;
  const tube = (at) => `<rect x="${from}" y="${n(at - 3 * k)}" width="${to - from}" height="${n(6 * k)}" fill="url(#tube)"/>`;
  const lamp = ([x, colour]) => `<g transform="translate(${x} ${y + deep}) scale(${k})"><path d="M-3-4h6V9h-6z" fill="#4a5c85"/><path d="M-13 8h26l-3-6h-20z" fill="#2d3b5e"/><path d="M-14 8h28l5 28h-38z" fill="#1a2440"/><path d="M-14 8h9l-5 28h-9z" fill="#54689a"/><ellipse cy="36" rx="19" ry="5.500" fill="#0a0f1c"/><ellipse cy="36" rx="15" ry="4" fill="${colour}"/><ellipse cy="36" rx="9" ry="2.200" fill="#fff"/></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="tube" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fb4e0"/><stop offset=".4" stop-color="#51659a"/><stop offset="1" stop-color="#18213a"/></linearGradient><linearGradient id="fade" gradientUnits="userSpaceOnUse" x1="${from}" x2="${to}" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".12" stop-color="#fff"/><stop offset=".88" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="m"><rect width="${w}" height="${h}" fill="url(#fade)"/></mask></defs>
<g mask="url(#m)"><path d="${lattice}" fill="none" stroke="#33446e" stroke-width="${n(4 * k)}"/><path d="${lattice}" fill="none" stroke="#7288ba" stroke-width="${n(1.2 * k)}" transform="translate(${-k} ${-k})"/>${tube(y)}${tube(y + deep)}</g>
${straps.map((x) => `<path d="M${x - 3} ${y + deep}h6V${hem}h-6z" fill="#c9d6f2"/><path d="M${x} ${y + deep}h3V${hem}h-3z" fill="#5b6f9f"/><path d="M${x - 7} ${y + deep - 5}h14v11h-14z" fill="#26335a"/>`).join("")}${lamps.map(lamp).join("")}</svg>
`;
}

/** Light from each lamp to the player: its colours, then its shapes. */
const glow = ({ cx, cy, lamps, y }) => `${lamps.map(([x, colour], i) => `<linearGradient id="l${i}" gradientUnits="userSpaceOnUse" x1="${x}" y1="${y}" x2="${n(cx + (x - cx) * 0.3)}" y2="${cy}"><stop offset="0" stop-color="${colour}" stop-opacity=".34"/><stop offset=".5" stop-color="${colour}" stop-opacity=".1"/><stop offset="1" stop-color="${colour}" stop-opacity="0"/></linearGradient>`).join("")}`;
const beams = ({ cx, cy, r, k, lamps, y }) => `${lamps.map(([x], i) => { const aim = cx + (x - cx) * 0.25; return `<path d="M${n(x - 13 * k)} ${y}h${n(26 * k)}L${n(aim + r * 0.62)} ${cy}H${n(aim - r * 0.62)}z" fill="url(#l${i})"/>`; }).join("")}`;

/** The light on its own. It stretches, so it still reaches the lamps when the banner hangs longer than it was drawn. */
const light = (at) => `<svg xmlns="http://www.w3.org/2000/svg" width="${at.w}" height="${at.h}" viewBox="0 0 ${at.w} ${at.h}" preserveAspectRatio="none"><defs>${glow(at)}</defs>${beams(at)}</svg>
`;

function floor(at, lit) {
  const { w, h, cx, cy, r, k } = at;
  const flat = 0.15;
  const high = 20 * k;
  const slab = (rx, at, tall, top) => {
    const rim = `M${n(cx - rx)} ${n(at + tall * 0.45)}a${n(rx)} ${n(rx * flat)} 0 0 0 ${n(2 * rx)} 0`;
    return `<path d="M${n(cx - rx)} ${n(at)}v${n(tall)}a${n(rx)} ${n(rx * flat)} 0 0 0 ${n(2 * rx)} 0v${n(-tall)}z" fill="url(#s)"/><path d="${rim}" fill="none" stroke="#5cdfff" stroke-width="${n(3.2 * k)}"/><path d="${rim}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="${n(k)}"/><ellipse cx="${cx}" cy="${n(at)}" rx="${n(rx)}" ry="${n(rx * flat)}" fill="${top}"/><ellipse cx="${cx}" cy="${n(at)}" rx="${n(rx - 1)}" ry="${n(rx * flat - 1)}" fill="none" stroke="#9fc4ff" stroke-opacity=".6" stroke-width="${n(1.4 * k)}"/>`;
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><radialGradient id="p"><stop offset="0" stop-color="#5cdfff" stop-opacity=".5"/><stop offset=".5" stop-color="#2b7fff" stop-opacity=".2"/><stop offset="1" stop-color="#2b7fff" stop-opacity="0"/></radialGradient><linearGradient id="s" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#0c1224"/><stop offset=".3" stop-color="#33457a"/><stop offset=".55" stop-color="#1c284a"/><stop offset="1" stop-color="#0a0f1e"/></linearGradient><radialGradient id="t" cy=".6"><stop offset="0" stop-color="#8fe9ff"/><stop offset=".35" stop-color="#3a74c4"/><stop offset="1" stop-color="#17213f"/></radialGradient>${lit ? glow(at) : ""}</defs>
${lit ? beams(at) : ""}
<ellipse cx="${cx}" cy="${n(cy + high * 1.6)}" rx="${n(r * 2.3)}" ry="${n(r * flat * 2.6)}" fill="url(#p)"/>${slab(r * 1.32, cy + high, high * 0.9, "#17213f")}${slab(r, cy, high, "url(#t)")}</svg>
`;
}

const wide = [[352, "#5cdfff"], [560, "#dff6ff"], [880, "#e9dcff"], [1088, "#c27aff"]];
const phone = [[257, "#5cdfff"], [543, "#c27aff"]];

const near = { w: 800, h: 300, cx: 400, cy: 236, r: 104, k: 0.74, lamps: phone, y: 50 };

export const spotlight = {
  "rig-wide": rig({ w: 1440, h: 420, from: 270, to: 1170, y: 14, deep: 26, straps: [450, 990], hem: 66, lamps: wide, k: 1 }),
  "floor-wide": floor({ w: 1440, h: 420, cx: 720, cy: 352, r: 150, k: 1, lamps: wide, y: 78 }, true),
  "rig-phone": rig({ w: 800, h: 300, from: 20, to: 780, y: 10, deep: 16, straps: [267, 533], hem: 42, lamps: phone, k: 0.62 }),
  "floor-phone": floor(near, false),
  "light-phone": light(near),
};
