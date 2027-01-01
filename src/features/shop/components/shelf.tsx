import { memo } from "react";

import { SportIcon } from "@/features/matches/components/sport-icon";
import { publicAsset } from "@/shared/config";
import { formatInt } from "@/shared/utils";

import type { Shelf as ShelfOf } from "../lib/looks";
import type { ShopProduct } from "../lib/shop-catalog";
import { Coin, type TileState } from "./shop-tile";
import styles from "./shelf.module.css";

const spoken: Record<TileState, (product: ShopProduct) => string> = { sale: (product) => `${formatInt(product.price)} coins`, yours: () => "Yours", on: () => "On you" };

/** One thing on a shelf: its picture and its name. The shelf says what it costs. */
const Piece = memo(function Piece({ product, state, tried, onTap }: { product: ShopProduct; state: TileState; tried: boolean; onTap: (product: ShopProduct) => void }) {
  return (
    <li>
      <button type="button" id={product.key} className={styles.piece} data-state={state} data-tried={tried || undefined} aria-pressed={tried || state === "on"} onClick={() => onTap(product)}>
        <span className={styles.art} data-kind={product.kind}>
          {/* eslint-disable-next-line @next/next/no-img-element -- already at the size it is shown */}
          <img src={publicAsset(product.art)} alt="" loading="lazy" decoding="async" />
        </span>
        <span className={styles.name}>{product.plate}<span className="sr-only">, {spoken[state](product)}</span></span>
      </button>
    </li>
  );
});

/** How many stand on a closed shelf. A wide one shows the first five; a narrow one slides. */
const standing = 12;
const five = 5;

type ShelfProps = {
  shelf: ShelfOf;
  /** Said on the shelf where shelves differ in price. */
  priced: boolean;
  whole: boolean;
  onWhole: (id: string | null) => void;
  stateOf: (product: ShopProduct) => TileState;
  isTried: (product: ShopProduct) => boolean;
  onTap: (product: ShopProduct) => void;
};

/** One level of players, or one sport's frames or banners. It opens where it stands. */
export function Shelf({ shelf, priced, whole, onWhole, stateOf, isTried, onTap }: ShelfProps) {
  const { id, label, sport, tier, products } = shelf;
  const price = products[0].price;
  return (
    <section className={styles.shelf} data-tier={tier} data-sport={sport} data-whole={whole || undefined} aria-label={label}>
      <div className={styles.label}>
        {sport ? <SportIcon sport={sport} size={28} aria-hidden /> : null}
        <h3>{label}</h3>
        {priced && price ? <span className={styles.price}><Coin size={17} />{formatInt(price)}<span className="sr-only"> coins each</span></span> : null}
      </div>
      <ul className={styles.row}>
        {(whole ? products : products.slice(0, standing)).map((product) => <Piece key={product.key} product={product} state={stateOf(product)} tried={isTried(product)} onTap={onTap} />)}
      </ul>
      {products.length > five ? (
        <button type="button" className={styles.more} aria-expanded={whole} aria-label={whole ? `Show fewer: ${label}` : `All ${products.length}: ${label}`} onClick={() => onWhole(whole ? null : id)}>
          {whole ? "Less" : <><span data-wide>+{products.length - five}</span><span data-narrow>All {products.length}</span></>}<svg width="9" height="16" viewBox="0 0 11 18" fill="none" stroke="currentColor" strokeWidth="2.800" aria-hidden><path d="m2 2 7 7-7 7" /></svg>
        </button>
      ) : null}
    </section>
  );
}
