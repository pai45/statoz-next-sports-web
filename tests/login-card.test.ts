import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { flight, poseIn } from "../src/features/auth/signing/card-show";
import { createPen, enough, slip } from "../src/features/auth/signing/ink";
import { isLogin, loginHref } from "../src/features/auth/return-path";

test("the pop-up asks for nothing: it leads to the login page", () => {
  const source = readFileSync(new URL("../src/features/auth/components/login-sheet.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(source, /<input|<form|LoginForm|loginService/);
  assert.match(source, /loginHref\(/);
  for (const path of ["/login", "/login/"]) assert.ok(isLogin(path), path);
  for (const path of [null, "/", "/logins", "/quiz/login"]) assert.ok(!isLogin(path), String(path));
  assert.ok(isLogin(new URL(loginHref("/quiz"), "https://statoz.local").pathname));
});

test("a shaking finger is not a signature, a short scribble is", () => {
  const written = (points: [number, number][]) => {
    const pen = createPen();
    pen.down({ x: points[0][0], y: points[0][1], t: 0 });
    return points.slice(1).reduce((sum, [x, y], at) => sum + (pen.move({ x, y, t: (at + 1) * 16 })?.length ?? 0), 0);
  };
  assert.ok(written([[80, 200], [81, 200], [80, 201], [81, 201]]) < slip);
  const scribble = written([[60, 210], [80, 180], [95, 220], [115, 185], [130, 215]]);
  assert.ok(scribble >= enough, String(scribble));
});

test("the ink is thin where the hand is fast, and has no gaps", () => {
  const line = (step: number) => {
    const pen = createPen();
    pen.down({ x: 0, y: 0, t: 0 });
    return Array.from({ length: 12 }, (_, at) => pen.move({ x: (at + 1) * step, y: 0, t: (at + 1) * 16 })!.mark);
  };
  const slow = line(3), fast = line(40);
  assert.ok(fast.at(-1)![6] < slow.at(-1)![6]);
  for (const marks of [slow, fast]) for (let at = 1; at < marks.length; at++) assert.deepEqual(marks[at].slice(0, 2), marks[at - 1].slice(4, 6));
});

test("the card leaves from where it stood and comes down exactly in its place, face up", () => {
  const from = { x: 195, y: 440, s: 1 }, to = poseIn({ left: 134, top: 217, width: 122, height: 168 });
  assert.deepEqual(flight(from, to, 0), { ...from, turn: 0 });
  const end = flight(from, to, 1);
  assert.ok(Math.abs(end.x - 195) < 1e-9 && Math.abs(end.y - 301) < 1e-9 && Math.abs(end.s - 0.5) < 1e-9);
  assert.equal(end.turn % 360, 0);
});

test("the pop-up cannot scroll, so a focused button never moves the card's place", () => {
  const css = readFileSync(new URL("../src/features/auth/components/login-sheet.module.css", import.meta.url), "utf8");
  assert.match(css.match(/\n\.dialog \{[^}]*\}/)![0], /overflow: clip;/);
});
