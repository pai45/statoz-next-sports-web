import type { Metadata } from "next";

import { StreakScreen } from "@/features/streaks/components/streak-screen";

export const metadata: Metadata = {
  title: "Streaks · StatOz",
  description: "Track daily StatOz activity and claim streak rewards.",
};

/** Open to guests too: they find the torch unlit and the way to light it. */
export default function StreaksPage() {
  return <StreakScreen />;
}
