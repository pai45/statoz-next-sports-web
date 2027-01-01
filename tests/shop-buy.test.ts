import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { coinsFor, heapOf, packShow, packTimes, rotate, spendShow, spendTimes, type Ground, type Spend } from "../src/features/shop/lib/buy-motion";
import { octagon, shards, shellShapes, whole } from "../src/features/shop/lib/buy-shell";
import { groundOf, planBuy } from "../src/features/shop/lib/gold-stage";

const screens = [[390, 844], [375, 667], [320, 568], [844, 390], [768, 1024], [1366, 768], [1920, 1080]] as const;
const orders: Spend[] = [1, 2, 3, 4].flatMap((knocks) => [false, true].map((quick) => ({ price: [25, 75, 200, 500][knocks - 1], knocks, things: quick ? 1 : 3, quick, tone: "#ff3b46" })));
const ground = (w: number, h: number): Ground => groundOf(planBuy(w, h), { x: 30, y: 30 });
const area = (points: readonly (readonly [number, number])[]) => points.reduce((sum, p, i) => { const q = points[(i + 1) % points.length]; return sum + (p[0] * q[1] - q[0] * p[1]) / 2; }, 0);

test("the gold breaks into pieces that make the whole of it", () => {
  const all = shards.reduce((sum, shard) => sum + shard.area, 0);
  assert.ok(Math.abs(all - area(octagon)) < 0.02, `${all} of ${area(octagon)}`);
  for (const shard of shards) {
    assert.ok(shard.points.length >= 3 && shard.area > 0.02, "a piece worth seeing");
    shard.points.forEach((p, i) => {
      const q = shard.points[(i + 1) % shard.points.length], r = shard.points[(i + 2) % shard.points.length];
      assert.ok((q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]) > -1e-9, "no dents, or its face would be drawn inside out");
    });
  }
  const shapes = shellShapes();
  assert.equal(shapes.length, shards.length + 1);
  for (const { vertices, index } of shapes) assert.ok(vertices.every(Number.isFinite) && Math.max(...index) < vertices.length / 6);
});

test("everything happens in order, a better card takes longer, and nobody waits long", () => {
  let before = 0;
  for (const knocks of [1, 2, 3, 4]) {
    const t = spendTimes({ knocks, things: 1, quick: false }), steps = [t.leave, t.melt, t.land, ...t.knocks, t.open];
    assert.deepEqual(steps, [...steps].sort((a, b) => a - b));
    assert.equal(t.knocks.length, knocks);
    assert.ok(t.open > before && t.open < 3.2, String(t.open));
    before = t.open;
  }
  assert.ok(spendTimes({ knocks: 4, things: 3, quick: true }).open < 1.6, "the next one in a row is over sooner");
  assert.ok(coinsFor(500) > coinsFor(200) && coinsFor(200) > coinsFor(25) && coinsFor(99_999) <= 54);
});

test("on every screen, at every moment, all of it can be drawn", () => {
  for (const [w, h] of screens) for (const order of orders) {
    const place = ground(w, h), show = spendShow(order, place), { rested } = spendTimes(order);
    for (let t = 0; t <= rested; t += 0.05) {
      for (const piece of show.pieces(t, { ...place, wallet: place.purse }, 0)) {
        assert.ok([piece.x, piece.y, piece.z, piece.r, piece.glow, ...piece.q].every(Number.isFinite), `${w}x${h} at ${t}`);
        assert.ok(piece.z + piece.r < 1500 && piece.shape <= whole + shards.length, "not through the camera");
      }
      assert.ok(show.lights(t).flat().every(Number.isFinite) && [...show.shake(t), ...show.shine(t)].every(Number.isFinite));
    }
  }
});

test("coins leave the purse, become one piece of gold, and it lands where the player will stand", () => {
  const place = ground(390, 844), view = { ...place, wallet: place.purse };
  const order = orders[6], show = spendShow(order, place), t = spendTimes(order), first = show.pieces(0.001, view, 0)[0];
  assert.ok(Math.hypot(first.x - place.purse.x, first.y - place.purse.y) < 20);
  assert.equal(show.pieces(t.leave, view, 0).length, coinsFor(order.price));
  const block = show.pieces(t.land + 0.2, view, 0);
  assert.equal(block.length, 1);
  assert.equal(block[0].shape, whole);
  assert.ok(Math.hypot(block[0].x - place.star.x, block[0].y - place.star.y) < 12);
  // At the first crack nothing jumps: each piece is where it was in the whole.
  const q = show.pieces(t.knocks[0] + 0.001, view, 0);
  assert.equal(q.length, shards.length);
  for (const piece of q) assert.ok(Math.hypot(piece.x - place.star.x, piece.y - place.star.y) < 14);
  assert.deepEqual(rotate([0, 0, 0, 1], [1, 2, 3]), [1, 2, 3]);
});

test("the words, the set and the button fit under the player", () => {
  for (const [w, h] of screens) {
    const { low, star } = planBuy(w, h);
    assert.ok(star.y - star.w * 0.55 > 34, `${w}x${h}: under the purse`);
    if (low) { assert.ok(star.x + star.w / 2 < w * 0.5, "beside the words"); continue; }
    // As in moment.module.css, for a long name and for a short one.
    const slot = Math.min(66, Math.max(46, h * 0.076)), slots = h - 20 - 130 - slot;
    for (const long of [7, 20]) {
      const name = Math.min((w - 32) / long / 0.86, star.w * 0.36, 104) * 0.95, gap = Math.min(16, Math.max(8, star.w * 0.05)), chips = Math.min(18, Math.max(13, star.w * 0.07)) * 2;
      assert.ok(star.y + star.w * 0.76 + name + gap + chips <= slots, `${w}x${h}, ${long} letters: ${star.y + star.w * 0.76 + name + gap + chips} over ${slots}`);
    }
  }
});

test("a bigger pack is a bigger heap, and every coin of it reaches the purse", () => {
  const place = ground(390, 844), view = { ...place, wallet: place.purse };
  for (let pack = 0; pack < 6; pack++) {
    const show = packShow(pack, "#fdc700", place);
    assert.ok(pack === 0 || heapOf(pack) > heapOf(pack - 1));
    assert.equal(show.pieces(packTimes.boom + 0.3, view, 0).length, heapOf(pack) + 1);
    assert.equal(show.pieces(packTimes.gone, view, 0).length, 0);
  }
});

test("a purchase is paid before it is shown, and the next one is never pressed by accident", () => {
  const source = (path: string) => readFileSync(new URL(`../src/features/shop/${path}`, import.meta.url), "utf8");
  const shop = source("components/shop-screen.tsx"), moment = source("components/moment.tsx");
  const paid = shop.indexOf("purchaseItem({"), shown = shop.indexOf("setMoment({");
  assert.ok(paid > 0 && shown > paid);
  // And the coins of a pack are in the purse before they fall.
  const added = shop.indexOf("addCoinTopUp({"), poured = shop.indexOf("setPack({");
  assert.ok(added > 0 && poured > added);
  assert.doesNotMatch(moment, /purchaseItem|addCoinTopUp/);
  assert.match(moment, /className=\{styles\.foot\} inert=\{!armed\}/);
  assert.match(moment, />Not now</);
});
