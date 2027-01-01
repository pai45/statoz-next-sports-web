import type { Metadata } from "next";

import { ProfileHistoryScreen } from "@/features/profile/history/history-screen";

export const metadata: Metadata = {
  title: "Pick History | StatOz",
  description: "Review your StatOz picks, and what they paid.",
};

export default function PickHistoryPage() {
  return <ProfileHistoryScreen section="pick" />;
}
