import { Suspense } from "react";
import type { Metadata } from "next";

import { ShopDoor, ShopScreen } from "@/features/shop";

export const metadata: Metadata = { title: "Shop | StatOz Sports", description: "Players, team frames and banners for your StatOz profile. Tap one to try it on." };

export default function ShopPage() {
  return <Suspense fallback={<ShopDoor />}><ShopScreen /></Suspense>;
}
