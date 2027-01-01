import type { Metadata } from "next";

import { MedalsScreen } from "@/features/profile/components/medals-screen";

export const metadata: Metadata = {
  title: "Medals | StatOz",
  description: "Twelve medals, from bronze to platinum, and how close you are to the next metal.",
};

export default function MedalsPage() {
  return <MedalsScreen />;
}
