"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";

import { useEconomy } from "@/features/economy";
import { useFantasy } from "@/features/fantasy/state/fantasy-store";
import { todayKey } from "@/features/games/daily/day";
import { useDailyRecords } from "@/features/games/daily/daily-status";
import { useDuelRecord } from "@/features/duels/store";
import { useQuizStats } from "@/features/games/quiz/state/quiz-progress";
import { collectionFromIds } from "@/features/packs/data/collection";
import { usePredictions } from "@/features/predictions/state/prediction-store";

import { datePaid, xpGains, type Paid, type XpGain } from "./xp-gains";

/**
 * The days XP was earned on, and the last level that was celebrated. The XP
 * itself stays with the record that paid it; this only remembers when.
 */
const storageKey = "statoz.next.sports-web.xp-days.v1";

type XpDays = { paid: Paid; /** Null until the first look. */ level: number | null };

const none: XpDays = Object.freeze({ paid: Object.freeze({}) as Paid, level: null });
let cachedRaw: string | null = null;
let cached = none;
/** Stands in when the browser refuses storage. */
let memoryRaw: string | null = null;
const listeners = new Set<() => void>();

function parse(raw: string | null): XpDays {
  if (raw === null) return none;
  try {
    const { paid, level } = JSON.parse(raw) as { paid?: Record<string, unknown>; level?: unknown };
    const days = Object.entries(paid ?? {}).map(([id, parts]) => [id, (Array.isArray(parts) ? parts : []).filter((part): part is [string, number] => Array.isArray(part) && typeof part[0] === "string" && Number.isFinite(part[1]))] as const);
    return { paid: Object.fromEntries(days), level: typeof level === "number" && level >= 1 ? Math.floor(level) : null };
  } catch {
    return none;
  }
}

function getSnapshot(): XpDays {
  let raw = memoryRaw;
  try { raw = window.localStorage.getItem(storageKey) ?? memoryRaw; } catch { /* Keep the one in memory. */ }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parse(raw);
  }
  return cached;
}

function write(next: XpDays): void {
  const raw = JSON.stringify({ version: 1, ...next });
  try {
    window.localStorage.setItem(storageKey, raw);
    memoryRaw = null;
  } catch {
    memoryRaw = raw;
  }
  for (const listener of listeners) listener();
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== storageKey && event.key !== null) return;
    if (event.key === null) memoryRaw = null;
    onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export const useXpDays = () => useSyncExternalStore(subscribe, getSnapshot, () => none);

/** The level has been celebrated, or was there before there was anything to celebrate. */
export const markLevelSeen = (level: number) => { if (getSnapshot().level !== level) write({ ...getSnapshot(), level }); };

/** Everything that ever paid XP. */
export function useXpGains(): XpGain[] {
  const daily = useDailyRecords();
  const arenaXp = useQuizStats().xp;
  const { predictions } = usePredictions();
  const { entries: fantasy } = useFantasy();
  const duels = useDuelRecord();
  const { playerCardIds, actionCardIds } = useEconomy().owned;
  const cardsXp = useMemo(() => collectionFromIds(playerCardIds, actionCardIds).xp, [playerCardIds, actionCardIds]);
  return useMemo(() => xpGains({ daily, arenaXp, predictions, fantasy, duels, cardsXp }), [daily, arenaXp, predictions, fantasy, duels, cardsXp]);
}

/** Writes down the day of whatever was earned since the last look. */
export function useKeepXpDays(gains: readonly XpGain[], ready: boolean): void {
  useEffect(() => {
    if (!ready) return;
    const now = getSnapshot(), paid = datePaid(now.paid, gains, todayKey(), now.level === null);
    if (paid !== now.paid) write({ ...now, paid });
  }, [gains, ready]);
}
