import { sportOrder, type Sport } from "@/domain/sports";
import type { EconomySnapshot } from "@/features/economy";
import { shopTeams, squadOf, type ShopTeam } from "@/mocks/shop/teams";
import { seedHash } from "@/shared/utils";

import { ownsProduct, type ShopKind, type ShopProduct, type Worn } from "./shop-catalog";

/** A player, their team's frame and its banner. Whoever wears all three glows in the team's colour. */
export type TeamLook = { team: ShopTeam; player: ShopProduct; frame: ShopProduct; banner: ShopProduct };
/** How a look is remembered. */
export type LookKey = { frameId: string; playerId: string };
/** What the Shop puts on show for a day. It is chosen once, so nothing changes under somebody who is deciding. */
export type DayPlan = { deal: LookKey | null; looks: LookKey[] };

export type LookFinder = (key: LookKey) => TeamLook | null;

/** Looks by their key, out of everything the Shop has. */
export function lookFinder(catalog: readonly ShopProduct[]): LookFinder {
  const byKey = new Map(catalog.map((product) => [product.key, product]));
  return ({ frameId, playerId }) => {
    const team = shopTeams.find((entry) => entry.frameId === frameId);
    const player = byKey.get(`avatar:${playerId}`), frame = byKey.get(`frame:${frameId}`), banner = team && byKey.get(`banner:${team.bannerId}`);
    return team && player && frame && banner && squadOf(frameId).includes(playerId) ? { team, player, frame, banner } : null;
  };
}

export const piecesOf = ({ player, frame, banner }: TeamLook): ShopProduct[] => [player, frame, banner];

/** The team a player has on from head to toe, if they do. */
export function teamWorn(worn: Worn): ShopTeam | null {
  return shopTeams.find((team) => worn.frame === team.frameId && worn.banner === team.bannerId && worn.avatar !== null && squadOf(team.frameId).includes(worn.avatar)) ?? null;
}

/** What is still to pay for these: what is owned costs nothing more. */
export const priceOf = (products: readonly ShopProduct[], economy: EconomySnapshot) => products.reduce((sum, product) => sum + (ownsProduct(product, economy) ? 0 : product.price), 0);

/** In the deal the frame and the banner come with the player. `saved` is what they would have cost. */
export function dealPrice({ player, frame, banner }: TeamLook, economy: EconomySnapshot) {
  return { price: priceOf([player], economy), saved: priceOf([frame, banner], economy) };
}

/* ---- One day's plan ---- */

/** Football and racing have the most to show, so they come round more often. */
const dealSports: readonly Sport[] = ["football", "motorsport", "basketball", "football", "cricket", "motorsport", "tennis"];
const dealTiers = ["platinum", "gold", "silver"] as const;

/** Whole days since 1970 for a local date, `2027-01-01`. */
export const dayNumber = (day: string) => Math.round(Date.parse(`${day}T00:00:00Z`) / 86_400_000);

/**
 * The deal is a star nobody has to have saved up for every time: the sport and
 * the level take turns. It is always something the player does not have yet.
 * The looks beside it are four other teams from as many sports as there are,
 * one of them around a player who is already theirs.
 */
export function planDay(day: string, economy: EconomySnapshot, find: LookFinder): DayPlan {
  const number = dayNumber(day);
  const order = (look: TeamLook) => seedHash(`${number}:${look.player.id}:${look.team.frameId}`);
  const all = shopTeams.flatMap((team) => team.stars.flatMap((playerId) => find({ frameId: team.frameId, playerId }) ?? []));
  const shown = all.filter(({ player, frame }) => !ownsProduct(player, economy) && !ownsProduct(frame, economy)).sort((a, b) => order(a) - order(b));

  const sport = dealSports[number % dealSports.length], tier = dealTiers[number % dealTiers.length];
  const deal = shown.find((look) => look.frame.sport === sport && look.player.tier === tier) ?? shown.find((look) => look.frame.sport === sport) ?? shown[0] ?? null;

  const looks: TeamLook[] = [];
  const isNew = (look: TeamLook) => look.team !== deal?.team && !looks.some((other) => other.team === look.team);
  // A player they bought comes before one they started with.
  const mine = shopTeams.flatMap((team) => squadOf(team.frameId).flatMap((playerId) => find({ frameId: team.frameId, playerId }) ?? []))
    .filter((look) => isNew(look) && ownsProduct(look.player, economy) && !ownsProduct(look.frame, economy))
    .sort((a, b) => Number(b.player.price > 0) - Number(a.player.price > 0) || order(a) - order(b))[0];
  if (mine) looks.push(mine);
  for (const level of ["platinum", "silver", "gold", "silver", "gold", "platinum", "bronze"] as const) {
    if (looks.length === 4) break;
    const free = shown.filter((look) => isNew(look) && look.player.tier === level);
    const next = free.find((look) => !looks.some((other) => other.frame.sport === look.frame.sport)) ?? free[0];
    if (next) looks.push(next);
  }
  const key = ({ team, player }: TeamLook): LookKey => ({ frameId: team.frameId, playerId: player.id });
  return { deal: deal && key(deal), looks: looks.sort((a, b) => b.player.price - a.player.price).map(key) };
}

/* ---- The rest of a look ---- */

/**
 * The whole look around one thing: a player's team, or a team's best-value
 * player. One they have on or own comes first, then one that is not dear.
 */
export function lookAround(product: ShopProduct, on: Worn, economy: EconomySnapshot, find: LookFinder): TeamLook | null {
  const team = shopTeams.find((entry) => (product.kind === "avatar" ? squadOf(entry.frameId).includes(product.id) : product.kind === "frame" ? entry.frameId === product.id : false))
    // A racing team has a banner of its own; a stadium belongs to everybody.
    ?? (product.kind === "banner" && shopTeams.filter((entry) => entry.bannerId === product.id).length === 1 ? shopTeams.find((entry) => entry.bannerId === product.id && find({ frameId: entry.frameId, playerId: squadOf(entry.frameId)[0] })?.frame.sport === product.sport) : undefined);
  if (!team) return null;
  if (product.kind === "avatar") return find({ frameId: team.frameId, playerId: product.id });
  const squad = squadOf(team.frameId).flatMap((playerId) => find({ frameId: team.frameId, playerId }) ?? []);
  const stars = squad.filter((look) => team.stars.includes(look.player.id));
  return squad.find((look) => look.player.id === on.avatar)
    ?? squad.find((look) => look.player.price > 0 && ownsProduct(look.player, economy))
    ?? (["silver", "gold", "bronze", "platinum"] as const).flatMap((tier) => stars.find((look) => look.player.tier === tier) ?? [])[0]
    ?? squad[0] ?? null;
}

/* ---- Shelves ---- */

export type Shelf = { id: string; label: string; sport?: Sport; tier?: ShopProduct["tier"]; products: ShopProduct[] };
const levels = ["platinum", "gold", "silver", "bronze"] as const;

/** Players stand by the metal of their card, which is also their price; frames and banners by sport, the fullest shelf first. */
export function shelve(products: readonly ShopProduct[], kind: ShopKind, sport: Sport, names: (sport: Sport) => string): Shelf[] {
  const shelves: Shelf[] = kind === "avatar"
    ? [...levels.map((tier): Shelf => ({ id: tier, label: tier, tier, products: products.filter((product) => product.sport === sport && product.tier === tier) })),
      { id: "free", label: "Free", products: products.filter((product) => product.sport === sport && !product.tier) }]
    : sportOrder.map((value): Shelf => ({ id: value, label: names(value), sport: value, products: products.filter((product) => product.sport === value) })).sort((a, b) => b.products.length - a.products.length);
  return shelves.filter((shelf) => shelf.products.length);
}
