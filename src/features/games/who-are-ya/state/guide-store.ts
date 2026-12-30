"use client";

import { useSyncExternalStore } from "react";

/** Whether this browser has been through the walkthrough. One answer for every sport: the clues work the same way. */
const storageKey = "statoz.next.sports-web.who-are-ya.guide.v1";

let seenInMemory = false;
const listeners = new Set<() => void>();

function getSnapshot(): boolean {
  try {
    return seenInMemory || window.localStorage.getItem(storageKey) !== null;
  } catch {
    return seenInMemory;
  }
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

export function useGuideSeen(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => true);
}

export function markGuideSeen(): void {
  seenInMemory = true;
  try {
    window.localStorage.setItem(storageKey, "1");
  } catch {
    // Storage refused; it still counts for this visit.
  }
  for (const listener of listeners) listener();
}
