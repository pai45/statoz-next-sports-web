import type { Metadata } from "next";

import { TimesScreen } from "@/features/profile/components/times-screen";

export const metadata: Metadata = {
  title: "Match times | StatOz",
  description: "Where you are and how you read a clock.",
};

export default function TimesPage() {
  return <TimesScreen />;
}
