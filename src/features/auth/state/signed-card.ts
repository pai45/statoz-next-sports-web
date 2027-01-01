"use client";

import { useSyncExternalStore } from "react";

import type { Mark } from "../signing/ink";

/** The card a guest brings from the pop-up to the login page. It lives no longer than that page. */
type SignedCard = {
  /** Empty for somebody who went on without signing. */
  ink: readonly Mark[];
  /** On its way over the page: the page keeps its place free. */
  flying: boolean;
};

let card: SignedCard | null = null;
let stand: HTMLElement | null = null;
const listeners = new Set<() => void>();

function set(next: SignedCard | null): void {
  card = next;
  for (const listener of listeners) listener();
}

export const carryCard = (ink: readonly Mark[]) => set({ ink, flying: true });
export const putCardDown = () => { if (card) set({ ...card, flying: false }); };
export const forgetCard = () => { if (card) set(null); };

/** Where it stands on the login page, for whoever flies it there. */
export const placeStand = (element: HTMLElement | null) => { stand = element; };
export const cardStand = () => stand;

export function useSignedCard(): SignedCard | null {
  return useSyncExternalStore((onChange) => { listeners.add(onChange); return () => listeners.delete(onChange); }, () => card, () => null);
}
