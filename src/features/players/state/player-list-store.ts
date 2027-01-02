"use client";

import { useSyncExternalStore } from "react";

/** Players this browser follows or looked at lately, as "sport/id" keys. */
export const playerListKey = "statoz.next.sports-web.players.v1";
const recentLimit = 8;

export type PlayerLists = { followed: string[]; recent: string[] };
const empty: PlayerLists = Object.freeze({ followed: [], recent: [] });
const listeners = new Set<() => void>();
let current: PlayerLists | null = null;

function keys(value: unknown): string[] {
  return Array.isArray(value) ? [...new Set(value.filter((v): v is string => typeof v === "string" && /^[a-z]+\/\d+$/.test(v)))] : [];
}
export function coercePlayerLists(raw: string | null): PlayerLists {
  try {
    const value = JSON.parse(raw ?? "null") as { followed?: unknown; recent?: unknown } | null;
    return { followed: keys(value?.followed), recent: keys(value?.recent).slice(0, recentLimit) };
  } catch {
    return empty;
  }
}
function read(): PlayerLists {
  if (current) return current;
  try { current = coercePlayerLists(window.localStorage.getItem(playerListKey)); } catch { current = empty; }
  return current;
}
function write(next: PlayerLists) {
  current = next;
  try { window.localStorage.setItem(playerListKey, JSON.stringify({ version: 1, ...next })); } catch { /* The session still remembers. */ }
  listeners.forEach(listener => listener());
}
function onStorage(event: StorageEvent) {
  if (event.key !== playerListKey && event.key !== null) return;
  current = null;
  listeners.forEach(listener => listener());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
// It keeps what it has read, and the player can change while no page shows it, so it always listens.
if (typeof window !== "undefined") window.addEventListener?.("storage", onStorage);
export function usePlayerLists() {
  return useSyncExternalStore(subscribe, read, () => empty);
}
export function toggleFollow(key: string) {
  const { followed, recent } = read();
  write({ recent, followed: followed.includes(key) ? followed.filter(k => k !== key) : [key, ...followed] });
}
export function rememberPlayer(key: string) {
  const { followed, recent } = read();
  if (recent[0] !== key) write({ followed, recent: [key, ...recent.filter(k => k !== key)].slice(0, recentLimit) });
}
