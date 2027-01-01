import { memo } from "react";

import { CheckIcon } from "@statoz/design-system/web";
import { publicAsset } from "@/shared/config";
import { formatInt } from "@/shared/utils";

import type { ShopProduct } from "../lib/shop-catalog";
import styles from "./shop.module.css";

export type TileState = "sale" | "yours" | "on";

export function Coin({ size }: { size: number }) {
  // eslint-disable-next-line @next/next/no-img-element -- a small local icon
  return <img src={publicAsset("/assets/icons/oz_coins.svg")} alt="" width={size} height={size} />;
}

/** One thing in the collection, on its nameplate. A tap puts it on the player. */
export const ShopTile = memo(function ShopTile({ product, state, tried, onTap }: { product: ShopProduct; state: TileState; tried: boolean; onTap: (product: ShopProduct) => void }) {
  return (
    <li data-kind={product.kind} data-tried={tried || undefined}>
      <button type="button" id={product.key} className={styles.card} aria-pressed={tried || state === "on"} onClick={() => onTap(product)}>
        <span className={styles.art} data-tier={product.tier}>
          <span>
            {/* eslint-disable-next-line @next/next/no-img-element -- already at the size it is shown */}
            <img src={publicAsset(product.art)} alt="" loading="lazy" decoding="async" />
          </span>
        </span>
        <span className={styles.plate} data-tier={product.tier}>
          <span className={styles.name}>{product.plate}</span>
          {state === "sale" ? (
            <span className={styles.foot}><Coin size={18} />{formatInt(product.price)}<span className="sr-only"> coins</span></span>
          ) : state === "on" ? (
            <span className={styles.foot} data-on>On you</span>
          ) : (
            <span className={styles.foot} data-yours><CheckIcon size={16} aria-hidden />Yours</span>
          )}
        </span>
      </button>
    </li>
  );
});
