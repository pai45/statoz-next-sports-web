"use client";

import { useSyncExternalStore } from "react";

import type { Sport } from "@/domain/sports";
import { clubByKey } from "@/mocks/onboarding/followable-leagues";
import { randomPlayerTag } from "@/shared/utils";

import type { Clock, ProfileIdentity } from "../types";

/**
 * Who the player is, kept in this browser.
 *
 * Flutter spreads the same values over eight `SecureGameStorage` keys and reads
 * them back with a `Future` per widget, which is why its profile flickers in a
 * field at a time. One record read synchronously is both simpler and steadier,
 * and it means a half-finished write can never leave the avatar disagreeing
 * with the banner.
 *
 * Built on the versioned-key, frozen-default, cached-parse shape the packs
 * feature established, so every browser-local store in the app behaves the
 * same way.
 */

const storageKey = "statoz.next.sports-web.profile.v1";

/** What an untouched browser looks like — and what the server always sees. */
const noIdentity: ProfileIdentity = Object.freeze({
  displayName: "",
  avatarId: "",
  bannerId: "",
  primarySport: "football",
  followedLeagueIds: Object.freeze([]) as unknown as string[],
  clubs: Object.freeze([]) as unknown as string[],
  playerTag: null,
  timeZoneId: null,
  clock: "24",
  title: null,
  pins: Object.freeze([]) as unknown as string[],
  medalsSeen: null,
  levelsTaken: Object.freeze([]) as unknown as number[],
});

/**
 * `useSyncExternalStore` compares snapshots by reference, so the parsed value is
 * cached and only replaced when the stored text actually changes.
 */
let cachedRaw: string | null = null;
let cachedValue: ProfileIdentity = noIdentity;

const listeners = new Set<() => void>();

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(storageKey);
  } catch {
    // A private window can refuse storage outright. Nobody is set up, then.
    return null;
  }
}

/** Narrows whatever was stored, field by field, to the record we expect. */
function parse(raw: string): ProfileIdentity {
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object") return noIdentity;
  const record = parsed as Record<string, unknown>;

  const strings = (value: unknown) => (Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : []);
  // Before 2027 a profile held one club per league, and two leagues went by other ids.
  const league = (id: string) => ({ "23810": "t20i", formula1: "f1" })[id] ?? id;
  const numbers = (value: unknown) => (value && typeof value === "object" ? Object.entries(value).filter((entry): entry is [string, number] => Number.isInteger(entry[1])) : []);
  const clubs = Array.isArray(record.clubs) ? strings(record.clubs) : Object.entries(record.favoriteTeams ?? {}).map(([id, team]) => `${league(id)}/${team}`);

  return {
    displayName: typeof record.displayName === "string" ? record.displayName.trim() : "",
    avatarId: typeof record.avatarId === "string" ? record.avatarId : "",
    bannerId: typeof record.bannerId === "string" ? record.bannerId : "",
    primarySport:
      typeof record.primarySport === "string"
        ? (record.primarySport as Sport)
        : "football",
    followedLeagueIds: strings(record.followedLeagueIds).map(league),
    clubs: clubs.filter((key) => clubByKey(key)),
    playerTag: typeof record.playerTag === "string" ? record.playerTag : null,
    timeZoneId: typeof record.timeZoneId === "string" ? record.timeZoneId : null,
    clock: record.clock === "12" ? "12" : "24",
    title: typeof record.title === "string" ? record.title : null,
    pins: strings(record.pins),
    medalsSeen: record.medalsSeen ? Object.fromEntries(numbers(record.medalsSeen)) : null,
    levelsTaken: numbers(record.levelsTaken).map(([, level]) => level),
  };
}

function getSnapshot(): ProfileIdentity {
  const raw = readRaw();
  if (raw === cachedRaw) return cachedValue;

  cachedRaw = raw;
  if (!raw) {
    cachedValue = noIdentity;
    return cachedValue;
  }

  try {
    cachedValue = parse(raw);
  } catch {
    // Unreadable state is treated as no state rather than crashing the route.
    cachedValue = noIdentity;
  }
  return cachedValue;
}

function getServerSnapshot(): ProfileIdentity {
  return noIdentity;
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  // Editing the profile in another tab should settle this one too.
  const onStorage = (event: StorageEvent) => {
    if (event.key === storageKey || event.key === null) onChange();
  };
  window.addEventListener("storage", onStorage);

  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function write(next: ProfileIdentity): void {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    // Storage may be full or blocked; the edit is lost, the session is not.
  }
  cachedRaw = null;
  for (const listener of listeners) listener();
}

/** Merges a partial edit into what is already stored. */
function patch(changes: Partial<ProfileIdentity>): void {
  write({ ...getSnapshot(), ...changes });
}

/* ---- The player tag ------------------------------------------------------ */

/**
 * The player's tag, minting one on first call.
 *
 * Browser-only: the mint draws a random seed, so calling it during a server
 * render would produce a tag the client then disagrees with.
 */
export function loadOrCreatePlayerTag(): string {
  const current = getSnapshot();
  if (current.playerTag) return current.playerTag;
  const tag = randomPlayerTag();
  patch({ playerTag: tag });
  return tag;
}

/* ---- Hooks and writers --------------------------------------------------- */

const neverChanges = () => () => {};

/**
 * False on the server and through the first client render, true afterwards.
 *
 * The profile needs it twice: the tag is minted lazily, and an identity read
 * before hydration is the empty one, which would otherwise paint a set-up
 * player as brand new for a frame.
 */
export function useIsHydrated(): boolean {
  return useSyncExternalStore(
    neverChanges,
    () => true,
    () => false,
  );
}

/** Everything this browser knows about the player. */
export function useProfileIdentity(): ProfileIdentity {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function readProfileIdentity(): ProfileIdentity {
  return getSnapshot();
}

export function saveAvatar(avatarId: string): void {
  patch({ avatarId });
}

export function saveBanner(bannerId: string): void {
  patch({ bannerId });
}

export function saveName(displayName: string): void {
  patch({ displayName: displayName.trim() });
}

export function saveTimeZone(timeZoneId: string): void {
  patch({ timeZoneId });
}

export function saveClock(clock: Clock): void {
  patch({ clock });
}

export function saveTitle(title: string | null): void {
  patch({ title });
}

/** Hangs a medal on the stage. Three fit: two on the stage and a third on the pass. */
export function pinMedal(id: string, hanging: readonly string[]): void {
  patch({ pins: [id, ...hanging.filter((other) => other !== id)].slice(0, 3) });
}

export function saveMedalsSeen(medalsSeen: Record<string, number>): void {
  patch({ medalsSeen });
}

/** False when its coins were taken before. */
export function takeLevel(level: number): boolean {
  const { levelsTaken } = getSnapshot();
  if (levelsTaken.includes(level)) return false;
  patch({ levelsTaken: [...levelsTaken, level] });
  return true;
}

/** The leagues you follow are your clubs', and your sport is your first club's. */
function following(keys: readonly string[]): Partial<ProfileIdentity> {
  const clubs = keys.flatMap((key) => clubByKey(key) ?? []);
  return { clubs: clubs.map(({ key }) => key), followedLeagueIds: [...new Set(clubs.map(({ key }) => key.split("/")[0]))], ...(clubs[0] ? { primarySport: clubs[0].sport } : {}) };
}

export function saveClubs(clubs: readonly string[]): void {
  patch(following(clubs));
}

/** What signing up hands over, in one write. */
export function saveProfileSetup({ clubs, ...player }: { displayName: string; avatarId: string; bannerId: string; clubs: readonly string[] }): void {
  patch({ ...player, ...following(clubs) });
}

/**
 * Forgets the setup choices and nothing else — the same promise the log-out
 * dialog makes. Cards, matches and mode progress live in their own keys and are
 * untouched.
 */
export function resetProfileIdentity(): void {
  write(noIdentity);
}
