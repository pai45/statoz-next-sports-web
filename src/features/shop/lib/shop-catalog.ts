import { playerRoleSports, type CardTier, type PlayerCard } from "@/domain/cards";
import { sportOrder, type Sport } from "@/domain/sports";
import type { EconomySnapshot } from "@/features/economy";
import { shopBanners, shopFrames } from "@/mocks/shop";
import { avatarOptions } from "@/mocks/onboarding/avatars";
import { shopTeams, squadOf } from "@/mocks/shop/teams";

import { bannerArt, faceCopy, frameArt } from "./shop-art";

export type ShopKind = "avatar" | "frame" | "banner";
export const shopKinds: readonly ShopKind[] = ["avatar", "frame", "banner"];

export type ShopProduct = {
  /** `kind:id`, since an avatar and a banner may share an id. */
  key: string;
  id: string;
  kind: ShopKind;
  /** In full, on the stage. */
  name: string;
  /** Short enough for the plate under it. */
  plate: string;
  sport: Sport;
  price: number;
  /** A player card's metal; the others have none. */
  tier?: CardTier;
  art: string;
  /** What a search can find it by, already folded. */
  words: string;
  rank: number;
};
export type ShopAvatar = { card: PlayerCard; src: string };

/** What a player costs, by the metal of their card. */
export const avatarPrices: Record<CardTier, number> = { platinum: 500, gold: 200, silver: 75, bronze: 25 };

/** Without accents or case, so "mbappe" finds Mbappé. */
export const fold = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();

const particle = /^(?:al|bin|da|de|del|della|der|di|do|dos|du|el|la|le|mac|st\.?|ten|ter|van|von)$/i;
const generation = /^(?:jr\.?|sr\.?|junior|júnior|filho|neto|ii|iii|iv)$/i;

/** The name on the back of a shirt: "van Dijk", "De Bruyne", "Jackson Jr.". */
export function surname(name: string): string {
  const parts = name.trim().split(/\s+/);
  let from = parts.length - 1;
  if (from > 0 && generation.test(parts[from])) from--;
  while (from > 1 && particle.test(parts[from - 1])) from--;
  return parts.slice(from).join(" ");
}

/** Surnames. Two of the same get an initial, and the whole name if that is the same too. */
function plates(names: readonly string[]): string[] {
  const forms = [surname, (name: string) => `${name[0]}. ${surname(name)}`];
  const uses = forms.map((form) => {
    const count = new Map<string, number>();
    for (const name of names) count.set(fold(form(name)), (count.get(fold(form(name))) ?? 0) + 1);
    return count;
  });
  return names.map((name) => forms.find((form, index) => uses[index].get(fold(form(name))) === 1)?.(name) ?? name);
}

/** The teams a player is in, so "ferrari" finds its drivers too. */
const teamsOf = (id: string) => shopTeams.filter((team) => squadOf(team.frameId).includes(id)).map((team) => team.name).join(" ");

/** Every profile item, once. Prices and ownership stay with the stores that own them. */
export function buildShopCatalog(avatars: readonly ShopAvatar[] = []): ShopProduct[] {
  const shirts = plates(avatars.map(({ card }) => card.name));
  return [
    // The free faces belong to nobody's sport in particular; football is where they play.
    ...avatarOptions.map((avatar): ShopProduct => ({
      key: `avatar:${avatar.id}`, id: avatar.id, kind: "avatar", name: avatar.label, plate: avatar.label, sport: "football", price: 0,
      art: avatar.src, words: fold(`${avatar.label} free starter ${teamsOf(avatar.id)}`), rank: -1,
    })),
    ...avatars.map(({ card, src }, index): ShopProduct => ({
      key: `avatar:${card.id}`, id: card.id, kind: "avatar", name: card.name, plate: shirts[index], sport: playerRoleSports[card.role],
      price: avatarPrices[card.tier], tier: card.tier, art: faceCopy(src), words: fold(`${card.name} ${card.shortName} ${card.country} ${card.countryCode} ${teamsOf(card.id)}`), rank: card.rating,
    })),
    ...shopFrames.map((frame): ShopProduct => ({
      key: `frame:${frame.id}`, id: frame.id, kind: "frame", name: frame.label, plate: frame.label, sport: frame.sport as Sport, price: frame.price,
      art: frameArt(frame.id), words: fold(`${frame.label} ${frame.shortLabel} ${frame.leagueId} frame`), rank: 0,
    })),
    ...shopBanners.map((banner): ShopProduct => ({
      key: `banner:${banner.id}`, id: banner.id, kind: "banner", name: banner.label, plate: banner.label, sport: banner.sport, price: banner.price,
      art: bannerArt(banner, "card"), words: fold(`${banner.label} banner`), rank: 0,
    })),
  ];
}

export const ownsProduct = (product: ShopProduct, economy: EconomySnapshot) => economy.owned[`${product.kind}Ids`].includes(product.id);

/** What the player has on, one id a kind. */
export type Worn = Record<ShopKind, string | null>;

/** The items a search finds; every word has to be somewhere in it. */
export function searchShop(products: readonly ShopProduct[], query: string): ShopProduct[] {
  const words = fold(query.trim()).split(/\s+/).filter(Boolean);
  return products.filter((product) => words.every((word) => product.words.includes(word)));
}

/**
 * How a collection is laid out: what is on, what was bought, the best of what
 * is for sale, and the free ones last. With every sport together (`mixed`) the
 * sports take turns, so the first screen has something for everybody.
 */
export function inOrder(products: readonly ShopProduct[], economy: EconomySnapshot, worn: Worn, mixed: boolean): ShopProduct[] {
  const place = (product: ShopProduct) => (worn[product.kind] === product.id ? 0 : !ownsProduct(product, economy) ? 2 : product.price ? 1 : 3);
  const best = products.map((product, index) => ({ product, index, place: place(product), turn: 0 }))
    .sort((a, b) => a.place - b.place || b.product.rank - a.product.rank || a.index - b.index);
  if (mixed) {
    const taken = new Map<string, number>();
    for (const entry of best) {
      if (entry.place !== 2) continue;
      const sport = sportOrder.indexOf(entry.product.sport);
      const round = taken.get(entry.product.sport) ?? 0;
      taken.set(entry.product.sport, round + 1);
      entry.turn = round * sportOrder.length + sport;
    }
    best.sort((a, b) => a.place - b.place || a.turn - b.turn);
  }
  return best.map(({ product }) => product);
}

/** What the Shop has open. */
export type ShopSlot = "today" | ShopKind | "coins";

/** Older links name a slot in their own words. */
export function slotFromTab(tab: string | null): ShopSlot | null {
  if (tab === "coins") return "coins";
  if (tab === "players" || tab === "avatars" || tab === "style") return "avatar";
  if (tab === "frames" || tab === "borders") return "frame";
  return tab === "banners" ? "banner" : null;
}
