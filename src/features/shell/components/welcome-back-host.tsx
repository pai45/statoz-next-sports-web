"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";

import { useGreeting } from "@/features/auth/state/greeting";

// It stands on every page and is wanted once a visit, so the plate itself is only fetched then.
const WelcomeBack = dynamic(() => import("./welcome-back").then((file) => file.WelcomeBack), { ssr: false });

export function WelcomeBackHost() {
  const waiting = useGreeting();
  const pathname = usePathname();
  // The page they are on their way to, not the login they are leaving.
  return waiting && !pathname.startsWith("/login") ? <WelcomeBack /> : null;
}
