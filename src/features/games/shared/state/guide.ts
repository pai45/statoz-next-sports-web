"use client";

import { useSyncExternalStore } from "react";

/** Whether this browser has been through a game's practice round. It is the browser's, so a guest keeps it too. */
export function createGuide(storageKey: string): { useGuideSeen: () => boolean; markGuideSeen: () => void } {
  let seenInMemory = false;
  const listeners = new Set<() => void>();
  const getSnapshot = () => {
    try {
      return seenInMemory || window.localStorage.getItem(storageKey) !== null;
    } catch {
      return seenInMemory;
    }
  };
  const subscribe = (onChange: () => void) => {
    listeners.add(onChange);
    return () => listeners.delete(onChange);
  };
  return {
    useGuideSeen: () => useSyncExternalStore(subscribe, getSnapshot, () => true),
    markGuideSeen: () => {
      seenInMemory = true;
      try {
        window.localStorage.setItem(storageKey, "1");
      } catch {
        // Storage refused; it still counts for this visit.
      }
      for (const listener of listeners) listener();
    },
  };
}
