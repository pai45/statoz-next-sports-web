import type { Metadata } from "next";

import { XpScreen } from "@/features/profile/xp/xp-screen";

export const metadata: Metadata = {
  title: "XP | StatOz",
  description: "Your level, and where your XP came from.",
};

export default function XpPage() {
  return <XpScreen />;
}
