import { equipCosmetic, owns } from "@/features/economy";
import { saveAvatar, saveBanner } from "@/features/profile/state/profile-identity";

import type { ShopKind } from "./shop-catalog";

/** Puts an owned item on. The profile and the purse each remember it, and must agree. */
export function equipShopItem(kind: ShopKind, id: string) {
  if (!owns(kind, id)) return false;
  equipCosmetic(kind, id);
  if (kind === "avatar") saveAvatar(id);
  if (kind === "banner") saveBanner(id);
  return true;
}
