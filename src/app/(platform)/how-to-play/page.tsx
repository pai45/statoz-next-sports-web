import type { Metadata } from "next";

import { HowToPlayHub } from "@/features/how-to-play";

export const metadata: Metadata = {
  title: "How to Play | StatOz",
  description:
    "The rules for predictions, picks, fantasy and every quiz.",
};

export default function HowToPlayPage() {
  return <HowToPlayHub />;
}
