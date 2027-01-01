import type { Metadata } from "next";

import { ClubsScreen } from "@/features/profile/components/clubs-screen";

export const metadata: Metadata = {
  title: "Your clubs | StatOz",
  description: "The clubs you follow. The first one is on your nameplate.",
};

export default function ClubsPage() {
  return <ClubsScreen />;
}
