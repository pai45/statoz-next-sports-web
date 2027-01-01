import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { CloseIcon } from "@statoz/design-system/web";
import { Cta } from "@/features/games/shared/stage/stage";
import { publicAsset } from "@/shared/config";
import { formatInt } from "@/shared/utils";

import type { ShopProduct } from "../lib/shop-catalog";
import { Coin } from "./shop-tile";
import styles from "./stand.module.css";

type StandProps = {
  /** Who or what is on the stage. */
  title: string;
  many?: boolean;
  line?: ReactNode;
  glow?: string;
  /** Puts what is being tried away again. */
  onClear?: () => void;
  /** The rest of a team's look, a tap away. */
  rest?: { products: readonly ShopProduct[]; price: number; onAdd: () => void } | null;
  /** The one button. Coins are spent here and nowhere else in the Shop. */
  buy?: { price: number; was?: number; onBuy: () => void } | null;
  /** What is in the purse, for when that is not enough. A guest is asked to log in instead, so theirs is never short. */
  purse: number;
  onCoins: () => void;
  /** Something else to press, when there is nothing to buy. */
  next?: { href: string; label: string } | null;
  /** On the plate at the foot of a phone: the name and the button, no more. */
  plate?: boolean;
};

/** What is on the stage and what to do about it, under the player. */
export function Stand({ title, many, line, glow, onClear, rest, buy, purse, onCoins, next, plate }: StandProps) {
  const short = buy ? Math.max(0, buy.price - purse) : 0;
  return (
    <div className={styles.stand} style={glow ? ({ "--glow": glow } as CSSProperties) : undefined} data-plate={plate || undefined} data-rest={rest ? true : undefined} data-short={short ? true : undefined}>
      <div className={styles.what}>
        <p className={styles.title} data-many={many || undefined}>
          <span>{title}</span>
          {onClear ? <button type="button" className={styles.clear} onClick={onClear} aria-label="Take it off" title="Take it off"><CloseIcon size={20} aria-hidden /></button> : null}
        </p>
        {short ? (
          <div className={styles.meter} role="img" aria-label={`${formatInt(purse)} of ${formatInt(buy!.price)} coins, ${formatInt(short)} to go`} style={{ "--full": `${Math.min(100, (purse / buy!.price) * 100)}%` } as CSSProperties}>
            <i /><span>{formatInt(short)} to go</span>
          </div>
        ) : line ? <p className={styles.line}>{line}</p> : null}
      </div>
      {short ? (
        <div className={styles.ways}>
          <Link href="/quiz" className={styles.blue}>Play a quiz</Link>
          <button type="button" className={styles.dark} onClick={onCoins}><Coin size={20} />Get coins</button>
        </div>
      ) : (
        <>
          {rest ? (
            <button type="button" className={styles.rest} onClick={rest.onAdd} aria-label={`Full look: add ${rest.products.map((product) => product.kind === "avatar" ? product.name : `the ${product.kind}`).join(" and ")}${rest.price ? ` for ${formatInt(rest.price)} coins` : ""}`}>
              <span className={styles.thumbs} aria-hidden>
                {/* eslint-disable-next-line @next/next/no-img-element -- small copies */}
                {rest.products.map((product) => <img key={product.key} data-kind={product.kind} src={publicAsset(product.art)} alt="" />)}
              </span>
              <span className={styles.plus} aria-hidden>+</span>
              <b>Full look</b>
              {rest.price ? <span className={styles.price}><i>+</i><Coin size={16} />{formatInt(rest.price)}</span> : null}
            </button>
          ) : null}
          {buy ? (
            <div className={styles.pay}>
              {buy.was ? <span className={styles.save}>Save {formatInt(buy.was - buy.price)}</span> : null}
              <Cta title="Buy" price={buy.price} was={buy.was} onPress={buy.onBuy} />
            </div>
          ) : next ? <Link href={next.href} className={styles.blue}>{next.label}</Link> : null}
        </>
      )}
    </div>
  );
}
