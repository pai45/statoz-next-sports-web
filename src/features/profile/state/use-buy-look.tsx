"use client";

import dynamic from "next/dynamic";
import { useCallback, useRef, useState } from "react";

import { purchaseItem, readEconomy } from "@/features/economy";
import type { Bought, Gold } from "@/features/shop/components/moment";
import { useGold } from "@/features/shop/hooks/use-gold";
import { useWorn } from "@/features/shop/hooks/use-worn";
import { equipShopItem } from "@/features/shop/lib/equip-shop-item";
import { lookAround, piecesOf, priceOf, teamWorn } from "@/features/shop/lib/looks";
import { ownsProduct, type ShopProduct, type Worn } from "@/features/shop/lib/shop-catalog";
import { shopTeams, squadOf } from "@/mocks/shop/teams";
import { usePrefersReducedMotion } from "@/shared/hooks";

import { glowOf } from "../data/glow";
import { findLook } from "./goods";

const BuyMoment = dynamic(() => import("@/features/shop/components/moment").then((part) => part.BuyMoment), { ssr: false });

const noun = { avatar: "", frame: " frame", banner: " banner" } as const;

/**
 * Buying on a page of the profile: paid, put on, and shown with the Shop's own
 * moment. `soon` is true once something could be bought, so the gold is ready.
 * Put `moment` at the end of the page.
 */
export function useBuyLook(soon: boolean) {
  const calm = usePrefersReducedMotion(), worn = useWorn(), gold = useGold(!calm && soon);
  const [shown, setShown] = useState<{ bought: Bought; ready: Promise<Gold> } | null>(null);
  const count = useRef(0);
  const nothing = useCallback(() => {}, []), close = useCallback(() => setShown(null), []);

  /** False when the coins do not reach, and then nothing has happened. */
  function buy(products: readonly ShopProduct[]): boolean {
    const before = readEconomy(), items = products.filter((product) => !ownsProduct(product, before)), paid = priceOf(items, before);
    if (!items.length || paid > before.coins) return false;
    for (const { kind, id, price, name } of items) purchaseItem({ kind, id, price, title: `${name}${noun[kind]}` });
    for (const { kind, id } of products) equipShopItem(kind, id);
    if (calm) return true;
    const on: Worn = { ...worn }, now = readEconomy();
    for (const { kind, id } of products) on[kind] = id;
    const team = teamWorn(on), own = shopTeams.find(({ frameId }) => frameId === on.frame || items.some(({ kind, id }) => kind === "avatar" && squadOf(frameId).includes(id)));
    const look = team ? lookAround(items[0], on, now, findLook) : null, glow = team?.glow ?? own?.glow ?? glowOf(on.frame);
    count.current++;
    setShown({ bought: { id: count.current, items, on, paid, purse: before.coins, team, look, mine: look ? piecesOf(look).filter((piece) => ownsProduct(piece, now)).map(({ key }) => key) : [], quick: count.current > 1, glow, stripes: team?.stripes ?? own?.stripes ?? `${glow},color-mix(in srgb, ${glow} 50%, #fff) 50%,${glow}` }, ready: gold() });
    return true;
  }
  return { buy, moment: shown ? <BuyMoment bought={shown.bought} ready={shown.ready} rest={null} onLeave={nothing} onGone={close} /> : null };
}
