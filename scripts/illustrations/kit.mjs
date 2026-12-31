/**
 * The drawing kit behind StatOz's illustrations: a real camera over a ground
 * measured in metres, stands full of people, lamps, and balls whose seams are
 * worked out on a sphere. Everything ends up as plain SVG with no text, fonts,
 * scripts or outside files.
 *
 * x runs right, y up, z away from the viewer.
 */

/* ---- Numbers and paths ----------------------------------------------------------- */

const fmt = (tenths) => {
  const value = tenths / 10;
  return String(value).replace(/^(-?)0\./, "$1.");
};
export const n = (value) => fmt(Math.round(value * 10));

/** Points as compact path data: a start, then steps on a 0.1 grid. */
export function d(points, close = false) {
  if (!points?.length) return "";
  let x = Math.round(points[0][0] * 10);
  let y = Math.round(points[0][1] * 10);
  let out = `M${fmt(x)} ${fmt(y)}`;
  let steps = "";
  for (const [px, py] of points.slice(1)) {
    const nx = Math.round(px * 10);
    const ny = Math.round(py * 10);
    if (nx === x && ny === y) continue;
    const dx = fmt(nx - x);
    const dy = fmt(ny - y);
    steps += (steps && !dx.startsWith("-") ? " " : "") + dx + (dy.startsWith("-") ? "" : " ") + dy;
    x = nx;
    y = ny;
  }
  if (steps) out += `l${steps}`;
  return out + (close ? "z" : "");
}

export const fill = (data, colour, more = "") => (data ? `<path d="${data}" fill="${colour}"${more}/>` : "");
export const line = (data, colour, width, more = "") => (data ? `<path d="${data}" fill="none" stroke="${colour}" stroke-width="${n(width)}"${more}/>` : "");
export const poly = (points, colour, more = "") => fill(d(points, true), colour, more);
export const at = (x, y, scale, body, more = "") => `<g transform="translate(${n(x)} ${n(y)})${scale === 1 ? "" : ` scale(${Number(scale.toFixed(3))})`}"${more}>${body}</g>`;
export const turn = (angle, body) => `<g transform="rotate(${n(angle)})">${body}</g>`;
export const flip = (body) => `<g transform="scale(-1 1)">${body}</g>`;
export const both = (body) => body + flip(body);
const short = (value) => String(Number(value.toFixed(2))).replace(/^0\./, ".");
export const op = (value) => ` opacity="${short(value)}"`;
export const range = (count) => Array.from({ length: count }, (_, index) => index);

/** The same picture on every run. */
export function dice(seed) {
  let state = seed;
  return (from = 0, to = 1) => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return from + (state / 4294967296) * (to - from);
  };
}

/* ---- Colour ------------------------------------------------------------------------ */

export const ink = "#060a13";
const rgb = (hex) => [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));
export const mix = (a, b, amount) => `#${rgb(a).map((value, index) => Math.round(value + (rgb(b)[index] - value) * amount).toString(16).padStart(2, "0")).join("")}`;

const stopsOf = (stops) => stops.map(([offset, colour, opacity]) => `<stop${offset ? ` offset="${short(offset)}"` : ""} stop-color="${colour}"${opacity === undefined || opacity === 1 ? "" : ` stop-opacity="${short(opacity)}"`}/>`).join("");
/** Down the page by default; `box` gives it a place on the page instead. */
export const linear = (id, stops, [x1, y1, x2, y2] = [0, 0, 0, 1], page = false) => `<linearGradient id="${id}"${page ? ' gradientUnits="userSpaceOnUse"' : ""} x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}">${stopsOf(stops)}</linearGradient>`;
export const radial = (id, stops, place) => `<radialGradient id="${id}"${place ? ` gradientUnits="userSpaceOnUse" cx="${n(place[0])}" cy="${n(place[1])}" r="${n(place[2])}"${place[3] ? ` gradientTransform="${place[3]}"` : ""}` : ""}>${stopsOf(stops)}</radialGradient>`;

/* ---- The camera ---------------------------------------------------------------------- */

const sub = (a, b) => a.map((value, index) => value - b[index]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a) => { const size = Math.hypot(...a); return a.map((value) => value / size); };

export function camera({ eye, look, fov, w, h, lift = 0, near = 0.6 }) {
  const forward = unit(sub(look, eye));
  const right = unit(cross([0, 1, 0], forward));
  const up = cross(forward, right);
  const focal = h / 2 / Math.tan((fov * Math.PI) / 360);
  const into = (point) => { const v = sub(point, eye); return [dot(v, right), dot(v, up), dot(v, forward)]; };
  const flat = ([x, y, z]) => [w / 2 + (focal * x) / z, h / 2 + lift - (focal * y) / z, z];
  const cut = (a, b) => { const t = (near - a[2]) / (b[2] - a[2]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, near]; };

  const to = (point) => flat(into(point));
  /** A flat face, trimmed where it passes behind the viewer. */
  const face = (points) => {
    const seen = points.map(into);
    const kept = [];
    seen.forEach((point, index) => {
      const next = seen[(index + 1) % seen.length];
      if (point[2] >= near) kept.push(point);
      if (point[2] >= near !== next[2] >= near) kept.push(cut(point, next));
    });
    return kept.length > 2 ? kept.map(flat) : null;
  };
  /** A line, as the pieces of it in front of the viewer. */
  const wire = (points) => {
    const seen = points.map(into);
    const runs = [];
    let run = [];
    seen.forEach((point, index) => {
      const before = seen[index - 1];
      if (before && before[2] >= near !== point[2] >= near) run.push(cut(before, point));
      if (point[2] >= near) run.push(point);
      else if (run.length) { runs.push(run); run = []; }
    });
    if (run.length > 1) runs.push(run);
    return runs.filter((part) => part.length > 1).map((part) => part.map(flat));
  };
  return {
    w, h, focal, eye, to, face, wire,
    /** Pixels to the metre at a point. */
    scale: (point) => focal / into(point)[2],
    fill: (points, colour, more) => { const seen = face(points); return seen ? poly(seen, colour, more) : ""; },
    line: (points, colour, width, more) => line(wire(points).map((run) => d(run)).join(""), colour, width, more),
    path: (lines) => lines.flatMap((points) => wire(points)).map((run) => d(run)).join(""),
    shape: (points) => { const seen = face(points); return seen ? d(seen, true) : ""; },
  };
}

export const floor = (points, y = 0) => points.map(([x, z]) => [x, y, z]);
export const arc = (cx, cz, r, from = 0, to = 360, y = 0, steps = 48, squash = 1) => range(steps + 1).map((step) => { const a = ((from + ((to - from) * step) / steps) * Math.PI) / 180; return [cx + r * Math.cos(a), y, cz + r * Math.sin(a) * squash]; });

/** A painted line of true width: it thins with distance, as paint does. */
export function paint(cam, points, width, colour, more) {
  const strips = [];
  for (let index = 0; index < points.length - 1; index++) {
    const [a, b] = [points[index], points[index + 1]];
    const along = unit([b[0] - a[0], 0, b[2] - a[2]]);
    const side = [(-along[2] * width) / 2, 0, (along[0] * width) / 2];
    const grow = [(along[0] * width) / 2, 0, (along[2] * width) / 2];
    const sum = (p, s, g) => [p[0] + s * side[0] + g * grow[0], p[1], p[2] + s * side[2] + g * grow[2]];
    strips.push(cam.shape([sum(a, 1, -1), sum(b, 1, 1), sum(b, -1, 1), sum(a, -1, -1)]));
  }
  return fill(strips.join(""), colour, more);
}
/** The same for a ring or an arc, as one band. */
export function hoop(cam, cx, cz, r, width, colour, { from = 0, to = 360, steps = 56, more, squash = 1 } = {}) {
  const outer = arc(cx, cz, r + width / 2, from, to, 0, steps, squash);
  const inner = arc(cx, cz, r - width / 2, from, to, 0, steps, squash).reverse();
  return cam.fill([...outer, ...inner], colour, more);
}

/* ---- The stands ------------------------------------------------------------------------- */

/** The edge of the ground, walked from one side round the far end to the other: where it is and which way the stand faces. */
export function roundedEdge({ side, back, corner, near }) {
  const pieces = [];
  const straight = (a, b, normal, steps) => { for (let step = 0; step <= steps; step++) { const t = step / steps; pieces.push({ p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], n: normal }); } };
  const bend = (cx, cz, from, to, steps) => { for (let step = 1; step < steps; step++) { const a = ((from + ((to - from) * step) / steps) * Math.PI) / 180; pieces.push({ p: [cx + corner * Math.cos(a), cz + corner * Math.sin(a)], n: [Math.cos(a), Math.sin(a)] }); } };
  straight([-side, near], [-side, back - corner], [-1, 0], 8);
  bend(-side + corner, back - corner, 180, 90, 10);
  straight([-side + corner, back], [side - corner, back], [0, 1], 6);
  bend(side - corner, back - corner, 90, 0, 10);
  straight([side, back - corner], [side, near], [1, 0], 8);
  return pieces;
}
export function ovalEdge({ rx, rz, cz = 0, from = 200, to = -20, steps = 56 }) {
  return range(steps + 1).map((step) => { const a = ((from + ((to - from) * step) / steps) * Math.PI) / 180; const normal = unit([Math.cos(a) / rx, 0, Math.sin(a) / rz]); return { p: [rx * Math.cos(a), cz + rz * Math.sin(a)], n: [normal[0], normal[2]] }; });
}
export const offset = (edge, out, y) => edge.map(({ p, n: [nx, nz] }) => [p[0] + nx * out, y, p[1] + nz * out]);
/** A strip between two heights or depths of the same edge. */
export const strip = (cam, edge, [out0, y0], [out1, y1], colour, more) => cam.fill([...offset(edge, out0, y0), ...offset(edge, out1, y1).reverse()], colour, more);

/**
 * People, as rows of dots: a dashed line with round caps draws a whole row in
 * one short path, so a full house costs a few kilobytes. Rows are grouped by
 * how large their people look from here. `looks` are the coats worn, the first
 * by everyone and the rest by some; `accents` are the shirts that stand out,
 * and `block` seats most of one colour together.
 */
export function crowd(cam, edge, tiers, { seed = 7, person = 0.5, gap = 0.98, looks, accents = [], some = 0.07, block, skin = "#8d8fb0", phones = 0.02, prefix = "c" }) {
  const roll = dice(seed);
  const groups = new Map();
  const people = [];
  const margin = 30;
  const step = 1.13;
  const inside = (p) => p && p[0] > -margin && p[0] < cam.w + margin && p[1] > -margin && p[1] < cam.h + margin;
  const seat = (size, points) => {
    if (points.length < 2) return;
    const apart = gap * step ** size;
    // Start each row somewhere else, so heads never line up in columns.
    const [a, b] = points;
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const slide = Math.min(0.9, (roll() * apart) / long);
    const row = [[a[0] + (b[0] - a[0]) * slide, a[1] + (b[1] - a[1]) * slide], ...points.slice(1)];
    groups.set(size, (groups.get(size) ?? "") + d(row));
    let left = 0;
    for (let index = 1; index < row.length; index++) {
      const [from, to] = [row[index - 1], row[index]];
      const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
      for (; left <= length; left += apart) people.push({ x: from[0] + ((to[0] - from[0]) * left) / length, y: from[1] + ((to[1] - from[1]) * left) / length, px: step ** size, size });
      left -= length;
    }
  };
  for (const { out, y, rows, run, rise } of tiers) {
    for (let row = rows - 1; row >= 0; row--) {
      for (const seen of cam.wire(offset(edge, out + (row + 0.5) * run, y + (row + 0.5) * rise + 0.3))) {
        let part = [];
        let size = null;
        seen.forEach((point, index) => {
          const now = Math.round(Math.log(cam.focal / point[2]) / Math.log(step));
          if (!inside(point) && !inside(seen[index - 1]) && !inside(seen[index + 1])) { if (size !== null) seat(size, part); part = []; size = null; return; }
          size ??= now;
          part.push(point);
          if (now !== size) { seat(size, part); part = [point]; size = now; }
        });
        if (size !== null) seat(size, part);
      }
    }
  }
  const defs = [];
  const body = [];
  const dotted = (list, colour, width, lift = 0, more = "") => (list.length ? line(list.map(({ x, y }) => `M${n(x)} ${n(y - lift)}h.1`).join(""), colour, width, more) : "");
  for (const [size, data] of [...groups].sort(([a], [b]) => a - b)) {
    const px = step ** size;
    const id = `${prefix}${size}`;
    defs.push(`<path id="${id}" d="${data}"/>`);
    const dots = (colour, width, dash, lift, more = "") => `<use href="#${id}"${lift ? ` y="${n(-lift)}"` : ""} stroke="${colour}" stroke-width="${n(width)}" stroke-dasharray="${dash.map((gaps) => `.1 ${n(gaps * gap * px - 0.1)}`).join(" ")}"${more}/>`;
    const [wide, head, lift] = [person * 1.62 * px, person * 0.84 * px, person * 1.02 * px];
    const here = people.filter((one) => one.size === size && inside([one.x, one.y]));
    looks.forEach((coat, index) => body.push(dots(coat, wide, [[1], [2, 3, 1, 4], [3, 5, 2, 4]][index % 3], 0)));
    const dressed = here.map((one) => ({ ...one, colour: block && block.where(one) ? (roll() < block.share ? block.colour : null) : roll() < some * accents.length ? accents[Math.floor(roll() * accents.length)] : null }));
    for (const colour of new Set(dressed.map((one) => one.colour).filter(Boolean))) body.push(dotted(dressed.filter((one) => one.colour === colour), colour, wide));
    body.push(dots(mix(looks[0], skin, 0.42), head, [1], lift), dots(mix(looks[0], skin, 0.66), head, [2, 5, 3], lift), dots(mix(looks[0], skin, 0.22), head, [4, 3, 5], lift));
    body.push(dotted(here.filter(() => roll() < phones), "#e8f6ff", Math.max(1.2, person * 0.24 * px), person * 0.1 * px, op(0.85)));
  }
  return { defs: defs.join(""), body: `<g fill="none" stroke-linecap="round">${body.join("")}</g>`, seats: people };
}

/** What people hold up: a flag on a pole, a scarf, a banner. */
export const flag = (a, b) => `<path d="M-1.500 4v-46h3v46z" fill="#7f93b0"/><path d="M1.500-41c10-6 17 5 29-1v20c-12 6-19-5-29 1z" fill="${a}"/><path d="M1.500-32c10-6 17 5 29-1v6c-12 6-19-5-29 1z" fill="${b}"/>`;
export const scarf = (a, b) => `<path d="M-26-12c10-6 18 5 27 0s18-5 26 0v10c-9-5-17 5-26 0s-17 6-27 0z" fill="${a}"/><path d="M-13-13l7 1v10l-7 1zM10-14l7-1v10l-7 1z" fill="${b}"/>`;
export const card = (a, b) => `<path d="M-15-32h30v22h-30z" fill="${a}"/><path d="M-10-27h20v3h-20zM-10-20h13v3h-13z" fill="${b}"/>`;
export function held(seats, things, { seed = 3, count = 18, size = 0.036, clear = () => true }) {
  const roll = dice(seed);
  const free = seats.filter(clear);
  const taken = [];
  const out = [];
  for (let tries = 0; tries < count * 12 && out.length < count && free.length; tries++) {
    const seat = free[Math.floor(roll() * free.length)];
    if (taken.some(({ x, y }) => Math.hypot(x - seat.x, (y - seat.y) * 1.8) < seat.px * 2.6)) continue;
    taken.push(seat);
    out.push({ y: seat.y, body: at(seat.x, seat.y - seat.px * 0.55, seat.px * size, things[Math.floor(roll() * things.length)]) });
  }
  return out.sort((a, b) => a.y - b.y).map(({ body }) => body).join("");
}

/* ---- Balls ---------------------------------------------------------------------------------- */

const spin = (ax, ay, az) => {
  const [a, b, c] = [ax, ay, az].map((angle) => (angle * Math.PI) / 180);
  return ([x, y, z]) => {
    [y, z] = [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
    [x, z] = [x * Math.cos(b) + z * Math.sin(b), -x * Math.sin(b) + z * Math.cos(b)];
    [x, y] = [x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c)];
    return [x, y, z];
  };
};
/** Seen from the front: y is turned over for the page, and what lies behind sits on the rim. */
const seenAt = (r) => ([x, y, z]) => { if (z >= 0) return [x * r, -y * r]; const size = Math.hypot(x, y) || 1; return [(x / size) * r, (-y / size) * r]; };
const between = (a, b, steps) => range(steps + 1).map((step) => unit(a.map((value, index) => value + ((b[index] - value) * step) / steps)));

/** The visible stretches of a curve on the ball. */
function onBall(points, r) {
  const runs = [];
  let run = [];
  for (const point of points) {
    if (point[2] > -0.02) run.push(point);
    else if (run.length) { runs.push(run); run = []; }
  }
  if (run.length) runs.push(run);
  return runs.filter((part) => part.length > 1).map((part) => d(part.map(seenAt(r)))).join("");
}

const golden = (1 + Math.sqrt(5)) / 2;
const corners = [[0, 1, golden], [0, -1, golden], [0, 1, -golden], [0, -1, -golden], [1, golden, 0], [-1, golden, 0], [1, -golden, 0], [-1, -golden, 0], [golden, 0, 1], [golden, 0, -1], [-golden, 0, 1], [-golden, 0, -1]].map(unit);

/** Light from the upper left, a dark side, and a thin rim of the arena's colour. */
const lit = (id, r, strength = 1) =>
  `<circle r="${n(r)}" fill="url(#${id}s)"/><circle r="${n(r)}" fill="url(#${id}r)"/>` +
  `<ellipse cx="${n(-r * 0.4)}" cy="${n(-r * 0.5)}" rx="${n(r * 0.3)}" ry="${n(r * 0.15)}" fill="url(#${id}h)"${op(0.75 * strength)} transform="rotate(-40 ${n(-r * 0.4)} ${n(-r * 0.5)})"/>`;
const shadeDefs = (id, r, rim, dark = ink, deep = 0.74) =>
  radial(`${id}s`, [[0.35, dark, 0], [0.75, dark, deep * 0.42], [1, dark, deep]], [-r * 0.34, -r * 0.42, r * 1.62]) +
  // Centred up and to the left, so only the lower right edge catches it.
  radial(`${id}r`, [[0.9, rim, 0], [0.955, rim, 0.28], [1, rim, 0.95]], [-r * 0.13, -r * 0.15, r * 1.2]) +
  radial(`${id}h`, [[0, "#fff", 0.9], [1, "#fff", 0]]) +
  `<clipPath id="${id}c"><circle r="${n(r)}"/></clipPath>`;

export function football(id, r, { turn: [ax, ay, az] = [18, 24, 8], rim = "#5cdfff", light = "#f3f8fd", dark = "#1a2742" } = {}) {
  const move = spin(ax, ay, az);
  const points = corners.map(move);
  const panels = [];
  const seams = [];
  points.forEach((centre, index) => {
    const around = points
      .map((other, at) => ({ other, at }))
      .filter(({ other, at }) => at !== index && dot(centre, other) > 0.4);
    // Walk the five neighbours in order.
    const side = unit(cross(centre, Math.abs(centre[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    const up = cross(centre, side);
    around.sort((a, b) => Math.atan2(dot(a.other, up), dot(a.other, side)) - Math.atan2(dot(b.other, up), dot(b.other, side)));
    const third = (other, amount = 0.345) => unit(centre.map((value, axis) => value + (other[axis] - value) * amount));
    const five = around.map(({ other }) => third(other));
    if (centre[2] > -0.42) {
      const rim2 = five.flatMap((corner, step) => between(corner, five[(step + 1) % 5], 4).slice(0, 4));
      if (rim2.some((point) => point[2] > 0.02)) panels.push(d(rim2.map(seenAt(r)), true));
    }
    around.forEach(({ other, at }) => { if (at > index) seams.push(onBall(between(third(other), third(other, 0.655), 5), r)); });
  });
  return {
    defs: radial(`${id}b`, [[0, "#fff"], [0.55, light], [1, mix(light, "#8ea4c4", 0.55)]], [-r * 0.3, -r * 0.4, r * 1.35]) + shadeDefs(id, r, rim),
    body: `<g clip-path="url(#${id}c)"><circle r="${n(r)}" fill="url(#${id}b)"/>` + line(seams.join(""), mix(dark, light, 0.34), r * 0.026, ' stroke-linecap="round"') + `<path d="${panels.join("")}" fill="${dark}" stroke="${dark}" stroke-width="${n(r * 0.035)}" stroke-linejoin="round"/></g>` + lit(id, r),
  };
}

export function basketball(id, r, { turn: [ax, ay, az] = [14, -24, -18], rim = "#ffd9a0" } = {}) {
  const move = spin(ax, ay, az);
  const ringOf = (make) => range(97).map((step) => move(unit(make((step / 96) * Math.PI * 2))));
  const sideSeam = (sign) => {
    const front = range(41).map((step) => { const y = -0.735 + (1.47 * step) / 40; const x = 0.47 + 0.44 * y * y; return [sign * x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))]; });
    return [...front, ...front.map(([x, y, z]) => [x, y, -z]).reverse(), front[0]].map((point) => move(unit(point)));
  };
  const seams = [ringOf((a) => [Math.cos(a), 0, Math.sin(a)]), ringOf((a) => [0, Math.cos(a), Math.sin(a)]), sideSeam(1), sideSeam(-1)].map((curve) => onBall(curve, r)).join("");
  return {
    defs: radial(`${id}b`, [[0, "#ffb36b"], [0.5, "#ee7f2c"], [1, "#a9481a"]], [-r * 0.3, -r * 0.4, r * 1.4]) + shadeDefs(id, r, rim, "#1a0a12", 0.7) + `<pattern id="${id}p" width="${n(r * 0.09)}" height="${n(r * 0.09)}" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="${n(r * 0.03)}" cy="${n(r * 0.03)}" r="${n(Math.max(0.3, r * 0.013))}" fill="#7a2f10"/></pattern>`,
    body: `<g clip-path="url(#${id}c)"><circle r="${n(r)}" fill="url(#${id}b)"/><circle r="${n(r)}" fill="url(#${id}p)"${op(0.4)}/>` + line(seams, "#2a130f", r * 0.05, ' stroke-linecap="round" stroke-linejoin="round"') + "</g>" + lit(id, r),
  };
}

export function tennisBall(id, r, { turn: [ax, ay, az] = [24, 38, 12], rim = "#f2ffc2" } = {}) {
  const move = spin(ax, ay, az);
  const seam = range(145).map((step) => { const t = (step / 144) * Math.PI * 2; return move(unit([0.75 * Math.cos(t) + 0.25 * Math.cos(3 * t), 0.75 * Math.sin(t) - 0.25 * Math.sin(3 * t), 0.866 * Math.sin(2 * t)])); });
  return {
    defs: radial(`${id}b`, [[0, "#f3ff8a"], [0.5, "#d3ea3c"], [1, "#86a31f"]], [-r * 0.3, -r * 0.4, r * 1.4]) + shadeDefs(id, r, rim, "#0c1a10", 0.66),
    body: `<circle r="${n(r * 1.012)}" fill="none" stroke="#dcef6a" stroke-width="${n(r * 0.035)}" stroke-dasharray="${n(Math.max(0.4, r * 0.012))} ${n(Math.max(0.5, r * 0.02))}"${op(0.5)}/><g clip-path="url(#${id}c)"><circle r="${n(r)}" fill="url(#${id}b)"/>` + line(onBall(seam, r), "#f7ffe8", r * 0.095, ' stroke-linecap="round" stroke-linejoin="round"') + "</g>" + lit(id, r, 0.7),
  };
}

export function cricketBall(id, r, { turn: [ax, ay, az] = [10, 28, -24], rim = "#ffb1a1", leather = ["#e2574b", "#b5302c", "#5d1420"] } = {}) {
  const move = spin(ax, ay, az);
  const parallel = (tilt) => range(97).map((step) => { const a = (step / 96) * Math.PI * 2; return move([Math.sin(tilt), Math.cos(tilt) * Math.cos(a), Math.cos(tilt) * Math.sin(a)]); });
  const stitches = (tilt) => line(onBall(parallel(tilt), r), "#f1e4d8", r * 0.05, ` stroke-dasharray="${n(r * 0.045)} ${n(r * 0.05)}"`);
  const quarter = range(97).map((step) => { const a = (step / 96) * Math.PI * 2; return move([Math.cos(a), 0, Math.sin(a)]); });
  return {
    defs: radial(`${id}b`, [[0, leather[0]], [0.5, leather[1]], [1, leather[2]]], [-r * 0.3, -r * 0.4, r * 1.4]) + shadeDefs(id, r, rim, "#14060e", 0.7),
    body: `<g clip-path="url(#${id}c)"><circle r="${n(r)}" fill="url(#${id}b)"/>` + line(onBall(quarter, r), leather[2], r * 0.018, op(0.55)) + line(onBall(parallel(0), r), mix(leather[2], "#000000", 0.2), r * 0.24, op(0.45)) + [-0.125, -0.045, 0.045, 0.125].map(stitches).join("") + "</g>" + lit(id, r, 1.2),
  };
}

/** A ball's shadow on the ground under it. */
export const shadow = (rx, ry, y = 0, strength = 0.6) => `<ellipse cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${ink}"${op(strength * 0.55)}/><ellipse cy="${n(y)}" rx="${n(rx * 0.72)}" ry="${n(ry * 0.66)}" fill="${ink}"${op(strength)}/>`;

export const svg = (w, h, defs, body, box = `0 0 ${w} ${h}`) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${box}"><defs>${defs}</defs>${body}</svg>\n`.replace(/\n+(?=.)/g, "");
