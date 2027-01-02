"use client";

import { useSyncExternalStore } from "react";

import { readAuthSession } from "@/features/auth/state/auth-session";
import { dayKeyFor } from "@/features/games/daily/day";
import { hashSeed } from "@/features/games/daily/seeded";
import { rivalRoster } from "@/mocks/leaderboard";

/**
 * Your friends, and the requests that come before. Nobody is a friend because
 * one side says so: you ask and they say yes, or they ask and you do. Every
 * "Add friend" on the site goes through `askFriend`, wherever it stands.
 *
 * Kept in browser storage in one versioned record, with a frozen server
 * snapshot and a `storage` listener so a second tab moves this one.
 */

const storageKey = "statoz.next.sports-web.friends.v1";

export type FriendRequest = { name: string; at: number };
/** How you and somebody stand: `sent` waits for them, `asked` waits for you. */
export type Friendship = "none" | "sent" | "asked" | "friends";

export type FriendsSnapshot = {
  version: 1;
  hydrated: boolean;
  /** Display names, in the order they became friends. */
  friends: readonly string[];
  /** When they did, for the ones who came by a request. */
  since: Readonly<Record<string, number>>;
  /** Your requests that have no answer yet. */
  sent: readonly FriendRequest[];
  /** Who has asked you and has no answer yet. */
  received: readonly string[];
};

/** What is written down. Who is asking you is worked out from it. */
type Saved = Pick<FriendsSnapshot, "friends" | "since" | "sent"> & { /** Everybody who will not ask (again), and when you answered them. */ answered: readonly FriendRequest[] };

const nobody: Saved = Object.freeze({ friends: Object.freeze([]), since: Object.freeze({}), sent: Object.freeze([]), answered: Object.freeze([]) });
const serverSnapshot: FriendsSnapshot = Object.freeze({ version: 1, hydrated: false, friends: nobody.friends, since: nobody.since, sent: nobody.sent, received: Object.freeze([]) });

/* ---- The other side --------------------------------------------------------------
 * There is no server to carry a request to somebody, so these two stand in for
 * them. With one, both go and the requests come from there. */

/** When somebody says yes to you: half a minute to a minute and a half after you asked. */
export const answersAt = ({ name, at }: FriendRequest) => at + 30_000 + (hashSeed(`yes:${name}`) % 60) * 1000;

/** One player asks you at a time, and the next one not before the day after your answer. */
function asking({ friends, sent, answered }: Saved, now: number): readonly string[] {
  if (!readAuthSession().isAuthenticated) return serverSnapshot.received;
  if (answered.some(({ at }) => dayKeyFor(new Date(at)) === dayKeyFor(new Date(now)))) return serverSnapshot.received;
  const known = new Set([...friends, ...sent.map(({ name }) => name), ...answered.map(({ name }) => name)]);
  const order = (name: string) => hashSeed(`asks you:${name}`);
  return rivalRoster.map(({ name }) => name).filter((name) => !known.has(name)).sort((a, b) => order(a) - order(b)).slice(0, 1);
}

/* ---- The record ------------------------------------------------------------------ */

let saved: Saved | null = null;
let current: FriendsSnapshot | null = null;
let timer: number | undefined;
const listeners = new Set<() => void>();

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
/** A name can only be there once; a second one would rank twice on the board. */
const names = (value: unknown): string[] => (Array.isArray(value) ? [...new Set(value.filter((entry): entry is string => typeof entry === "string"))] : []);
const requests = (value: unknown): FriendRequest[] =>
  Array.isArray(value) ? value.flatMap((entry) => (isObject(entry) && typeof entry.name === "string" && typeof entry.at === "number" ? [{ name: entry.name, at: entry.at }] : [])) : [];

function read(): Saved {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(storageKey) ?? "null");
    if (!isObject(value)) return nobody;
    const friends = names(value.friends);
    const since = Object.fromEntries(Object.entries(isObject(value.since) ? value.since : {}).filter((entry): entry is [string, number] => typeof entry[1] === "number"));
    return { friends, since, sent: requests(value.sent).filter(({ name }) => !friends.includes(name)), answered: requests(value.answered) };
  } catch {
    // A private window refusing storage keeps this session in memory.
    return nobody;
  }
}

const without = <Entry extends { name: string }>(list: readonly Entry[], name: string) => list.filter((entry) => entry.name !== name);

function joined(record: Saved, name: string, at: number): Saved {
  return { ...record, friends: record.friends.includes(name) ? record.friends : [...record.friends, name], since: { ...record.since, [name]: at }, sent: without(record.sent, name) };
}

/** Requests whose answer has come by now are friends. */
function settled(record: Saved, now: number): Saved {
  return record.sent.filter((request) => answersAt(request) <= now).sort((a, b) => answersAt(a) - answersAt(b)).reduce((next, request) => joined(next, request.name, answersAt(request)), record);
}

/** Takes this as how things stand, and looks again when the next answer is due. */
function take(record: Saved): FriendsSnapshot {
  const now = Date.now();
  saved = settled(record, now);
  const { friends, since, sent } = saved;
  current = { version: 1, hydrated: true, friends, since, sent, received: asking(saved, now) };
  window.clearTimeout(timer);
  timer = sent.length ? window.setTimeout(() => { take(saved ?? read()); notify(); }, Math.max(0, Math.min(...sent.map(answersAt)) - now) + 50) : undefined;
  return current;
}

function getSnapshot(): FriendsSnapshot {
  if (typeof window === "undefined") return serverSnapshot;
  return current ?? take(read());
}

function notify(): void {
  for (const listener of listeners) listener();
}

/** Changes what is written down, starting from how it stands this moment. */
function change(next: (record: Saved, now: number) => Saved): void {
  const now = Date.now(), before = settled(saved ?? read(), now), after = next(before, now);
  take(after);
  try {
    window.localStorage.setItem(storageKey, JSON.stringify({ version: 1, ...after }));
  } catch {
    // Storage refused; the list still stands for this session.
  }
  notify();
}

function onStorage(event: StorageEvent): void {
  if (event.key === storageKey || event.key === null) {
    take(read());
    notify();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
// It keeps what it has read, and the player can change while no page shows it, so it always listens.
if (typeof window !== "undefined") window.addEventListener?.("storage", onStorage);

export function useFriends(): FriendsSnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, () => serverSnapshot);
}

export function readFriends(): FriendsSnapshot {
  return getSnapshot();
}

export function friendshipWith({ friends, sent, received }: FriendsSnapshot, name: string): Friendship {
  return friends.includes(name) ? "friends" : received.includes(name) ? "asked" : sent.some((request) => request.name === name) ? "sent" : "none";
}

/** Sends somebody a request. If they have already asked you, this is your yes. */
export function askFriend(name: string): void {
  const stands = friendshipWith(getSnapshot(), name);
  if (stands === "asked") answerRequest(name, true);
  else if (stands === "none") change((record, now) => ({ ...record, sent: [...record.sent, { name, at: now }] }));
}

/** Takes your request back. One that was answered in the meantime has made a friend. */
export function cancelRequest(name: string): void {
  change((record) => ({ ...record, sent: without(record.sent, name) }));
}

/** Your answer to somebody who asked. They are not told of a no. */
export function answerRequest(name: string, yes: boolean): void {
  if (!getSnapshot().received.includes(name)) return;
  change((record, now) => {
    const told = { ...record, answered: [...without(record.answered, name), { name, at: now }] };
    return yes ? joined(told, name, now) : told;
  });
}

/** For when both sides have said yes in another way: they came in on your invite. A button calls `askFriend`. */
export function becomeFriends(name: string): void {
  if (getSnapshot().received.includes(name)) answerRequest(name, true);
  else if (!getSnapshot().friends.includes(name)) change((record, now) => joined(record, name, now));
}

/** Ends it for both. To be friends again, one of you has to ask. */
export function removeFriend(name: string): void {
  if (!getSnapshot().friends.includes(name)) return;
  change((record) => ({
    ...record,
    friends: record.friends.filter((friend) => friend !== name),
    since: Object.fromEntries(Object.entries(record.since).filter(([friend]) => friend !== name)),
    // They do not come asking by themselves, and somebody else who is asking goes on waiting.
    answered: [...without(record.answered, name), { name, at: 0 }],
  }));
}

export function resetFriends(): void {
  try {
    window.localStorage.removeItem(storageKey);
  } catch {
    // Nothing to do; the next read falls back to an empty list.
  }
  window.clearTimeout(timer);
  saved = current = null;
  notify();
}
