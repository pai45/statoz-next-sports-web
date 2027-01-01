/**
 * The frames of levels 5, 10, 15 and 25. They are not sold, so they stay out of
 * the Shop's list and have a cut of their own: steel, floodlights, a captain's
 * armband in navy and gold, and a goal in solid gold.
 */
const ring = "M73 8L167 8L232 73L232 167L167 232L73 232L8 167L8 73zM37 85.1L37 154.9L85.1 203L154.9 203L203 154.9L203 85.1L154.9 37L85.1 37z";
const back = "M71.3 4L168.7 4L236 71.3L236 168.7L168.7 236L71.3 236L4 168.7L4 71.3zM37 85.1L37 154.9L85.1 203L154.9 203L203 154.9L203 85.1L154.9 37L85.1 37z";
/** Each side of the octagon takes the light in its own way. */
const sides = [
  ["M73 8L167 8L154.9 37L85.1 37z", "#fff", 0.36], ["M167 8L232 73L203 85.1L154.9 37z", "#fff", 0.16], ["M232 73L232 167L203 154.9L203 85.1z", "#000", 0.14], ["M232 167L167 232L154.9 203L203 154.9z", "#000", 0.36],
  ["M167 232L73 232L85.1 203L154.9 203z", "#000", 0.46], ["M73 232L8 167L37 154.9L85.1 203z", "#000", 0.26], ["M8 167L8 73L37 85.1L37 154.9z", "#fff", 0.02], ["M8 73L73 8L85.1 37L37 85.1z", "#fff", 0.3],
];
const n = (value) => String(+value.toFixed(2));

/** `count` points along every side of an octagon of radius `r`. */
function along(r, count) {
  const k = Math.tan(Math.PI / 8) * r;
  const corners = [[-k, -r], [k, -r], [r, -k], [r, k], [k, r], [-k, r], [-r, k], [-r, -k]].map(([x, y]) => [120 + x, 120 + y]);
  return corners.flatMap(([x, y], i) => { const [x2, y2] = corners[(i + 1) % 8]; return Array.from({ length: count }, (_, j) => { const t = (j + 0.5) / count; return [x + (x2 - x) * t, y + (y2 - y) * t]; }); });
}
const octagon = (x, y, r) => { const k = r * 0.414; return `M${n(x - k)} ${n(y - r)}H${n(x + k)}L${n(x + r)} ${n(y - k)}V${n(y + k)}L${n(x + k)} ${n(y + r)}H${n(x - k)}L${n(x - r)} ${n(y + k)}V${n(y - k)}z`; };
const slash = (x, y, color, k = 1) => `<path d="M${x} ${y}h${n(9 * k)}l${n(-7 * k)} ${n(13 * k)}h${n(-9 * k)}z" fill="${color}"/>`;

const frame = (id, metal, rim, extra) => `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="528" viewBox="0 0 240 264"><defs><clipPath id="${id}-b"><path d="${ring}" clip-rule="evenodd"/></clipPath><linearGradient id="${id}-m" x1="0" y1="0" x2="1" y2="1">${metal.map((color, i) => `<stop offset="${n(i / (metal.length - 1))}" stop-color="${color}"/>`).join("")}</linearGradient><linearGradient id="${id}-o" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="${rim}"/><stop offset="1" stop-color="#1a1f2e"/></linearGradient></defs>
<path d="${back}" fill="#04070e" fill-rule="evenodd" transform="translate(0 4)"/><path d="${back}" fill="#04070e" fill-rule="evenodd"/>
<g clip-path="url(#${id}-b)"><rect width="240" height="240" fill="url(#${id}-m)"/>${sides.map(([d, fill, opacity]) => `<path d="${d}" fill="${fill}" opacity="${opacity}"/>`).join("")}</g>
<path d="M73 8L167 8L232 73L232 167L167 232L73 232L8 167L8 73z" fill="none" stroke="url(#${id}-o)" stroke-width="2.4"/><path d="M85.1 37L154.9 37L203 85.1L203 154.9L154.9 203L85.1 203L37 154.9L37 85.1z" fill="none" stroke="url(#${id}-o)" stroke-width="2.4"/>${extra}</svg>
`;

const three = [0, 1, 2];
const lamps = along(97.5, 3).map(([x, y]) => [[9.5, "#0c1020"], [8, "#b28bff"], [6.4, "#e9dcff"], [4, "#fff"]].map(([r, fill]) => `<path d="${octagon(x, y, r)}" fill="${fill}"/>`).join("")).join("");
const studs = along(97.5, 2).slice(2).map(([x, y]) => `<path d="${octagon(x, y, 5)}" fill="#7a4b00"/><path d="${octagon(x, y - 1, 3.6)}" fill="#fff6cf"/>`).join("");
const goal = `<path d="M88 2h64l9 9-10 25H89L79 11z" fill="#04070e"/><path d="M90 4h60l8 8-9 22H91l-9-22z" fill="#ffd84a"/><path d="M104 27V14h32v13h10" fill="none" stroke="#3d2600" stroke-width="5"/><path d="M94 27h10" stroke="#3d2600" stroke-width="5"/><path d="${octagon(120, 23, 5)}" fill="#3d2600"/>`;

/** By frame id, as in src/features/profile/data/levels.ts. */
export const levelFrameArt = {
  level_5: frame("steel", ["#eef3fb", "#8fa0bd", "#dfe7f4", "#5c6c8c"], "#dfe8f7", three.map((i) => slash(104 + i * 14, 14, "#2c3a58")).join("") + three.map((i) => slash(104 + i * 14, 215, "#1b2740")).join("")),
  level_10: frame("floodlight", ["#3a4672", "#1c2542", "#2c3763", "#141b33"], "#c9a6ff", lamps),
  level_15: frame("night", ["#10204a", "#16306e", "#0c1838", "#0a1330"], "#fdc700", three.map((i) => slash(102 + i * 15, 12, "#fdc700", 1.1)).join("") + three.map((i) => slash(102 + i * 15, 212, "#fdc700", 1.1)).join("") + `<path d="M12 104h22v32H12zM206 104h22v32h-22z" fill="#fdc700"/><path d="M12 112h22M12 128h22M206 112h22M206 128h22" stroke="#10204a" stroke-width="4"/>`),
  level_25: frame("gate", ["#fff3b8", "#fdc700", "#ffe27a", "#a86a00", "#ffd84a"], "#fff1b0", studs + goal),
};
