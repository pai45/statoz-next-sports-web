import type { Metadata } from "next";

import { OnboardingScreen } from "@/features/onboarding/components/onboarding-screen";

export const metadata: Metadata = {
  title: "Your player | StatOz",
  description: "Pick a name, a face and your clubs, then flip for your first coins.",
};

export default function OnboardingPage() {
  return <OnboardingScreen />;
}
