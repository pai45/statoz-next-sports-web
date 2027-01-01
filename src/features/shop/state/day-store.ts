"use client";

import { useEffect, useSyncExternalStore } from "react";

import { useEconomy, useIsEconomyHydrated } from "@/features/economy";
import { localDateKey } from "@/features/streaks";

import { planDay, type DayPlan, type LookFinder, type LookKey } from "../lib/looks";

/** What is on show today, and whether its shutter has been opened. */
export type ShopDay = DayPlan & { version: 1; day: string; opened: boolean };

const key = "statoz.next.sports-web.shop-day.v1";
const listeners = new Set<() => void>();
let raw: string | null | undefined;
let value: ShopDay | null = null;

const isLook = (look: unknown): look is LookKey => typeof look === "object" && look !== null && typeof (look as LookKey).frameId === "string" && typeof (look as LookKey).playerId === "string";

/** Anything that is not a day comes back as none, and the Shop plans a new one. */
export function coerceDay(saved: unknown): ShopDay | null {
  if (typeof saved !== "object" || saved === null) return null;
  const { version, day, opened, deal, looks } = saved as ShopDay;
  if (version !== 1 || typeof day !== "string" || !(deal === null || isLook(deal)) || !Array.isArray(looks) || !looks.every(isLook)) return null;
  return { version, day, opened: opened === true, deal, looks };
}

function read(): ShopDay | null {
  let now: string | null = null;
  try { now = window.localStorage.getItem(key); } catch { /* A private window without storage keeps the day in memory. */ return value; }
  if (now !== raw) {
    raw = now;
    try { value = coerceDay(JSON.parse(now ?? "null")); } catch { value = null; }
  }
  return value;
}
function write(next: ShopDay) {
  value = next;
  try { raw = JSON.stringify(next); window.localStorage.setItem(key, raw); } catch { /* as above */ }
  for (const listener of listeners) listener();
}
function subscribe(listener: () => void) {
  const other = (event: StorageEvent) => { if (event.key === key) listener(); };
  listeners.add(listener);
  window.addEventListener("storage", other);
  return () => { listeners.delete(listener); window.removeEventListener("storage", other); };
}

export function openDay() {
  const now = read();
  if (now && !now.opened) write({ ...now, opened: true });
}

const everySecond = (listener: () => void) => { const timer = window.setInterval(listener, 1000); return () => window.clearInterval(timer); };
const todayKey = () => localDateKey();

/** Today's show. Null until the browser knows what day it is; a new day brings a new one, also while the page is open. */
export function useShopDay(find: LookFinder): ShopDay | null {
  // A date, so the page is only drawn again at midnight and not with every tick.
  const today = useSyncExternalStore(everySecond, todayKey, () => null);
  const saved = useSyncExternalStore(subscribe, read, () => null);
  const economy = useEconomy();
  const hydrated = useIsEconomyHydrated();
  // A day that names something the Shop no longer has is planned again.
  const good = saved !== null && saved.day === today && [saved.deal, ...saved.looks].every((look) => !look || find(look));
  useEffect(() => {
    if (today && hydrated && !good) write({ version: 1, day: today, opened: false, ...planDay(today, economy, find) });
  }, [today, hydrated, good, economy, find]);
  return good ? saved : null;
}

/** To the next local midnight. */
export function secondsLeft(now: number): number {
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  return Math.max(0, Math.ceil((midnight.getTime() - now) / 1000));
}
