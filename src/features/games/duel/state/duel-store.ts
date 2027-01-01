"use client";

import { useSyncExternalStore } from "react";

import { sportOrder, type Sport } from "@/domain/sports";
import { duelLength, resultOf, type DuelMark, type DuelResult } from "../engine/duel";

/**
 * Every Five Questions played in this browser. An answer is saved as it lands, so a
 * duel that is left goes on at its next question and nobody gets a second look.
 */

const storageKey = "statoz.next.sports-web.duels.v1";
const kept = 200;

export type DuelAnswer = DuelMark & { /** Option index, or null when the clock ran out. */ picked: number | null };

export type Duel = {
  id: string;
  /** `friend` is on the list, `link` came in on one, `sent` is waiting for whoever opens it. */
  kind: "friend" | "link" | "sent";
  sport: Sport;
  seed: string;
  startedAt: number;
  /** Empty when it was sent out on a link. */
  opponent: string;
  mine: DuelAnswer[];
  theirs: DuelMark[];
};

export const duelId = (kind: Duel["kind"], seed: string) => `${kind}:${seed}`;
export const isDuelDone = (duel: Duel) => duel.mine.length >= duelLength;
export const duelResult = (duel: Duel): DuelResult | null => (duel.kind === "sent" || !isDuelDone(duel) ? null : resultOf(duel.mine, duel.theirs));

const none: readonly Duel[] = Object.freeze([]);
let cachedRaw: string | null = null;
let cached: readonly Duel[] = none;
/** Holds the record for this session when the browser refuses storage. */
let memoryRaw: string | null = null;
const listeners = new Set<() => void>();

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(storageKey) ?? memoryRaw;
  } catch {
    return memoryRaw;
  }
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const markFrom = (value: unknown): DuelMark | null => (isObject(value) && typeof value.seconds === "number" && Number.isFinite(value.seconds) ? { correct: value.correct === true, seconds: Math.max(0, Math.round(value.seconds)) } : null);
const marksFrom = (value: unknown) => (Array.isArray(value) ? value : []).slice(0, duelLength);

function duelFrom(value: unknown): Duel | null {
  if (!isObject(value)) return null;
  const { id, kind, sport, seed, startedAt, opponent } = value;
  if (typeof id !== "string" || typeof seed !== "string" || typeof startedAt !== "number" || typeof opponent !== "string") return null;
  if (!sportOrder.includes(sport as Sport) || (kind !== "friend" && kind !== "link" && kind !== "sent")) return null;
  const mine = marksFrom(value.mine).flatMap((raw) => {
    const mark = markFrom(raw);
    return mark ? [{ ...mark, picked: isObject(raw) && typeof raw.picked === "number" ? raw.picked : null }] : [];
  });
  return { id, kind, sport: sport as Sport, seed, startedAt, opponent, mine, theirs: marksFrom(value.theirs).map(markFrom).filter((mark) => mark !== null) };
}

function getSnapshot(): readonly Duel[] {
  const raw = readRaw();
  if (raw === cachedRaw) return cached;
  cachedRaw = raw;
  try {
    const value: unknown = raw === null ? null : JSON.parse(raw);
    cached = isObject(value) && Array.isArray(value.duels) ? value.duels.map(duelFrom).filter((duel) => duel !== null) : none;
  } catch {
    cached = none;
  }
  return cached;
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key === storageKey || event.key === null) onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function write(duels: readonly Duel[]): void {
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
export function useDuels(): readonly Duel[] {
  return useSyncExternalStore(subscribe, getSnapshot, () => none);
}

/** Opens a duel, or hands back the one already open under that id. */
export function openDuel(duel: Omit<Duel, "id" | "startedAt" | "mine">): Duel {
  const id = duelId(duel.kind, duel.seed);
  const open = getSnapshot().find((one) => one.id === id);
  if (open) return open;
  const fresh: Duel = { ...duel, id, startedAt: Date.now(), mine: [] };
  write([...getSnapshot(), fresh]);
  return fresh;
}

/** Saves the answer to question `index`. One that is already answered stays as it was. */
export function recordDuelAnswer(id: string, index: number, answer: DuelAnswer): void {
  const duels = getSnapshot();
  const duel = duels.find((one) => one.id === id);
  if (!duel || duel.mine.length !== index || isDuelDone(duel)) return;
  write(duels.map((one) => (one.id === id ? { ...one, mine: [...one.mine, answer] } : one)));
}

/** Finished duels against somebody, as won and lost. */
export function tallyAgainst(duels: readonly Duel[], opponent?: string): { won: number; lost: number } {
  const results = duels.filter((duel) => opponent === undefined || (duel.kind === "friend" && duel.opponent === opponent)).map(duelResult);
  return { won: results.filter((result) => result === "won").length, lost: results.filter((result) => result === "lost").length };
}
