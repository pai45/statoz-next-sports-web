import type { Metadata } from "next";

import { ProfileScreen } from "@/features/profile";

export const metadata: Metadata = {
  title: "Profile | StatOz",
  description: "Track your level, achievements, match history and Oz Coins, and customise your player profile.",
};

export default function ProfilePage() {
  return <ProfileScreen />;
}
