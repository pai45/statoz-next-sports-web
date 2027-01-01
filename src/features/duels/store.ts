"use client";

import { useMemo, useSyncExternalStore } from "react";

import { dayKeyFor } from "@/features/games/daily/day";
import { rightIn, type DuelResult } from "@/features/games/duel/engine/duel";
import { duelResult, useDuels, type Duel } from "@/features/games/duel/state/duel-store";
import type { GameId } from "@/features/games/types";

/**
 * Duels on something that is played anyway: a quiz of the day, a match's
 * questions or a fantasy team. Your side is whatever you gave there, so one
 * set of answers serves every duel on it and is never kept twice. Only what
 * you have seen the end of is written down. Five Questions, which is a duel
 * from the start, keeps its own record in the quiz duel's store.
 */

const storageKey = "statoz.next.sports-web.friend-duels.v1";
const kept = 200;

export type DuelOn =
  | { kind: "daily"; game: GameId; day: string }
  | { kind: "match"; matchId: string; quizId: string }
  | { kind: "fantasy"; matchId: string };

export type DuelEnd = { at: number; /** As they are shown: "8", "365", "3". */ mine: string; theirs: string; result: DuelResult };
export type FriendDuel = { id: string; friend: string; on: DuelOn; startedAt: number; end?: DuelEnd };

const keyOf = (on: DuelOn) => (on.kind === "daily" ? `${on.game}:${on.day}` : on.kind === "match" ? `${on.matchId}:${on.quizId}` : `${on.matchId}:fantasy`);
export const duelIdFor = (friend: string, on: DuelOn) => `${friend}|${keyOf(on)}`;

const none: readonly FriendDuel[] = Object.freeze([]);
let cachedRaw: string | null = null;
let cached = none;
/** Stands in when the browser refuses storage. */
let memoryRaw: string | null = null;
const listeners = new Set<() => void>();

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const isText = (value: unknown): value is string => typeof value === "string";

function onFrom(value: unknown): DuelOn | null {
  if (!isObject(value)) return null;
  const { kind, game, day, matchId, quizId } = value;
  if (kind === "daily" && isText(game) && isText(day)) return { kind, game: game as GameId, day };
  if (kind === "match" && isText(matchId) && isText(quizId)) return { kind, matchId, quizId };
  return kind === "fantasy" && isText(matchId) ? { kind, matchId } : null;
}

function duelFrom(value: unknown): FriendDuel[] {
  if (!isObject(value) || !isText(value.friend) || typeof value.startedAt !== "number") return [];
  const on = onFrom(value.on), { friend, startedAt, end } = value;
  if (!on) return [];
  const over = isObject(end) && typeof end.at === "number" && isText(end.mine) && isText(end.theirs) && ["won", "lost", "draw"].includes(end.result as string) ? (end as DuelEnd) : undefined;
  return [{ id: duelIdFor(friend, on), friend, on, startedAt, end: over }];
}

function getSnapshot(): readonly FriendDuel[] {
  let raw = memoryRaw;
  try { raw = window.localStorage.getItem(storageKey) ?? memoryRaw; } catch { /* Keep the one in memory. */ }
  if (raw === cachedRaw) return cached;
  cachedRaw = raw;
  try {
    const value: unknown = raw === null ? null : JSON.parse(raw);
    cached = isObject(value) && Array.isArray(value.duels) ? value.duels.flatMap(duelFrom) : none;
  } catch {
    cached = none;
  }
  return cached;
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

function write(duels: readonly FriendDuel[]): void {
  const raw = JSON.stringify({ version: 1, duels: duels.slice(-kept) });
  try {
    window.localStorage.setItem(storageKey, raw);
    memoryRaw = null;
  } catch {
    memoryRaw = raw;
  }
  for (const listener of listeners) listener();
}

/** Oldest first. */
export const useFriendDuels = () => useSyncExternalStore(subscribe, getSnapshot, () => none);

/** One duel with somebody on one thing: asking again changes nothing. */
export function startDuel(friend: string, on: DuelOn, now = Date.now()): FriendDuel {
  const id = duelIdFor(friend, on), open = getSnapshot().find((one) => one.id === id);
  if (open) return open;
  const fresh: FriendDuel = { id, friend, on, startedAt: now };
  write([...getSnapshot(), fresh]);
  return fresh;
}

/** You have seen how it ended. */
export function endDuel(duel: FriendDuel, end: DuelEnd): void {
  const all = getSnapshot(), there = all.find((one) => one.id === duel.id);
  if (there?.end) return;
  write(there ? all.map((one) => (one === there ? { ...one, end } : one)) : [...all, { ...duel, end }]);
}

/* ---- Every duel there is, as one record ---------------------------------------- */

export type DuelRecord = { five: readonly Duel[]; others: readonly FriendDuel[] };

export function useDuelRecord(): DuelRecord {
  const five = useDuels(), others = useFriendDuels();
  return useMemo(() => ({ five, others }), [five, others]);
}

/** One that is over, whatever it was on. */
export type PastDuel = { id: string; friend: string; at: number; result: DuelResult; mine: string; theirs: string; /** Without it, Five Questions. */ on?: DuelOn };

/** Oldest first. */
export function pastDuels({ five, others }: DuelRecord): PastDuel[] {
  return [
    ...five.flatMap((duel) => { const result = duelResult(duel); return result && duel.opponent ? [{ id: duel.id, friend: duel.opponent, at: duel.startedAt, result, mine: String(rightIn(duel.mine)), theirs: String(rightIn(duel.theirs)) }] : []; }),
    ...others.flatMap(({ id, friend, on, end }) => (end ? [{ id, friend, on, ...end }] : [])),
  ].sort((a, b) => a.at - b.at);
}

export function tallyWith(past: readonly PastDuel[], friend: string): { won: number; lost: number; drawn: number } {
  const count = (result: DuelResult) => past.filter((one) => one.friend === friend && one.result === result).length;
  return { won: count("won"), lost: count("lost"), drawn: count("draw") };
}

/** What the first win of a day against somebody pays. The next ones that day are for the honour. */
export const duelWinXp = 10;

export function duelGains(record: DuelRecord): { id: string; opponent: string; day: string; xp: number }[] {
  const gains = new Map<string, { id: string; opponent: string; day: string; xp: number }>();
  for (const { friend, at, result } of pastDuels(record)) {
    const day = dayKeyFor(new Date(at)), id = `duel:${day}:${friend}`;
    if (result === "won" && !gains.has(id)) gains.set(id, { id, opponent: friend, day, xp: duelWinXp });
  }
  return [...gains.values()];
}
