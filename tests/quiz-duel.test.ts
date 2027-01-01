import assert from "node:assert/strict";
import { test } from "node:test";

import type { DailyRecords } from "@/features/games/daily/daily-status";
import { dayKeyFor } from "@/features/games/daily/day";
import { duelLength, duelQuestions, friendMarks, nameless, newSeed, readChallenge, resultOf, rightIn, writeChallenge, type DuelMark } from "@/features/games/duel/engine/duel";
import { duelId, duelResult, isDuelDone, tallyAgainst, type Duel } from "@/features/games/duel/state/duel-store";
import { quizHistory } from "@/features/games/history/quiz-history";
import type { QuizMode, TriviaQuestion } from "@/features/games/quiz/types";
import { rivalRoster } from "@/mocks/leaderboard";

const marks = (right: string, seconds = 4): DuelMark[] => [...right].map((one) => ({ correct: one === "r", seconds }));
const pools = Object.fromEntries((["easy", "medium", "hard"] as QuizMode[]).map((mode) => [mode, Array.from({ length: 40 }, (_, index) => ({ id: `${mode}-${index}` }) as unknown as TriviaQuestion)]));

test("both players get the same five questions from a seed, and another five from another", () => {
  const ids = (seed: string) => duelQuestions("football", seed, pools).map((question) => question.id);
  assert.equal(ids("abc123").length, duelLength);
  assert.equal(new Set(ids("abc123")).size, duelLength);
  assert.deepEqual(ids("abc123"), ids("abc123"));
  assert.notDeepEqual(ids("abc123"), ids("abc124"));
  assert.match(newSeed(), /^[0-9a-z]{6}$/);
  assert.match(newSeed(() => 0.999999), /^z{6}$/);
});

test("more right answers win, and the faster player when that is level", () => {
  assert.equal(resultOf(marks("rrrww"), marks("rrwww")), "won");
  assert.equal(resultOf(marks("rwwww", 1), marks("rrwww", 15)), "lost");
  assert.equal(resultOf(marks("rrwww", 3), marks("wwwrr", 4)), "won");
  assert.equal(resultOf(marks("rrwww"), marks("wwwrr")), "draw");
});

test("a friend on the list answers a seed one way, and better players do better", () => {
  const names = rivalRoster.map((rival) => rival.name);
  assert.deepEqual(friendMarks(names[0], "abc123"), friendMarks(names[0], "abc123"));
  const seeds = Array.from({ length: 200 }, (_, index) => index.toString(36).padStart(6, "0"));
  const average = (name: string) => seeds.reduce((sum, seed) => sum + rightIn(friendMarks(name, seed)), 0) / seeds.length;
  for (const name of names) {
    const score = average(name);
    assert.ok(score > 1 && score < 4.9, `${name} gets ${score} of 5`);
    for (const { seconds } of friendMarks(name, "abc123")) assert.ok(seconds >= 1 && seconds <= 15);
  }
});

test("a link brings back what was sent, and a broken or altered one is refused", () => {
  const sent = { sport: "cricket" as const, seed: "k3f9az", name: "Priya S. Rao", marks: [...marks("rw", 15), ...marks("rrw", 1)] };
  assert.deepEqual(readChallenge(writeChallenge(sent)), sent);
  assert.equal(readChallenge(writeChallenge({ ...sent, name: "" }))?.name, nameless);
  assert.equal(readChallenge("cricket.k3f9az.1r1r1r1r1r")?.name, nameless);
  assert.equal(readChallenge(`cricket.k3f9az.1r1r1r1r1r.${"x".repeat(400)}`)?.name.length, 20);
  assert.equal(readChallenge("cricket.k3f9az.1r1r1r1r1r.\u202eevil\u0000\n  name")?.name, "evil name");
  for (const code of ["", "broken", "chess.k3f9az.1r1r1r1r1r.A", "cricket.K3F9AZ.1r1r1r1r1r.A", "cricket.k3f9az.1r1r1r1r.A", "cricket.k3f9az.1r1r1r1r1r1r.A", "cricket.k3f9az.1x1r1r1r1r.A"]) assert.equal(readChallenge(code), null, code);
});

const duel = (patch: Partial<Duel>): Duel => ({
  id: duelId(patch.kind ?? "friend", patch.seed ?? "abc123"), kind: "friend", sport: "football", seed: "abc123", opponent: "Kabir",
  startedAt: new Date(2027, 0, 1, 12).getTime(), mine: marks("rrrww").map((mark) => ({ ...mark, picked: 0 })), theirs: marks("rwwww"), ...patch,
});

test("only finished duels count, and one that was sent out has no winner here", () => {
  const half = duel({ seed: "half00", mine: [] }), lost = duel({ seed: "lost00", theirs: marks("rrrrr") }), sent = duel({ kind: "sent", seed: "sent00", opponent: "", theirs: [] });
  assert.equal(isDuelDone(half), false);
  assert.equal(duelResult(sent), null);
  const all = [duel({}), half, lost, sent, duel({ kind: "link", seed: "link00", opponent: "Kabir" })];
  assert.deepEqual(tallyAgainst(all, "Kabir"), { won: 1, lost: 1 });
  assert.deepEqual(tallyAgainst(all), { won: 2, lost: 1 });
});

const answers = (right: string) => [...right].map((one) => ({ picked: 0, correct: one === "r", seconds: 4, xp: 0 }));
const day = (dayKey: string, right: string, completed = true) => ({ dayKey, questionIds: ["a", "b", "c", "d", "e"], answers: answers(right), completed });

test("the history is finished quizzes only, newest day first, and only today's opens", () => {
  const today = "2027-01-01";
  const records = {
    quiz: { bySport: { football: { [today]: day(today, "rrrrr"), "2026-12-30": day("2026-12-30", "rrwww"), "2026-12-31": day("2026-12-31", "rr", false) } } },
    guess: { version: 2, bySport: {}, settled: [] }, bingo: null, whoAreYa: { bySport: {} }, grid: { days: {} }, higherLower: { bySport: {} }, connections: { days: {} },
  } as unknown as DailyRecords;
  const yesterday = new Date(2026, 11, 31, 20);
  const plays = quizHistory(records, [duel({ startedAt: yesterday.getTime() }), duel({ seed: "half00", mine: [] })], today);
  assert.deepEqual(plays.map(({ name, dayKey, score, tone }) => [name, dayKey, score, tone]), [
    ["Daily Quiz", today, "5/5", "hit"],
    ["Five Questions", dayKeyFor(yesterday), "3–1", "hit"],
    ["Daily Quiz", "2026-12-30", "2/5", undefined],
  ]);
  assert.equal(plays[0].href, "/play/daily-quiz/football");
  assert.equal(plays[1].href, "/challenge?duel=friend%3Aabc123");
  assert.equal(plays[2].href, undefined);
});
