import type { ShopBanner } from "@/mocks/shop";
import { avatarOptionById, avatarOptions } from "@/mocks/onboarding/avatars";
import { playerCardForId } from "@/features/packs/data/catalog";
import { portraitForCard } from "@/features/packs/data/portraits";

/** Pictures at the size the site shows them. The big originals stay for scripts/build-shop-art.mjs to copy from. */

/** A portrait's 320px copy. Anything that is not a Shop portrait comes back as it is. */
export function faceCopy(src: string): string {
  return src.replace(/^\/assets\/shop\/portraits\/(.+)\.\w+$/, "/assets/shop/faces/$1.webp");
}

/** The face an avatar id stands for: one of the free ones, or a player from the Shop. */
export function avatarFace(id: string | undefined): string {
  if (!id || avatarOptions.some((avatar) => avatar.id === id)) return avatarOptionById(id).src;
  const card = playerCardForId(id);
  const portrait = card && portraitForCard(card);
  return portrait ? faceCopy(portrait) : avatarOptionById(id).src;
}

export const frameArt = (id: string) => `/assets/shop/frames/${id}.svg`;

/** `stage` hangs behind a player, `card` hangs in the Shop. */
export function bannerArt(banner: ShopBanner, size: "stage" | "card"): string {
  const name = banner.assetSrc?.match(/([^/]+)\.\w+$/)?.[1] ?? banner.id;
  return `/assets/shop/banners/${size}/${name}.webp`;
}
