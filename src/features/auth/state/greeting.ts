"use client";

import { useSyncExternalStore } from "react";

/** Somebody came back: they are greeted on whichever page they land on, once. */
let waiting = false;
const listeners = new Set<() => void>();

function set(next: boolean): void {
  waiting = next;
  for (const listener of listeners) listener();
}

export const greet = () => set(true);
export const greeted = () => set(false);

export function useGreeting(): boolean {
  return useSyncExternalStore((onChange) => { listeners.add(onChange); return () => listeners.delete(onChange); }, () => waiting, () => false);
}
