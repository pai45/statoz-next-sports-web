"use client";

import { useSyncExternalStore } from "react";

import type { AuthSessionSnapshot, AuthStatus } from "../types";
import { withGuestPlays } from "./guest-plays";

const storageKey = "statoz.next.sports-web.auth.v2";
const accountDirectoryKey = "statoz.next.sports-web.accounts.v1";
const activeDataOwnerKey = "statoz.next.sports-web.account-data-owner.v1";
const streakKey = "statoz.next.sports-web.streaks.v1";

/* The quizzes, which a guest plays as well. */
const quizKeys = [
  "statoz.next.sports-web.guessplayer.v1",
  "statoz.next.sports-web.daily-quiz.v1",
  "statoz.next.sports-web.higher-lower.v1",
  "statoz.next.sports-web.who-are-ya.v1",
  "statoz.next.sports-web.football-grid.v1",
  "statoz.next.sports-web.connections.v1",
  "statoz.next.sports-web.footballbingo.v1",
  "statoz.next.sports-web.duels.v1",
] as const;

/* Every browser-local record that belongs to a player: a new store goes on this
 * list, or a guest sees it after the player has logged out. Keeping it here lets the
 * lightweight local auth shim switch accounts without forcing each feature
 * store to know about authentication. */
const playerStorageKeys = [
  "statoz.next.sports-web.profile.v1",
  "statoz.next.sports-web.economy.v1",
  "statoz.next.sports-web.packs.v1",
  "statoz.next.sports-web.decks.v1",
  "statoz.next.sports-web.decks.v2",
  "statoz.next.sports-web.picks.v1",
  "statoz.next.sports-web.footballchess.v1",
  "statoz.next.sports-web.quiz.v1",
  "statoz.next.sports-web.shootout.v1",
  "statoz.next.sports-web.tennis.v1",
  "statoz.next.sports-web.finalover.v1",
  "statoz.next.sports-web.pitch-duel.v1",
  "statoz.next.sports-web.hoopduel.v1",
  streakKey,
  "statoz.next.sports-web.streaks.v1:presented",
  "statoz.next.sports-web.retro-circuit:v1",
  "statoz.next.sports-web.retro-football:v1",
  "statoz.next.sports-web.retro-innings:v1",
  "statoz.next.sports-web.retro-hoops.v1",
  "statoz.next.sports-web.players.v1",
  "statoz.next.sports-web.fantasy.v1",
  "statoz.next.sports-web.predictions.v1",
  "statoz.next.sports-web.xp-days.v1",
  "statoz.next.sports-web.friends.v1",
  "statoz.next.sports-web.referrals.v1",
  "statoz.next.sports-web.invites.v1",
  "statoz.next.sports-web.friend-duels.v1",
  "statoz.next.sports-web.grandprix.v1",
  "statoz.next.sports-web.matchcircle.v1",
  "statoz.next.sports-web.shop-day.v1",
  ...quizKeys,
] as const;
/** What the visit holds because of who the player is: Trending picks its cards by their clubs. */
const visitKeys = ["statoz.next.sports-web.trending.v1"];
/** What a guest has when they log in moves in with them: the days of their streak, and the quizzes behind them. */
const guestKeys: readonly string[] = [streakKey, ...quizKeys];

const snapshots: Record<Exclude<AuthStatus, "authenticated">, AuthSessionSnapshot> = {
  hydrating: Object.freeze({ status: "hydrating", isAuthenticated: false, email: null, needsOnboarding: false }),
  guest: Object.freeze({ status: "guest", isAuthenticated: false, email: null, needsOnboarding: false }),
};

const listeners = new Set<() => void>();
let memoryRaw: string | null = null;

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(storageKey);
  } catch {
    return memoryRaw;
  }
}

let cachedRaw: string | null | undefined;
let cachedSnapshot: AuthSessionSnapshot = snapshots.guest;

type AccountDirectory = Record<string, { onboardingComplete: boolean }>;

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

function readDirectory(): AccountDirectory {
  try {
    const raw = window.localStorage.getItem(accountDirectoryKey);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    const record = parsed as Record<string, unknown>;
    if (record.version !== 1 || !record.accounts || typeof record.accounts !== "object") return {};
    const accounts: AccountDirectory = {};
    for (const [email, value] of Object.entries(record.accounts as Record<string, unknown>)) {
      if (value && typeof value === "object") {
        accounts[email] = { onboardingComplete: (value as Record<string, unknown>).onboardingComplete === true };
      }
    }
    return accounts;
  } catch {
    return {};
  }
}

function writeDirectory(accounts: AccountDirectory): void {
  try {
    window.localStorage.setItem(accountDirectoryKey, JSON.stringify({ version: 1, accounts }));
  } catch {
    // The current tab can still carry its session if browser storage is blocked.
  }
}

function accountBackupKey(email: string, key: string): string {
  return `statoz.next.sports-web.account.${encodeURIComponent(email)}.${key.slice("statoz.next.sports-web.".length)}`;
}

function readActiveDataOwner(): string | null {
  try {
    const value = window.localStorage.getItem(activeDataOwnerKey);
    return value ? normalizeEmail(value) : null;
  } catch {
    return null;
  }
}

/** Puts every record away under the name of its owner, and leaves the browser as a first visit finds it. A guest's have no owner and are gone. */
function putAway(owner: string | null): void {
  for (const key of playerStorageKeys) {
    const raw = window.localStorage.getItem(key);
    // Taken out before it is put away, so a full browser has the room.
    window.localStorage.removeItem(key);
    if (!owner) continue;
    if (raw === null) window.localStorage.removeItem(accountBackupKey(owner, key));
    else window.localStorage.setItem(accountBackupKey(owner, key), raw);
  }
  window.localStorage.removeItem(activeDataOwnerKey);
  try {
    for (const key of visitKeys) window.sessionStorage.removeItem(key);
  } catch {
    // Nothing was kept for the visit.
  }
}

function switchPlayerData(nextEmail: string): void {
  const previousEmail = readActiveDataOwner();
  if (previousEmail === nextEmail) return;

  try {
    // Without an owner the records are a guest's, who is told that logging in keeps the streak.
    // Nothing that holds coins or cards moves in, so none can be paid out twice.
    const fromGuest = new Map(previousEmail ? [] : guestKeys.map((key) => [key, window.localStorage.getItem(key)]));
    putAway(previousEmail);
    for (const key of playerStorageKeys) {
      const raw = withGuestPlays(window.localStorage.getItem(accountBackupKey(nextEmail, key)), fromGuest.get(key) ?? null);
      if (raw !== null) window.localStorage.setItem(key, raw);
    }
    window.localStorage.setItem(activeDataOwnerKey, nextEmail);
  } catch {
    // Without localStorage, the in-memory demo cannot persist accounts anyway.
  }
}

function notifyPlayerStores(): void {
  if (typeof window === "undefined") return;
  // Existing feature stores already treat a null storage key as a full refresh.
  window.dispatchEvent(new StorageEvent("storage", { key: null }));
}

function snapshotFromRaw(raw: string | null): AuthSessionSnapshot {
  if (!raw) return snapshots.guest;

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return snapshots.guest;
    const record = parsed as Record<string, unknown>;
    const email = typeof record.email === "string" ? normalizeEmail(record.email) : "";
    if (record.version !== 2 || record.authenticated !== true || !email) return snapshots.guest;
    return {
      status: "authenticated",
      isAuthenticated: true,
      email,
      needsOnboarding: readDirectory()[email]?.onboardingComplete !== true,
    };
  } catch {
    return snapshots.guest;
  }
}

function getSnapshot(): AuthSessionSnapshot {
  const raw = readRaw();
  if (raw === cachedRaw) return cachedSnapshot;
  cachedRaw = raw;
  cachedSnapshot = snapshotFromRaw(raw);
  return cachedSnapshot;
}

function getServerSnapshot(): AuthSessionSnapshot {
  return snapshots.hydrating;
}

function notify(): void {
  for (const listener of listeners) listener();
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);

  const onStorage = (event: StorageEvent) => {
    if (event.key !== storageKey && event.key !== null) return;
    memoryRaw = event.key === storageKey ? event.newValue : null;
    cachedRaw = undefined;
    onChange();
  };

  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** Who is playing, for a store that starts a player with something a guest does not get. */
export function readAuthSession(): AuthSessionSnapshot {
  return typeof window === "undefined" ? snapshots.hydrating : getSnapshot();
}

export function useAuthSession(): AuthSessionSnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function signInLocal(emailInput: string): AuthSessionSnapshot {
  const email = normalizeEmail(emailInput);
  switchPlayerData(email);
  const accounts = readDirectory();
  if (!accounts[email]) writeDirectory({ ...accounts, [email]: { onboardingComplete: false } });

  const raw = JSON.stringify({ version: 2, authenticated: true, email });
  memoryRaw = raw;
  try {
    window.localStorage.setItem(storageKey, raw);
  } catch {
    // A blocked store keeps the demo session alive in this tab until reload.
  }
  cachedRaw = undefined;
  notifyPlayerStores();
  notify();
  return getSnapshot();
}

/** Marks only the signed-in email as set up; profile data itself stays feature-owned. */
export function completeOnboarding(): void {
  const session = getSnapshot();
  if (!session.email) return;
  const accounts = readDirectory();
  writeDirectory({ ...accounts, [session.email]: { onboardingComplete: true } });
  cachedRaw = undefined;
  notify();
}

/** Everything kept about the player who is logged in, each record under its own name. */
export function copyPlayerData(): Record<string, unknown> {
  const copy: Record<string, unknown> = { email: getSnapshot().email };
  for (const key of playerStorageKeys) {
    const raw = window.localStorage.getItem(key);
    if (raw === null) continue;
    const name = key.slice("statoz.next.sports-web.".length);
    try { copy[name] = JSON.parse(raw); } catch { copy[name] = raw; }
  }
  return copy;
}

/** Forgets the player who is logged in, here and among the accounts, and logs them out. */
export function deletePlayer(): void {
  const { email } = getSnapshot();
  if (!email) return;
  signOut();
  try {
    for (const key of playerStorageKeys) window.localStorage.removeItem(accountBackupKey(email, key));
  } catch {
    // Nothing was kept where nothing can be kept.
  }
  const accounts = readDirectory();
  delete accounts[email];
  writeDirectory(accounts);
}

/** Logs the player out. Their records wait for them under their own name; whoever uses the browser next finds none. */
export function signOut(): void {
  const owner = readActiveDataOwner() ?? getSnapshot().email;
  memoryRaw = null;
  try {
    // First the login: another open tab would take a player without records for a new one, and write some.
    window.localStorage.removeItem(storageKey);
    if (owner) putAway(owner);
  } catch {
    // The in-memory fallback is already cleared.
  }
  cachedRaw = undefined;
  notifyPlayerStores();
  notify();
}

if (typeof window !== "undefined") {
  // Logging out used to leave the records lying open. A browser that still has them like that puts them away now.
  try {
    const owner = readActiveDataOwner();
    if (owner && !getSnapshot().isAuthenticated) putAway(owner);
  } catch {
    // Nothing is kept where nothing can be kept.
  }
  // Another tab logged in or out: a store may hold something that was never written down, so all of them look again.
  window.addEventListener?.("storage", (event) => { if (event.key === storageKey) notifyPlayerStores(); });
}
