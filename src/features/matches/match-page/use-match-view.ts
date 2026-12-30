"use client";

import { useRef, useSyncExternalStore } from "react";

import type { SportMatch } from "@/domain/matches";

import { matchViewFromHash, openingView, tabOfView, type MatchView } from "../stats-presentation";

const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("hashchange", listener);
  window.addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("hashchange", listener);
    window.removeEventListener("popstate", listener);
  };
}

/**
 * Which part of the match page is showing, kept in the address so a refresh, a
 * shared link and an old tab link all land in the right place.
 */
export function useMatchView(match: SportMatch) {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => "");
  const opened = useRef(false);
  const asked = matchViewFromHash(hash) ?? openingView(match.status);
  // Only football has a fantasy team.
  const view = asked === "fantasy" && match.sport !== "football" ? "play" : asked;

  const show = (next: MatchView) => {
    if (next === view) return;
    const url = new URL(window.location.href);
    url.hash = next;
    for (const name of ["report", "side", "lineupPlayer"]) url.searchParams.delete(name);
    // A tab replaces the one before it. A fuller view is a step in, so Back steps out of it.
    if (tabOfView(next) === next) {
      window.history.replaceState(window.history.state, "", url);
    } else {
      window.history.pushState(null, "", url);
      opened.current = true;
    }
    listeners.forEach((listener) => listener());
  };
  const close = () => {
    if (!opened.current) return show("play");
    opened.current = false;
    window.history.back();
  };
  return { view, show, close };
}
