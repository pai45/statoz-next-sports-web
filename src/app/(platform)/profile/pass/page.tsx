import type { Metadata } from "next";

import { PassScreen } from "@/features/profile/components/pass-screen";

export const metadata: Metadata = {
  title: "Your pass | StatOz",
  description: "Your StatOz pass: show it, turn it over, share it.",
};

export default function PassPage() {
  return <PassScreen />;
}
