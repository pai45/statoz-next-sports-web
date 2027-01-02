import type { Metadata } from "next";
import { Suspense } from "react";

import { ScorelineScreen } from "@/features/scoreline";

export const metadata: Metadata = { title: "Scoreline | StatOz Sports" };

export default function ScorelinePage() {
  return <Suspense fallback={<div className="flex-1 bg-background" />}><ScorelineScreen /></Suspense>;
}
