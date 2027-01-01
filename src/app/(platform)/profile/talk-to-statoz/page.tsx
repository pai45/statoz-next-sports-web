import type { Metadata } from "next";

import { TalkScreen } from "@/features/profile/components/talk-screen";

export const metadata: Metadata = { title: "Talk to us | StatOz", description: "Something broke, a wrong score or an idea: write to us." };

export default function TalkPage() {
  return <TalkScreen />;
}
