import type { Metadata } from "next";

import { CoinsScreen } from "@/features/profile/components/coins-screen";

export const metadata: Metadata = {
  title: "Coins | StatOz",
  description: "Every coin in and out, a day at a time.",
};

export default function CoinsPage() {
  return <CoinsScreen />;
}
