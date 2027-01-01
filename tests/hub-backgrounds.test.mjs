import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";

import { drawAll, writeOrCheck } from "../scripts/draw-illustrations.mjs";
import { covers } from "../scripts/illustrations/covers.mjs";
import { scenes } from "../scripts/illustrations/scenes.mjs";
import { formats, worlds } from "../scripts/illustrations/worlds.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const files = drawAll(root);
const drawn = (folder) => [...files].filter(([file]) => file.replaceAll("\\", "/").includes(`/public/assets/${folder}/`));

test("the committed illustrations are the ones the source draws", () => {
  writeOrCheck(files, true);
});

test("every sport has its own ground, wide and portrait", () => {
  assert.deepEqual(Object.keys(worlds).sort(), ["basketball", "cricket", "football", "motorsport", "tennis", "trending"]);
  const grounds = drawn("backgrounds/hub");
  assert.equal(grounds.length, 12);
  assert.equal(new Set(grounds.map(([, svg]) => svg)).size, 12, "no two are the same picture");
  for (const world of Object.keys(worlds)) for (const [format, [width, height]] of Object.entries(formats)) {
    const svg = files.get(path.join(root, `public/assets/backgrounds/hub/${world}-${format}.svg`));
    assert.match(svg, new RegExp(`viewBox="0 0 ${width} ${height}"`));
  }
});

test("every picture stands alone, is sound and is light to load", () => {
  // Zipped bytes, as the site serves them.
  for (const [folder, limit] of [["backgrounds/hub", 20_000], ["backgrounds/quiz", 8_000], ["backgrounds/streaks", 8_000], ["games/quiz", 4_000], ["leaderboard", 2_000]]) {
    const pictures = drawn(folder);
    assert.ok(pictures.length > 0, folder);
    for (const [file, svg] of pictures) {
      const name = path.basename(file);
      assert.doesNotMatch(svg, /<script|<image|<text|foreignObject|var\(|https?:\/\/(?!www\.w3\.org\/2000\/svg)/i, `${name} needs nothing from outside`);
      assert.doesNotMatch(svg, /NaN|undefined|Infinity|\[object/, `${name} has a broken number`);
      const ids = new Set([...svg.matchAll(/\bid="([^"]+)"/g)].map(([, id]) => id));
      for (const [, id] of svg.matchAll(/(?:url\(#|href="#)([^)"]+)/g)) assert.ok(ids.has(id), `${name} points at a missing #${id}`);
      assert.ok(gzipSync(svg).length < limit, `${name} is over ${limit} bytes zipped`);
    }
  }
});

test("a cover's movement joins up, so its loop never jumps", () => {
  for (const [game, draw] of Object.entries(covers)) {
    const { layers } = draw();
    assert.deepEqual(layers.map(({ id }) => id), ["setting", "subject", "action"], game);
    for (const { id, frames = [] } of layers) {
      if (!frames.length) continue;
      const [first, last] = [frames[0], frames.at(-1)];
      assert.equal(first.at, 0, `${game} ${id}`);
      assert.equal(last.at, 1, `${game} ${id}`);
      for (const key of ["x", "y", "scale", "opacity"]) assert.equal(first[key], last[key], `${game} ${id} ${key}`);
      // A stopwatch hand goes all the way round.
      assert.equal((((last.rotate - first.rotate) % 360) + 360) % 360, 0, `${game} ${id} rotate`);
    }
  }
});

test("the streak's gate has a cold sheet and a firelit one, which fit on each other", () => {
  const sheets = new Map(drawn("backgrounds/streaks").map(([file, svg]) => [path.basename(file, ".svg"), svg]));
  assert.deepEqual([...sheets.keys()].sort(), ["gate-tall", "gate-tall-lit", "gate-wide", "gate-wide-lit"]);
  for (const view of ["tall", "wide"]) {
    const [cold, lit] = [sheets.get(`gate-${view}`), sheets.get(`gate-${view}-lit`)];
    const box = (svg) => svg.match(/viewBox="([^"]+)"/)[1];
    assert.equal(box(cold), box(lit), view);
    // The light may not paint over the whole picture, or the cold gate would never be seen through it.
    const [, , w, h] = box(cold).split(" ");
    const whole = `M0 0h${w}v${h}H0z`;
    assert.ok(cold.includes(whole) && !lit.includes(whole), view);
  }
});

test("the quiz rooms are all drawn", () => {
  assert.equal(drawn("backgrounds/quiz").length, Object.keys(scenes).length);
});

test("stale output fails without overwriting it; drawing again repairs it", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "illustration-check-"));
  try {
    const file = path.join(dir, "world.svg"), next = new Map([[file, "new artwork"]]);
    fs.writeFileSync(file, "outdated artwork");
    assert.throws(() => writeOrCheck(next, true), /Out-of-date illustrations/);
    assert.equal(fs.readFileSync(file, "utf8"), "outdated artwork");
    writeOrCheck(next, false);
    assert.doesNotThrow(() => writeOrCheck(next, true));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
