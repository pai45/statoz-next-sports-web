"use client";

import { useSyncExternalStore } from "react";

function widthStore(from: number) {
  const query = `(min-width: ${from}px)`;
  const subscribe = (onChange: () => void) => {
    const media = window.matchMedia(query);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  };
  return () => useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}

/** True where the builder has room for the player list beside the pitch. */
export const useWide = widthStore(1024);

/** True where the match page, which has a column of its own, fits results beside the pitch. */
export const useWideResults = widthStore(1280);
