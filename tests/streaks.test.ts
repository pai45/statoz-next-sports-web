import assert from "node:assert/strict";
import test from "node:test";

import { beginDailyQuiz, recordDailyAnswer } from "../src/features/games/daily-quiz/state/daily-quiz-store";
import {
  bestStreak,
  coerceStreakSnapshot,
  currentStreak,
  localDateKey,
  markStreakMilestoneClaimed,
  readStreakSnapshot,
  recordStreakActivity,
  streakStorageKey,
} from "../src/features/streaks/state/streak-store";
import { streakWeek } from "../src/features/streaks/week";

test("the current week runs Monday to Sunday and distinguishes a missed day", () => {
  const week = streakWeek(["2026-11-17", "2026-11-19"], new Date(2026, 10, 20, 13));
  assert.equal(week[0].key, "2026-11-16");
  assert.equal(week[6].key, "2026-11-22");
  assert.deepEqual(week.map(({ status }) => status), [
    "empty", "complete", "missed", "complete", "pending", "upcoming", "upcoming",
  ]);
  const nextWeek = streakWeek(["2026-11-22"], new Date(2026, 10, 23));
  assert.equal(nextWeek[0].key, "2026-11-23");
  assert.equal(nextWeek[0].isToday, true);
});

test("stored progress and unclaimed milestones survive legacy popup removal", () => {
  const history = ["2026-11-10", "2026-11-11", "2026-11-12"];
  const legacy = coerceStreakSnapshot({
    activeDays: { overall: history },
    claimedMilestones: [7],
    announcedMilestones: [7, 25],
    celebrationQueue: [{ kind: "milestone", days: 25 }],
  });
  assert.deepEqual(legacy.activeDays.overall, history);
  assert.deepEqual(legacy.claimedMilestones, [7]);
  assert.deepEqual(legacy.announcedMilestones, [7, 25]);
  assert.equal("celebrationQueue" in legacy, false);
  assert.equal(bestStreak(legacy, "overall"), 3);
  assert.equal(currentStreak(legacy, "overall", new Date(2026, 10, 13)), 3);
  assert.equal(currentStreak(legacy, "overall", new Date(2026, 10, 14)), 0);
});

test("finishing an older quiz across midnight credits one new day and unlocks its reward", (context) => {
  const storage = new Map<string, string>();
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    } },
  });
  context.after(() => {
    if (previousWindow) Object.defineProperty(globalThis, "window", previousWindow);
    else Reflect.deleteProperty(globalThis, "window");
  });
  context.mock.timers.enable({ apis: ["Date"], now: new Date(2026, 10, 22, 23, 59) });
  assert.deepEqual(readStreakSnapshot().activeDays.overall, []);

  const archiveDate = "2026-11-16";
  const sixDays = Array.from({ length: 6 }, (_, offset) => `2026-11-${17 + offset}`);
  storage.set(streakStorageKey, JSON.stringify({ activeDays: { overall: sixDays } }));
  beginDailyQuiz("football", archiveDate, ["question"]);
  context.mock.timers.setTime(new Date(2026, 10, 23, 0, 1).getTime());
  const result = recordDailyAnswer("football", archiveDate, { picked: 0, correct: true, seconds: 2, xp: 10 });
  assert.equal(result?.dayKey, archiveDate);
  assert.equal(result?.completed, true);
  recordStreakActivity("pick");
  recordStreakActivity("predict");

  const snapshot = readStreakSnapshot();
  const today = localDateKey();
  assert.deepEqual(snapshot.activeDays.overall, [...sixDays, today]);
  assert.equal(currentStreak(snapshot, "overall"), 7);
  assert.deepEqual(snapshot.activities[today], ["dailyQuiz", "pick", "predict"]);
  assert.deepEqual(snapshot.announcedMilestones, [7]);
  assert.deepEqual(markStreakMilestoneClaimed(7)?.claimedMilestones, [7]);
  assert.equal(markStreakMilestoneClaimed(7), null);
});
