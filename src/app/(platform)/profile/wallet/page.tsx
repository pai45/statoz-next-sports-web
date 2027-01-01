import type { Metadata } from "next";

import { WalletScreen } from "@/features/profile/components/wallet-screen";

export const metadata: Metadata = {
  title: "Wallet | StatOz",
  description: "Your coins: what they are riding on, what they could get you, and where they went.",
};

export default function WalletPage() {
  return <WalletScreen />;
}
