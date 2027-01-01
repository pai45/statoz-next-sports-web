import { allPlayerCards } from "@/features/packs/data/catalog";
import { portraitForCard } from "@/features/packs/data/portraits";
import { lookFinder } from "@/features/shop/lib/looks";
import { buildShopCatalog, type ShopProduct } from "@/features/shop/lib/shop-catalog";
import { clubByKey } from "@/mocks/onboarding/followable-leagues";
import { shopFrames } from "@/mocks/shop";
import { shopTeams, squadOf, type ShopTeam } from "@/mocks/shop/teams";

/** What the Shop sells, for the pages of a profile that sell some of it themselves. */
export const goods: readonly ShopProduct[] = buildShopCatalog(allPlayerCards.flatMap((card) => { const src = portraitForCard(card); return src ? [{ card, src }] : []; }));
export const findLook = lookFinder(goods);
export const productOf = (kind: ShopProduct["kind"], id: string | null): ShopProduct | undefined => goods.find((one) => one.kind === kind && one.id === id);

/** The Shop's look of a club, if it has one: their key "epl/ars" is its frame "frame_ars". */
export function teamOfClub(key: string | undefined): ShopTeam | undefined {
  const club = key ? clubByKey(key) : undefined;
  return club && shopTeams.find(({ frameId }) => frameId === `frame_${club.id}` && shopFrames.find(({ id }) => id === frameId)?.sport === club.sport);
}

/** A team's players, the stars first. */
export function playersOf({ frameId, stars }: ShopTeam): ShopProduct[] {
  const squad = squadOf(frameId);
  return [...stars, ...squad.filter((id) => !stars.includes(id))].flatMap((id) => productOf("avatar", id) ?? []);
}
