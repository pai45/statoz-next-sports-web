"use client";

import { useEffect } from "react";

import { showStill } from "@/shared/hooks/use-prefers-reduced-motion";

/** Keeps the lights still from the first page on, for somebody who asked for that. */
export function StillHost() {
  useEffect(showStill, []);
  return null;
}
