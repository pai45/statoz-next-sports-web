import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";

import { atRest, knockDoor, shutDoor, stepDoor } from "../src/features/shop/lib/door";
import { planFront } from "../src/features/shop/lib/door-painter";

/** Runs the door until it stands still; gives back the seconds and the highest it was. */
function run(door: ReturnType<typeof shutDoor>, high: number, fps = 60, limit = 6): { seconds: number; top: number } {
  let seconds = 0, top = door.y;
  while (!atRest(door, high) && seconds < limit) { stepDoor(door, 1 / fps, high); seconds += 1 / fps; top = Math.max(top, door.y); }
  return { seconds, top };
}

test("the shutter takes as long on every screen, and on a slow one too", () => {
  for (const high of [190, 620, 740, 1000]) for (const fps of [30, 60, 144]) {
    const door = { ...shutDoor(), mode: "up" as const };
    const { seconds } = run(door, high, fps);
    assert.ok(seconds > 0.6 && seconds < 1.1, `${high} high at ${fps}: ${seconds}`);
  }
});

test("it falls shut, bounces and stays shut", () => {
  const door = shutDoor(740);
  const { seconds } = run(door, 740);
  assert.ok(seconds < 1.6, String(seconds));
  assert.deepEqual([door.y, door.v], [0, 0]);
});

test("a knock lifts it a little, and only when it is shut", () => {
  const door = shutDoor();
  knockDoor(door, 360);
  const { top, seconds } = run(door, 740);
  assert.ok(top > 3 && top < 24 && seconds < 0.6, `${top} in ${seconds}`);
  const up = { ...shutDoor(300), mode: "up" as const };
  knockDoor(up, 360);
  assert.equal(up.v, 0);
});

test("held, it goes where the hand goes; let go, it drops", () => {
  const door = { ...shutDoor(), mode: "held" as const, hand: 60 };
  for (let frame = 0; frame < 60; frame++) stepDoor(door, 1 / 60, 740);
  assert.ok(Math.abs(door.y - 60) < 1);
  const loose = { ...door, mode: "hangs" as const };
  run(loose, 740);
  assert.equal(loose.y, 0);
});

test("on every screen the goal, the words, the button, the star and what is free stand clear", () => {
  for (const [w, h] of [[320, 448], [360, 620], [390, 724], [430, 800], [768, 900], [820, 1036], [844, 266], [932, 300], [1024, 704], [1366, 704], [1440, 836], [1920, 1016], [2560, 1300]]) {
    const plan = planFront(w, h), name = `${w}x${h}`, { door, goal, words, button, star, gift } = plan;
    assert.ok(goal.y - goal.size / 2 >= door.y && goal.y + goal.size / 2 <= door.y + door.h, `${name}: the goal is on the door`);
    if (!plan.low) assert.ok(words.y - words.size * 0.72 >= goal.y + goal.size / 2 - 1, `${name}: the words are under the goal`);
    assert.ok(button.y - 31 >= words.y + (plan.low ? words.size : 0) - 2, `${name}: the button is under the words`);
    assert.ok(button.y + 31 <= door.y + door.h, `${name}: the button is on the door`);
    assert.ok(star.x - star.w / 2 >= 0 && star.y - star.w * 0.55 >= 0, `${name}: the star is in the picture`);
    assert.ok(star.x - gift.aside - gift.w / 2 >= 0, `${name}: so is what is free`);
  }
});

test("the goal and its ball are there to be drawn", () => {
  for (const part of ["goal", "ball"]) assert.ok(existsSync(new URL(`../public/assets/shop/front/${part}.svg`, import.meta.url)));
});
