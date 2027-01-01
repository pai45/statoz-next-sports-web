import type { Metadata } from "next";

import { LookScreen } from "@/features/profile/components/look-screen";

export const metadata: Metadata = {
  title: "Your look | StatOz",
  description: "Your player, frame, banner and title, tried on before you choose.",
};

export default function LookPage() {
  return <LookScreen />;
}
