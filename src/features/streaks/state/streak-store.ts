"use client";

import { useSyncExternalStore } from "react";

import { streakMilestones } from "../data/milestones";
import {
  streakActivities,
  streakCategories,
  type StreakActivity,
  type StreakCategory,
  type StreakCelebration,
  type StreakRecordResult,
  type StreakSnapshot,
} from "../types";

export const streakStorageKey = "statoz.next.sports-web.streaks.v1";
const presentationKey = `${streakStorageKey}:presented`;

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedValue: StreakSnapshot | null = null;
let midnightTimer: ReturnType<typeof setTimeout> | null = null;
let observedDay: string;
let pendingCelebration: StreakCelebration | null = null;

function emptyDays(): Record<StreakCategory, string[]> {
  return {
    overall: [],
    predict: [],
    pick: [],
    games: [],
    pitchDuel: [],
    penaltyShootout: [],
  };
}

const serverSnapshot: StreakSnapshot = Object.freeze({
  version: 1,
  activeDays: Object.freeze(emptyDays()) as Record<StreakCategory, string[]>,
  activities: Object.freeze({}) as Record<string, StreakActivity[]>,
  claimedMilestones: Object.freeze([]) as unknown as number[],
  announcedMilestones: Object.freeze([]) as unknown as number[],
});

export function localDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function localDateFromKey(key: string): Date | null {
  if (!datePattern.test(key)) return null;
  const [year, month, day] = key.split("-").map(Number);
  const date = new Date(year, month - 1, day, 12);
  return localDateKey(date) === key ? date : null;
}

export function addLocalCalendarDays(date: Date, amount: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  next.setDate(next.getDate() + amount);
  return next;
}

function uniqueDateList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((item): item is string => typeof item === "string" && localDateFromKey(item) !== null))].sort();
}

function integerList(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((item): item is number => typeof item === "number" && Number.isInteger(item) && item > 0))].sort((a, b) => a - b);
}

function isActivity(value: unknown): value is StreakActivity {
  return typeof value === "string" && streakActivities.some((item) => item === value);
}

export function coerceStreakSnapshot(value: unknown): StreakSnapshot {
  const record = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const rawDays = record.activeDays && typeof record.activeDays === "object" ? record.activeDays as Record<string, unknown> : {};
  const activeDays = emptyDays();
  for (const category of streakCategories) activeDays[category] = uniqueDateList(rawDays[category]);

  const activities: Record<string, StreakActivity[]> = {};
  if (record.activities && typeof record.activities === "object") {
    for (const [key, entries] of Object.entries(record.activities as Record<string, unknown>)) {
      if (!localDateFromKey(key) || !Array.isArray(entries)) continue;
      const safe = [...new Set(entries.filter(isActivity))];
      if (safe.length) activities[key] = safe;
    }
  }
  return {
    version: 1,
    activeDays,
    activities,
    claimedMilestones: integerList(record.claimedMilestones),
    announcedMilestones: integerList(record.announcedMilestones),
  };
}

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(streakStorageKey);
  } catch {
    return null;
  }
}

function getSnapshot(): StreakSnapshot {
  const raw = readRaw();
  if (raw === cachedRaw && cachedValue) return cachedValue;
  cachedRaw = raw;
  if (raw === null) {
    cachedValue = coerceStreakSnapshot(null);
    return cachedValue;
  }
  try {
    cachedValue = coerceStreakSnapshot(JSON.parse(raw));
  } catch {
    cachedValue = coerceStreakSnapshot(null);
  }
  return cachedValue;
}

function notify(): void {
  for (const listener of listeners) listener();
}

function refreshDay(): void {
  const day = localDateKey();
  if (day !== observedDay) {
    observedDay = day;
    // The persisted history is unchanged, but date-based subscribers must recompute.
    if (cachedValue) cachedValue = { ...cachedValue };
    notify();
  }
  scheduleMidnight();
}

function scheduleMidnight(): void {
  if (midnightTimer) clearTimeout(midnightTimer);
  if (!listeners.size) return;
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 50);
  midnightTimer = setTimeout(refreshDay, Math.max(50, next.getTime() - now.getTime()));
}

function onStorage(event: StorageEvent): void {
  if (event.key === null) pendingCelebration = null;
  if (event.key === streakStorageKey || event.key === null) notify();
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  if (listeners.size === 1) {
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", refreshDay);
    document.addEventListener("visibilitychange", refreshDay);
    refreshDay();
  }
  return () => {
    listeners.delete(onChange);
    if (listeners.size) return;
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("focus", refreshDay);
    document.removeEventListener("visibilitychange", refreshDay);
    if (midnightTimer) clearTimeout(midnightTimer);
    midnightTimer = null;
  };
}

function write(snapshot: StreakSnapshot): StreakSnapshot {
  const raw = JSON.stringify(snapshot);
  try {
    window.localStorage.setItem(streakStorageKey, raw);
    cachedRaw = raw;
  } catch {
    cachedRaw = readRaw();
  }
  cachedValue = snapshot;
  notify();
  return snapshot;
}

export function readStreakSnapshot(): StreakSnapshot {
  if (typeof window === "undefined") return serverSnapshot;
  return getSnapshot();
}

export function useStreakSnapshot(): StreakSnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, () => serverSnapshot);
}

export function useIsStreakHydrated(): boolean {
  return useSyncExternalStore(() => () => {}, () => true, () => false);
}

export function currentStreak(snapshot: StreakSnapshot, category: StreakCategory, now = new Date()): number {
  const days = new Set(snapshot.activeDays[category]);
  const today = localDateKey(now);
  const yesterday = localDateKey(addLocalCalendarDays(now, -1));
  const anchor = days.has(today) ? today : days.has(yesterday) ? yesterday : null;
  if (!anchor) return 0;
  let count = 0;
  let cursor = localDateFromKey(anchor);
  while (cursor && days.has(localDateKey(cursor))) {
    count += 1;
    cursor = addLocalCalendarDays(cursor, -1);
  }
  return count;
}

export function bestStreak(snapshot: StreakSnapshot, category: StreakCategory): number {
  const days = snapshot.activeDays[category].map(localDateFromKey).filter((date): date is Date => date !== null).sort((a, b) => a.getTime() - b.getTime());
  let best = 0;
  let run = 0;
  let previous: Date | null = null;
  for (const date of days) {
    run = previous && localDateKey(addLocalCalendarDays(previous, 1)) === localDateKey(date) ? run + 1 : 1;
    best = Math.max(best, run);
    previous = date;
  }
  return best;
}

function categoriesFor(activity: StreakActivity): StreakCategory[] {
  if (activity === "pitchDuel") return ["overall", "games", "pitchDuel"];
  if (activity === "penaltyShootout") return ["overall", "games", "penaltyShootout"];
  if (activity === "guessPlayer" || activity === "dailyQuiz" || activity === "bingo" || activity === "whoAreYa" || activity === "grid" || activity === "higherLower" || activity === "connections") return ["overall", "games"];
  return ["overall", activity];
}

export function recordStreakActivity(activity: StreakActivity, date?: Date): StreakRecordResult {
  const now = new Date();
  const completedAt = date ?? now;
  const today = localDateKey(now);
  const current = readStreakSnapshot();
  if (Number.isNaN(completedAt.getTime())) return { ok: false, reason: "invalid-date", snapshot: current };
  const dateKey = localDateKey(completedAt);
  if (dateKey > today) return { ok: false, reason: "future", snapshot: current };
  if ((current.activities[dateKey] ?? []).includes(activity)) return { ok: true, changed: false, snapshot: current };

  const firstToday = dateKey === today && !current.activeDays.overall.includes(today);
  const activeDays = { ...current.activeDays };
  for (const category of categoriesFor(activity)) {
    activeDays[category] = [...new Set([...activeDays[category], dateKey])].sort();
  }
  const activities = { ...current.activities, [dateKey]: [...new Set([...(current.activities[dateKey] ?? []), activity])] };
  const draft: StreakSnapshot = { ...current, activeDays, activities };

  if (firstToday) {
    const streak = currentStreak(draft, "overall", now);
    const milestone = streakMilestones.find((item) => item.days === streak && !current.announcedMilestones.includes(item.days));
    if (milestone) draft.announcedMilestones = [...current.announcedMilestones, milestone.days].sort((a, b) => a - b);
    pendingCelebration = { date: today, streak, milestone };
  }

  return { ok: true, changed: true, snapshot: write(draft) };
}

export function usePendingStreakCelebration(): StreakCelebration | null {
  return useSyncExternalStore(subscribe, () => pendingCelebration, () => null);
}

// Only the tab that completed the activity can offer its live celebration.
// Serialize presentation if two tabs finish their first task at the same time.
export function presentStreakCelebration(celebration: StreakCelebration, open: () => boolean): void {
  const present = () => {
    if (pendingCelebration !== celebration) return;
    let alreadyPresented = false;
    try {
      alreadyPresented = window.localStorage.getItem(presentationKey) === celebration.date;
    } catch {
      // The live event still deduplicates within this tab.
    }
    if (!alreadyPresented) {
      if (!open()) return;
      try {
        window.localStorage.setItem(presentationKey, celebration.date);
      } catch {
        // The celebration can continue with storage disabled.
      }
    }
    pendingCelebration = null;
    notify();
  };
  if (navigator.locks) void navigator.locks.request(presentationKey, present).catch(present);
  else present();
}

export function markStreakMilestoneClaimed(days: number): StreakSnapshot | null {
  const current = readStreakSnapshot();
  if (!current.announcedMilestones.includes(days) || current.claimedMilestones.includes(days)) return null;
  return write({
    ...current,
    claimedMilestones: [...current.claimedMilestones, days].sort((a, b) => a - b),
  });
}

