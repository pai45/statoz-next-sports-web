import type { Metadata } from "next";

import { AccountScreen } from "@/features/profile/components/account-screen";

export const metadata: Metadata = {
  title: "Account | StatOz",
  description: "Your name, your clubs, match times, sound and your data.",
};

export default function AccountPage() {
  return <AccountScreen />;
}
