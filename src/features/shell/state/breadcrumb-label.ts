"use client";

import { useEffect, useSyncExternalStore } from "react";

/** Lets a page name itself in the breadcrumb when its URL only holds an id. */
let label: string | null = null;
const listeners = new Set<() => void>();
function set(next: string | null) {
  label = next;
  listeners.forEach(listener => listener());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export function useBreadcrumbLabel() {
  return useSyncExternalStore(subscribe, () => label, () => null);
}
export function useNameBreadcrumb(name: string) {
  useEffect(() => {
    set(name);
    return () => set(null);
  }, [name]);
}
