import assert from "node:assert/strict";
import test from "node:test";

import { signInLocal, signOut } from "../src/features/auth/state/auth-session";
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
import { air, kindle, type Fire } from "../src/features/streaks/fire";
import { claimLabel, rewardName, rewardStanding, rewardStops, stretchDone } from "../src/features/streaks/road";
import { monthsOnRecord, streakMonth, streakWeek } from "../src/features/streaks/week";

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

test("a guest's streak moves into the account at the first login, and to nobody after that", (context) => {
  const storage = new Map<string, string>();
  const before = ["window", "StorageEvent"].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const);
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      dispatchEvent: () => true,
      localStorage: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
        removeItem: (key: string) => storage.delete(key),
      },
    },
  });
  Object.defineProperty(globalThis, "StorageEvent", { configurable: true, value: class {} });
  context.after(() => {
    for (const [name, descriptor] of before) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
  });
  context.mock.timers.enable({ apis: ["Date"], now: new Date(2026, 10, 1, 12) });
  const wallet = "statoz.next.sports-web.economy.v1";

  // A week as a guest: the reward is reached, but there is no account to pay it to yet.
  for (let day = 1; day <= 7; day += 1) {
    context.mock.timers.setTime(new Date(2026, 10, day, 12).getTime());
    recordStreakActivity("dailyQuiz");
  }
  storage.set(wallet, "guest coins");
  const guest = readStreakSnapshot();
  assert.equal(currentStreak(guest, "overall"), 7);
  const quizzes = "statoz.next.sports-web.daily-quiz.v1", duels = "statoz.next.sports-web.duels.v1", friends = "statoz.next.sports-web.friends.v1";
  storage.set(quizzes, "guest quizzes").set(duels, "guest duels").set(friends, "guest friends");

  signInLocal("First@Example.test");
  assert.deepEqual(readStreakSnapshot(), guest);
  assert.deepEqual([quizzes, duels, friends].map((key) => storage.get(key)), ["guest quizzes", "guest duels", undefined], "the quizzes behind the streak come too");
  assert.deepEqual(rewardStops(readStreakSnapshot(), 7)[0].state, "ready");
  assert.equal(storage.has(wallet), false, "coins do not come along");
  // The next day goes on from there.
  context.mock.timers.setTime(new Date(2026, 10, 8, 12).getTime());
  recordStreakActivity("dailyQuiz");
  assert.equal(currentStreak(readStreakSnapshot(), "overall"), 8);

  // Someone else on the same browser starts from nothing, and the first player finds theirs again.
  signOut();
  signInLocal("second@example.test");
  assert.deepEqual(readStreakSnapshot().activeDays.overall, []);
  assert.deepEqual([quizzes, duels].map((key) => storage.has(key)), [false, false]);
  signOut();
  signInLocal("first@example.test");
  assert.equal(currentStreak(readStreakSnapshot(), "overall"), 8);
  assert.equal(storage.get(quizzes), "guest quizzes");
});

test("days played one after the other are chained, but never past the end of a row or a month", () => {
  const played = ["2026-11-27", "2026-11-28", "2026-11-29", "2026-11-30", "2026-12-01"];
  const chained = (days: { key: string; joined: boolean }[]) => days.filter(({ joined }) => joined).map(({ key }) => key);
  const december = new Date(2026, 11, 1, 9);
  assert.deepEqual(chained(streakWeek(played, december)), ["2026-11-30"]);
  // The 29th is a Sunday and the 30th is November's last day.
  assert.deepEqual(chained(streakMonth(played, december, 1).days), ["2026-11-27", "2026-11-28"]);
});

test("the calendar opens on this month and goes back to the first day played", () => {
  const { first, lead, days } = streakMonth(["2026-11-30"], new Date(2027, 1, 14, 23), 1);
  assert.deepEqual([first.getFullYear(), first.getMonth(), lead, days.length], [2027, 0, 4, 31]);
  assert.equal(days[0].status, "missed");
  assert.equal(streakMonth([], new Date(2028, 1, 29)).days.length, 29);
  assert.equal(monthsOnRecord(["2027-01-02", "2026-11-30"], new Date(2027, 1, 14)), 3);
  assert.equal(monthsOnRecord([], new Date(2027, 1, 14)), 0);
});

test("every reward says where the player stands with it", () => {
  const stops = rewardStops({ announcedMilestones: [7, 25], claimedMilestones: [7] }, 30);
  assert.deepEqual(stops.map(({ state }) => state), ["claimed", "ready", "next", "ahead", "ahead", "ahead"]);
  assert.deepEqual(stops.map(({ milestone }) => rewardName(milestone)), ["250 Oz", "750 Oz", "Gold card", "Platinum card", "Gold pack", "Elite pack"]);
  assert.deepEqual(stops.slice(0, 3).map((stop) => rewardStanding(stop, 30)), ["claimed", "ready to claim", "in 20 days"]);
  assert.equal(rewardStanding(stops[2], 49), "in 1 day");
  assert.deepEqual(stops.slice(1, 3).map(({ milestone }) => claimLabel(milestone)), ["Claim 750 Oz", "Claim gold card"]);
  // A lost streak keeps what it earned, and looks to the first reward it never reached.
  assert.equal(rewardStops({ announcedMilestones: [7], claimedMilestones: [7] }, 0).find(({ state }) => state === "next")?.milestone.days, 25);
  assert.equal(rewardStops({ announcedMilestones: [7, 25, 50, 100, 250, 365], claimedMilestones: [] }, 400).some(({ state }) => state === "next"), false);
});

test("the road burns stretch by stretch", () => {
  assert.deepEqual([0, 1, 2].map((index) => stretchDone(index, 16)), [1, 0.5, 0]);
  assert.equal(stretchDone(0, 0), 0);
  assert.equal(stretchDone(5, 900), 1);
});

/** Burns a fire for some seconds and measures it once it has settled: how bright it is, and how high. */
function watch(fire: ReturnType<typeof kindle>, seconds: number) {
  let glow = 0;
  let height = 0;
  const steps = Math.round(seconds * 60);
  for (let step = 0; step < steps; step += 1) {
    fire.step();
    if (step < steps / 2) continue;
    let top = 0;
    fire.heat.forEach((heat, cell) => {
      assert.ok(heat >= 0 && heat < 2, `heat ${heat}`);
      if (heat >= 0.1) top = Math.max(top, Math.floor(cell / (air.width + 2)));
    });
    glow += (fire.glow * 2) / steps;
    height += (top * 2) / steps;
  }
  return { glow, height };
}

test("the fire says how the streak stands: high once today is played, low while it is not, out without one", () => {
  const seen = Object.fromEntries((["lit", "low", "out"] as Fire[]).map((state) => [state, watch(kindle(7, state), 6)]));
  assert.ok(seen.lit.height > 34 && seen.lit.height < 62, `lit ${seen.lit.height}`);
  assert.ok(seen.low.height < seen.lit.height * 0.75, `low ${seen.low.height}`);
  assert.ok(seen.low.glow < seen.lit.glow / 2 && seen.low.glow > 0.2, `low ${seen.low.glow}`);
  assert.ok(seen.out.glow < seen.low.glow / 2, `out ${seen.out.glow}`);
  // It can be fed and put out while it burns.
  const fire = kindle(3, "low");
  watch(fire, 2);
  fire.flare(1);
  fire.burn("lit");
  assert.ok(watch(fire, 4).height > 34);
  fire.burn("out");
  assert.ok(watch(fire, 8).glow < seen.low.glow / 2);
});

test("the fire never plays the same moment twice", () => {
  const fire = kindle(11, "lit");
  const moments: Float32Array[] = [];
  for (let step = 0; step < 60 * 20; step += 1) {
    fire.step();
    if (step >= 60 && step % 12 === 0) moments.push(fire.heat.slice());
  }
  const apart = (a: Float32Array, b: Float32Array) => a.reduce((sum, heat, cell) => sum + Math.abs(heat - b[cell]), 0);
  let closest = Infinity;
  let total = 0;
  let pairs = 0;
  moments.forEach((moment, index) => {
    for (let other = index + 3; other < moments.length; other += 1) {
      const distance = apart(moment, moments[other]);
      closest = Math.min(closest, distance);
      total += distance;
      pairs += 1;
    }
  });
  // Something that loops would come back to nothing at all between them.
  assert.ok(closest > (total / pairs) * 0.15, `closest ${closest} of ${total / pairs}`);
  // Two players, or the same player tomorrow, do not see the same fire either.
  assert.notDeepEqual(kindleFor(1), kindleFor(2));
});

function kindleFor(seed: number) {
  const fire = kindle(seed, "lit");
  for (let step = 0; step < 90; step += 1) fire.step();
  return [...fire.heat];
}
