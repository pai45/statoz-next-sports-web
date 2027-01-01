import type { Metadata } from "next";

import { DataScreen } from "@/features/profile/components/data-screen";

export const metadata: Metadata = {
  title: "Your data | StatOz",
  description: "What StatOz keeps about you, a copy of it, and how to delete it.",
};

export default function DataPage() {
  return <DataScreen />;
}
