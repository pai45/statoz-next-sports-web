import type { Metadata } from "next";
import { Suspense } from "react";

import { ShopDoor, ShopScreen } from "@/features/shop";

export const metadata: Metadata = { title: "Search the Shop | StatOz Sports" };

export default function ShopSearchPage() {
  return <Suspense fallback={<ShopDoor />}><ShopScreen searching /></Suspense>;
}
