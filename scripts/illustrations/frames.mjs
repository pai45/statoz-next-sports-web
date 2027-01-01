/**
 * The frames sold in the Shop: an octagon of bevelled metal in a side's own
 * pattern, with one thing from its sport on it. A captain's plate for football,
 * a ball's seam for cricket, a wing and a flag for racing, a net for
 * basketball, strings and a ball for tennis. No badges: colours only.
 *
 * One file a frame, 240 x 264, named by its id in src/mocks/shop. The hole in
 * the middle is 166 across, where the face goes.
 */
const n = (value) => +value.toFixed(1);
const octagon = (from, to, cut = 0.29) => {
  const c = (to - from) * cut;
  return [[from + c, from], [to - c, from], [to, from + c], [to, to - c], [to - c, to], [from + c, to], [from, to - c], [from, from + c]];
};
const d = (points) => `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}z`;
const outer = octagon(8, 232);
const inner = octagon(37, 203);
const middle = octagon(22.5, 217.5);

/* ---- Patterns, drawn over the whole square and cut to the ring ------------------------------ */

const rect = (x, y, w, h, fill, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${more}/>`;
const path = (shape, fill) => `<path d="${shape}" fill="${fill}"/>`;
const band = (colour, width, points = middle) => `<path d="${d(points)}" fill="none" stroke="${colour}" stroke-width="${width}"/>`;
const stripes = (colours, width, from = 0) => Array.from({ length: Math.ceil((240 - from) / width) + 1 }, (_, i) => rect(n(from + i * width), 0, width + 0.4, 240, colours[i % colours.length])).join("");
const chevrons = (colour, gap, thick, from = -40) => Array.from({ length: Math.ceil(300 / gap) }, (_, i) => path(`M0 ${from + i * gap}L120 ${from + 66 + i * gap}L240 ${from + i * gap}v${thick}L120 ${from + 66 + i * gap + thick}L0 ${from + i * gap + thick}z`, colour)).join("");
const sides = (left, right, width, edge) => rect(0, 0, width, 240, left) + rect(240 - width, 0, width, 240, right) + (edge ? rect(width - 1, 0, 4, 240, edge) + rect(240 - width - 3, 0, 4, 240, edge) : "");
const slants = (colour, width, gap) => Array.from({ length: Math.ceil(520 / gap) }, (_, i) => path(`M${i * gap - 240} 240L${i * gap} 0h${width}L${i * gap - 240 + width} 240z`, colour)).join("");
const chequer = (x, y, w, h, size) => Array.from({ length: Math.round(h / size) }, (_, r) => Array.from({ length: Math.round(w / size) }, (_, c) => rect(x + c * size, y + r * size, size + 0.2, size + 0.2, (r + c) % 2 ? "#0b0f18" : "#f3f6fb")).join("")).join("");
const lozenges = (a, b, w, h) => rect(0, 0, 240, 240, a) + Array.from({ length: Math.ceil(240 / h) + 1 }, (_, r) => Array.from({ length: Math.ceil(240 / w) + 2 }, (_, c) => path(`M${c * w - (r % 2) * (w / 2)} ${r * h - h}l${w / 2} ${h}l-${w / 2} ${h}l-${w / 2}-${h}z`, r % 2 ? b : a)).join("")).join("");

/** Something small set at even steps along each side of the ring. */
const along = (points, step, draw) => points.flatMap(([x, y], i) => {
  const [toX, toY] = points[(i + 1) % 8];
  const length = Math.hypot(toX - x, toY - y);
  const count = Math.floor(length / step);
  return Array.from({ length: count }, (_, j) => { const t = (j + 0.5) / count; return draw(x + (toX - x) * t, y + (toY - y) * t, (toX - x) / length, (toY - y) / length); });
}).join("");

/* ---- What each sport puts on it -------------------------------------------------------------- */

const seam = (colour) => `<path d="${d(middle)}" fill="none" stroke="#0008" stroke-width="3"/>${along(middle, 8, (x, y, u, v) => `<path d="M${n(x - v * 5 - u * 2)} ${n(y + u * 5 - v * 2)}L${n(x + v * 5 + u * 2)} ${n(y - u * 5 + v * 2)}" stroke="${colour}" stroke-width="2.4" stroke-linecap="round"/>`)}`;
const plate = (mark, ground) => `<path d="M88 2h64l8 9-13 25h-54L80 11z" fill="#070b15"/><path d="M90 5h60l6 7-11 21h-50L84 12z" fill="${ground}"/><path d="M90 5h60l6 7H84z" fill="#fff" opacity=".35"/>${[0, 1, 2].map((i) => path(`M103 ${29 - i * 7}l17-8 17 8v4.4l-17-8-17 8z`, mark)).join("")}`;
const wing = (blade, ends) => `<path d="M84 226h12v14H84zM144 226h12v14h-12z" fill="#070b15"/><path d="M40 234h160l6 8-6 8H40l-6-8z" fill="#070b15"/><path d="M43 236.5h154l4 5.500-4 5.500H43l-4-5.500z" fill="${blade}"/><path d="M43 236.500h154l2 3H41z" fill="#fff" opacity=".45"/>${[28, 198].map((x) => `<path d="M${x} 220h14v36l-4 5h-6l-4-5z" fill="#070b15"/><path d="M${x + 2.5} 222.500h9v32l-2.500 4h-4l-2.500-4z" fill="${ends}"/><path d="M${x + 2.5} 222.500h3v32h-3z" fill="#fff" opacity=".4"/>`).join("")}`;
const net = (cord) => {
  const cords = Array.from({ length: 6 }, (_, i) => { const x = 69 + i * 17; return `<path d="M${x} 230l8.500 11 8.500-11M${x + 8.5} 241l-${i < 3 ? 6 : 9} 11M${x + 8.5} 241l${i < 3 ? 9 : 6} 11"/>`; }).join("");
  return `<g fill="none" stroke="#070b15" stroke-width="5" stroke-linejoin="round">${cords}</g><g fill="none" stroke="${cord}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${cords}</g><path d="M70 224h100l5 5-5 5H70l-5-5z" fill="#ff7a1a"/><path d="M70 224h100l3 3H67z" fill="#fff" opacity=".45"/>`;
};
const strings = `<g stroke="#fff" stroke-opacity=".5" stroke-width="1.5">${Array.from({ length: 24 }, (_, i) => `<path d="M${i * 10 + 5} 0V240M0 ${i * 10 + 5}H240"/>`).join("")}</g>${band("#0b0f18", 3, octagon(16, 224))}`;
const ball = `<circle cx="120" cy="232" r="22" fill="#070b15"/><circle cx="120" cy="232" r="18.500" fill="#d8f21c"/><path d="M106 220q14 12 0 25M134 220q-14 12 0 25" fill="none" stroke="#fff" stroke-width="2.600"/><path d="M107 222a18 18 0 0 1 22-7q-14 0-22 7z" fill="#fff" opacity=".7"/>`;

/* ---- The sides ----------------------------------------------------------------------------------- */

const coal = "#14161c";
const white = "#f4f6fa";
const gold = "#f0c75e";

const frames = {
  // Football
  liv: { base: "#c8102e", trim: gold, art: band("#7d0519", 13) + band(gold, 2.6), top: plate(gold, "#8d0a20") },
  ars: { base: "#e20613", trim: "#f7e3b4", art: sides(white, white, 52, "#132257"), top: plate("#fff", "#b3000d") },
  mc: { base: "#6cabdd", trim: "#fff", art: path("M-20 90L150-80l30 30L10 120zM60 260L230 90l30 30L90 290z", "#fff") + path("M-20 122L182-80l8 8L-12 130zM52 252L222 82l8 8L60 260z", "#1c2c5b"), top: plate("#fff", "#1c2c5b") },
  mu: { base: "#d5122a", trim: "#fbe122", art: path("M0 128L120 196L240 128V240H0z", coal) + path("M0 122L120 190L240 122v6L120 196L0 128z", "#fbe122"), top: plate("#fbe122", coal) },
  cfc: { base: "#1f4fd6", trim: "#fff", art: band("#0e2c8c", 15) + band("#fff", 3) + rect(0, 104, 240, 32, "#0e2c8c") + rect(0, 101, 240, 3, "#e5b94f") + rect(0, 136, 240, 3, "#e5b94f"), top: plate("#fff", "#0e2c8c") },
  new: { base: white, trim: "#41b6e6", art: stripes([coal, white], 24, -12), top: plate("#41b6e6", coal) },
  avl: { base: "#7a003c", trim: "#fee505", art: sides("#95bfe5", "#95bfe5", 46, "#fee505"), top: plate("#fee505", "#5a002c") },
  whu: { base: "#7a263a", trim: "#f3d459", art: chevrons("#7fc4ee", 62, 20, -16), top: plate("#f3d459", "#511523") },
  rma: { base: white, trim: "#febe10", art: band("#5b3a9b", 11) + band("#febe10", 3.4), top: plate("#febe10", "#40277a") },
  fcb: { base: "#a50044", trim: "#edbb00", art: stripes(["#a50044", "#0a4a9c"], 20, -10), top: plate("#edbb00", "#0a4a9c") },
  atm: { base: "#cb3524", trim: "#fff", art: stripes(["#cb3524", white], 16, -8) + rect(0, 0, 240, 34, "#272e61"), top: plate("#fff", "#cb3524") },
  sev: { base: white, trim: "#d9182b", art: path("M0 0H240V44L120 92L0 44zM0 240H240V204L120 156L0 204z", "#d9182b") + band(coal, 1.6), top: plate("#fff", coal) },
  rso: { base: "#0067b1", trim: gold, art: stripes([white, "#0067b1"], 26, -7), top: plate(gold, "#00427a") },
  bet: { base: "#00954c", trim: gold, art: stripes(["#00954c", white], 20, -10), top: plate(gold, "#00602f") },
  juv: { base: white, trim: "#d9b24a", art: stripes([coal, white], 16, -8), top: plate("#d9b24a", coal) },
  int: { base: "#0068a8", trim: "#d8b25a", art: stripes([coal, "#0a6fd0"], 20, -10), top: plate("#d8b25a", "#0a2f66") },
  mil: { base: "#d8101f", trim: "#fff", art: stripes(["#e0121f", coal], 20, -10), top: plate("#fff", "#b00511") },
  nap: { base: "#12a0d7", trim: "#fff", art: band("#0a6aa8", 14) + band("#fff", 3.4) + rect(0, 0, 240, 22, "#0a4a86"), top: plate("#fff", "#0a4a86") },
  rom: { base: "#8e1f2f", trim: "#f0bc42", art: chevrons("#f0bc42", 56, 14, -8) + chevrons("#d9641f", 56, 6, 10), top: plate("#f0bc42", "#5e0f1c") },
  laz: { base: "#87d8f7", trim: "#fff", art: slants("#fff", 9, 32) + rect(0, 196, 240, 44, "#15366f"), top: plate("#fff", "#15366f") },
  bay: { base: "#dc052d", trim: "#fff", art: `<svg y="150" width="240" height="90" viewBox="0 150 240 90">${lozenges("#0a66b2", "#fff", 24, 20)}</svg>` + rect(0, 146, 240, 5, "#fff"), top: plate("#fff", "#0a66b2") },
  bvb: { base: "#fde100", trim: "#fde100", art: chevrons(coal, 30, 13), top: plate(coal, "#fde100") },
  rbl: { base: white, trim: "#f7c325", art: path("M0 0H92L0 150zM240 240H148L240 90z", "#dd0741") + path("M92 0h12L0 170v-20zM148 240h-12L240 70v20z", "#0c2340"), top: plate("#fff", "#dd0741") },
  b04: { base: "#e32221", trim: "#fff", art: path("M0 240L240 0V240z", coal) + path("M0 240L240 0h12L12 240z", "#fff"), top: plate("#fff", "#a80f0e") },
  sge: { base: "#e1000f", trim: "#fff", art: rect(0, 0, 120, 240, coal) + rect(116, 0, 8, 240, "#fff"), top: plate("#fff", "#e1000f") },
  wob: { base: "#65b32e", trim: "#fff", art: chevrons("#2b6b1d", 48, 18, -30) + band("#fff", 3), top: plate("#fff", "#235c18") },
  // Cricket
  ind: { base: "#1746c9", trim: "#ff9933", art: rect(0, 0, 240, 50, "#ff8a1f") + rect(0, 190, 240, 50, "#12873b") + rect(0, 49, 240, 4, "#fff") + rect(0, 187, 240, 4, "#fff"), over: seam("#fff") },
  eng: { base: white, trim: "#0b2f6b", art: rect(96, 0, 48, 240, "#c8102e") + rect(0, 96, 240, 48, "#c8102e"), over: seam("#0b2f6b") },
  wi: { base: "#7a0016", trim: "#f4c430", art: rect(0, 0, 240, 44, "#f4c430") + rect(0, 196, 240, 44, "#0f7a45") + rect(0, 43, 240, 4, "#fff") + rect(0, 193, 240, 4, "#fff"), over: seam("#ffe9a8") },
  sl: { base: "#0b2f6b", trim: "#ffb81c", art: rect(0, 0, 46, 240, "#ffb81c") + rect(194, 0, 46, 240, "#8d1b3d") + rect(45, 0, 4, 240, "#fff"), over: seam("#ffe9a8") },
  // Formula 1
  rbr: { base: "#141f52", trim: "#ffcc00", art: path("M0 0H240V60L0 20z", "#ffcc00") + path("M0 96L240 24V60L0 132z", "#e1002b") + chequer(64, 200, 112, 40, 8), top: wing("#e1002b", "#ffcc00") },
  fer: { base: "#d40000", trim: "#ffe100", art: rect(0, 0, 240, 26, "#ffe100") + path("M0 200L60 240H0zM240 200l-60 40h60z", "#0b0f18") + chequer(64, 200, 112, 40, 8), top: wing("#d40000", "#ffe100") },
  mcl: { base: "#ff8000", trim: "#47c7fc", art: path("M0 130L70 240H0zM240 130l-70 110h70z", coal) + path("M0 116L78 240h-9L0 130zM240 116l-78 124h9l69-110z", "#47c7fc") + chequer(72, 200, 96, 40, 8), top: wing("#ff8000", "#47c7fc") },
  mer: { base: "#101418", trim: "#c8d0d6", art: path("M0 0H70L0 110zM240 0H170L240 110z", "#c8d0d6") + path("M70 0h14L0 132v-22zM170 0h-14L240 132v-22z", "#00d2be") + chequer(64, 200, 112, 40, 8), top: wing("#00d2be", "#c8d0d6") },
  ast: { base: "#00574d", trim: "#cedc00", art: band("#003a33", 14) + band("#cedc00", 3.2) + chequer(64, 200, 112, 40, 8), top: wing("#007a6c", "#cedc00") },
  wil: { base: "#00a3e0", trim: "#fff", art: path("M0 0H240V84L120 34L0 84z", "#0a1f5c") + path("M0 84L120 34L240 84v9L120 43L0 93z", "#fff") + chequer(64, 200, 112, 40, 8), top: wing("#0a1f5c", "#fff") },
  // Basketball
  lal: { base: "#552583", trim: "#fdb927", art: sides("#fdb927", "#fdb927", 40, "#fff"), top: net("#fff") },
  bos: { base: "#007a33", trim: "#fff", art: band("#fff", 9) + band("#00501f", 3), top: net("#fff") },
  gsw: { base: "#1d428a", trim: "#ffc72c", art: path("M0 0H240V62L120 104L0 62z", "#ffc72c") + path("M0 62L120 104L240 62v7L120 111L0 69z", "#fff"), top: net("#ffc72c") },
  mia: { base: "#98002e", trim: "#f9a01b", art: path("M0 240V150L120 104L240 150V240z", coal) + path("M0 150L120 104L240 150v8L120 112L0 158z", "#f9a01b"), top: net("#fff") },
  nyk: { base: "#006bb6", trim: "#f58426", art: sides("#f58426", "#f58426", 34, "#fff") + rect(0, 0, 240, 20, "#f58426"), top: net("#fff") },
  dal: { base: "#0a57a8", trim: "#b8c4ca", art: slants("#0b2a55", 16, 40) + band("#b8c4ca", 3), top: net("#dfe7ec") },
  // Tennis
  alcaraz: { base: "#c60b1e", trim: "#ffc400", art: rect(0, 70, 240, 100, "#ffc400"), over: strings, top: ball },
  sinner: { base: white, trim: "#ff7a1a", art: rect(0, 0, 80, 240, "#008c45") + rect(160, 0, 80, 240, "#cd212a"), over: strings, top: ball },
  djokovic: { base: "#0c4076", trim: "#fff", art: rect(0, 0, 240, 80, "#c6363c") + rect(0, 160, 240, 80, white), over: strings, top: ball },
};

/* ---- The metal ------------------------------------------------------------------------------------ */

const light = [0.36, 0.16, -0.14, -0.36, -0.46, -0.26, 0.02, 0.3];
function draw({ base, trim, art, over = "", top = "" }) {
  const facets = outer.map((point, i) => { const j = (i + 1) % 8; return `<path d="${d([point, outer[j], inner[j], inner[i]])}" fill="${light[i] > 0 ? "#fff" : "#000"}" opacity="${Math.abs(light[i])}"/>`; }).join("");
  const joints = outer.map((point, i) => `<path d="M${n(point[0])} ${n(point[1])}L${n(inner[i][0])} ${n(inner[i][1])}" stroke="#000" stroke-opacity=".28" stroke-width="1.400"/>`).join("");
  const hole = d([...inner].reverse());
  const back = `${d(octagon(4, 236))}${hole}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="528" viewBox="0 0 240 264"><defs><clipPath id="b"><path d="${d(outer)}${hole}" clip-rule="evenodd"/></clipPath>
<linearGradient id="o" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="${trim}"/><stop offset="1" stop-color="#1a1f2e"/></linearGradient><linearGradient id="i" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#10141f"/><stop offset=".5" stop-color="${trim}"/><stop offset="1" stop-color="#fff"/></linearGradient>
<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="20" y1="10" x2="150" y2="120"><stop offset=".18" stop-color="#fff" stop-opacity="0"/><stop offset=".26" stop-color="#fff" stop-opacity=".6"/><stop offset=".34" stop-color="#fff" stop-opacity=".1"/><stop offset=".4" stop-color="#fff" stop-opacity=".34"/><stop offset=".46" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
<path d="${back}" fill="#04070e" fill-rule="evenodd" transform="translate(0 4)"/><path d="${back}" fill="#04070e" fill-rule="evenodd"/>
<g clip-path="url(#b)">${rect(0, 0, 240, 240, base)}${art}${over}${facets}${joints}${rect(0, 0, 240, 240, "url(#g)")}</g>
<path d="${d(octagon(9.5, 230.5))}" fill="none" stroke="url(#o)" stroke-width="3.400"/><path d="${d(octagon(35, 205))}" fill="none" stroke="url(#i)" stroke-width="3.600"/><path d="${d(octagon(38.5, 201.5))}" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="3"/>${top}</svg>
`;
}

/** By frame id, as in src/mocks/shop/frames.generated.ts. */
export const shopFrameArt = Object.fromEntries(Object.entries(frames).map(([id, frame]) => [`frame_${id}`, draw(frame)]));
