import type { Metadata } from "next";

import { HowToPlayHub } from "@/features/how-to-play";

export const metadata: Metadata = {
  title: "How to play | StatOz",
  description: "How predictions, picks, fantasy teams, duels and every quiz work, in three steps each.",
};

export default function HowToPlayPage() {
  return <HowToPlayHub />;
}
