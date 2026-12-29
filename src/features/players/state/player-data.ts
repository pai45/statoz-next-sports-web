"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { decodePeople, type PeopleFile, type PlayerSummary } from "@/domain/players";
import { publicAsset } from "@/shared/config/base-path";

type Entry = { value?: unknown; failed?: boolean };
const store = new Map<string, Entry>();
const listeners = new Set<() => void>();
const missing: Entry = {};

/** Fetches a player list once for the whole visit. */
export function loadPlayerData(file: string) {
  const entry = store.get(file);
  if (entry && !entry.failed) return;
  store.set(file, {});
  fetch(publicAsset(`/players-data/${file}.json`)).then(r => r.ok ? r.json() : Promise.reject(Error(String(r.status))))
    .then(value => store.set(file, { value: file === "people" ? decodePeople(value as PeopleFile) : value }), () => store.set(file, { failed: true }))
    .then(() => listeners.forEach(listener => listener()));
}
/** The lists asked for, in order. Each is undefined until it arrives. */
export function usePlayerData<T extends unknown[]>(...files: (string | undefined)[]): { data: { [K in keyof T]: T[K] | undefined }; failed: boolean; retry: () => void } {
  const names = files.join();
  const subscribe = useCallback((listener: () => void) => {
    listeners.add(listener);
    for (const file of names.split(",")) if (file) loadPlayerData(file);
    return () => { listeners.delete(listener); };
  }, [names]);
  // A new string only when something arrives, so React can compare it.
  const state = useSyncExternalStore(subscribe, () => names.split(",").map(f => { const e = store.get(f) ?? missing; return e.value ? 1 : e.failed ? 2 : 0; }).join(""), () => "");
  return useMemo(() => ({
    data: names.split(",").map((f, i) => state[i] === "1" ? store.get(f)!.value : undefined) as { [K in keyof T]: T[K] | undefined },
    failed: state.includes("2"),
    retry: () => names.split(",").forEach(f => { if (store.get(f)?.failed) loadPlayerData(f); }),
  }), [names, state]);
}
export const usePeople = (wanted = true) => usePlayerData<[PlayerSummary[]]>(wanted ? "people" : undefined).data[0];
