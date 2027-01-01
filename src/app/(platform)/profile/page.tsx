import type { Metadata } from "next";

import { CareerScreen } from "@/features/profile/components/career-screen";

export const metadata: Metadata = {
  title: "Profile | StatOz",
  description: "You on your own stage: your level, your medals, how you do and your best nights.",
};

export default function ProfilePage() {
  return <CareerScreen />;
}
