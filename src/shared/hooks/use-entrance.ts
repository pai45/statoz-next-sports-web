"use client";

import { useCallback, useState } from "react";

import { usePrefersReducedMotion } from "./use-prefers-reduced-motion";

/*
 * A tab makes its entrance when somebody goes to it: pressed in a bar, or
 * opened from outside. Back leads to a page as it was left, so nothing plays.
 */
let wentBack = false;
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => { wentBack = true; });
  for (const press of ["click", "keydown"]) window.addEventListener(press, () => { wentBack = false; }, true);
}

/** For `data-enter` on the page. The page's own CSS says what comes in, and how, under that attribute. */
export function useEntrance(): true | undefined {
  const still = usePrefersReducedMotion();
  const [returning] = useState(() => wentBack);
  return still || returning ? undefined : true;
}

/** Lines that have made their entrance on this visit. */
const met = new Set<string>();

/**
 * For a line further down a page with `data-enter`. What is on the screen comes
 * in by itself, from the CSS alone. A line below it gets `data-wait`, which
 * holds its entrance until the first time it is scrolled to.
 */
export function useLateEntrance(id: string) {
  return useCallback((node: HTMLElement | null) => {
    if (!node || met.has(id) || typeof IntersectionObserver === "undefined" || !node.closest("[data-enter]")) return;
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return node.setAttribute("data-wait", "");
      met.add(id);
      node.removeAttribute("data-wait");
      watch.disconnect();
    }, { rootMargin: "0px 0px -6% 0px" });
    watch.observe(node);
    return () => { watch.disconnect(); node.removeAttribute("data-wait"); };
  }, [id]);
}
