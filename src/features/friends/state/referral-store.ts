"use client";

import { useSyncExternalStore } from "react";

import { settleCoinReward } from "@/features/economy";

import { becomeFriends } from "./friends-store";

/**
 * The invite you sent, and who came in on it. There is no server to say that
 * somebody joined, so the first invite you share is answered once: somebody
 * from the roster has joined the next time you come back. Their place on your
 * list and the coins are given when that has been seen.
 */
const storageKey = "statoz.next.sports-web.invites.v1";

/** What one friend joining is worth. */
export const inviteCoins = 500;
/** Nobody joins while you are still looking at the ticket. */
const answerAfterMs = 60_000;

export type Invites = { sentAt?: number; joined?: string };

const none: Invites = Object.freeze({});
let cachedRaw: string | null = null;
let cached = none;
let memoryRaw: string | null = null;
const listeners = new Set<() => void>();

function getSnapshot(): Invites {
  let raw = memoryRaw;
  try { raw = window.localStorage.getItem(storageKey) ?? memoryRaw; } catch { /* Keep the one in memory. */ }
  if (raw === cachedRaw) return cached;
  cachedRaw = raw;
  try {
    const { sentAt, joined } = (raw ? JSON.parse(raw) : {}) as Record<string, unknown>;
    cached = { sentAt: typeof sentAt === "number" ? sentAt : undefined, joined: typeof joined === "string" ? joined : undefined };
  } catch {
    cached = none;
  }
  return cached;
}

function subscribe(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== storageKey && event.key !== null) return;
    if (event.key === null) memoryRaw = null;
    onChange();
  };
  listeners.add(onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function write(next: Invites): void {
  const raw = JSON.stringify({ version: 1, ...next });
  try {
    window.localStorage.setItem(storageKey, raw);
    memoryRaw = null;
  } catch {
    memoryRaw = raw;
  }
  for (const listener of listeners) listener();
}

export const useInvites = () => useSyncExternalStore(subscribe, getSnapshot, () => none);

export function noteInviteSent(now = Date.now()): void {
  if (getSnapshot().sentAt === undefined) write({ sentAt: now });
}

/** The invite has had its answer, and nobody has been told yet. */
export const isAnswered = ({ sentAt, joined }: Invites, now: number) => sentAt !== undefined && joined === undefined && now - sentAt > answerAfterMs;

/** They are your friend now, and the coins are yours. Once. */
export function welcomeFriend(name: string): void {
  const invites = getSnapshot();
  if (invites.joined !== undefined) return;
  write({ ...invites, joined: name });
  becomeFriends(name);
  settleCoinReward({ id: "friend-joined", coins: inviteCoins, title: "FRIEND JOINED", subtitle: name });
}

/** The player's own invite link, built from their code. */
export const inviteLink = (tag: string) => `https://play.statoz.app/invite?ref=${tag}`;
