"use client";

import { useEffect, useRef, useState } from "react";

import { CheckIcon } from "@statoz/design-system/web";
import { useRequireAuth } from "@/features/auth";
import { addCoinTopUp } from "@/features/economy";
import { CoinStack } from "@/features/economy/components/coin-stack";
import { coinBundles, type CoinBundle } from "@/mocks/shop";
import { usePrefersReducedMotion } from "@/shared/hooks";
import { formatInt } from "@/shared/utils";

import { flyCoinsToPurse } from "../lib/coin-flight";
import { Coin } from "./shop-tile";
import styles from "./shop.module.css";

/** The pack on the plinth, where the player stands on the other pages. Replays it without touching the wallet. */
export function CoinSpotlight({ bundle }: { bundle: CoinBundle }) {
  const [play, setPlay] = useState(0);
  const reduced = usePrefersReducedMotion();
  return (
    <button type="button" className={styles.featuredPile} disabled={reduced} aria-label={`Replay ${bundle.label} pack animation`}
      onClick={() => setPlay(value => value + 1)}>
      <CoinStack key={`${bundle.id}-${play}`} amount={bundle.coins} collect />
    </button>
  );
}

/** Only activating a pack credits the purse. Previewing one is free. */
export function CoinPiles({ onPreview }: { onPreview: (bundle: CoinBundle) => void }) {
  const requireAuth = useRequireAuth();
  const [added, setAdded] = useState<{ id: string; text: string; play: number } | null>(null);
  const heaps = useRef(new Map<string, HTMLSpanElement>());

  useEffect(() => {
    if (!added) return;
    const timer = window.setTimeout(() => setAdded(null), 1900);
    return () => window.clearTimeout(timer);
  }, [added]);

  function add(bundle: CoinBundle) {
    onPreview(bundle);
    if (!requireAuth({ intent: "get coins" })) return;
    const { coins } = addCoinTopUp({ id: bundle.id, coins: bundle.coins, title: bundle.label });
    flyCoinsToPurse(heaps.current.get(bundle.id) ?? null);
    setAdded(previous => ({ id: bundle.id, play: (previous?.play ?? 0) + 1, text: `${formatInt(bundle.coins)} coins added. You have ${formatInt(coins)}.` }));
  }

  return (
    <>
      <ul className={styles.piles}>
        {coinBundles.map((bundle) => (
          <li key={bundle.id}>
            <button type="button" className={styles.pile} onClick={() => add(bundle)}
              onPointerEnter={event => { if (event.pointerType === "mouse") onPreview(bundle); }}
              onFocus={() => onPreview(bundle)}>
              <span ref={(node) => { if (node) heaps.current.set(bundle.id, node); else heaps.current.delete(bundle.id); }} className={styles.heap}>
                <CoinStack key={added?.id === bundle.id ? added.play : 0} amount={bundle.coins} collect={added?.id === bundle.id} />
              </span>
              <span className={styles.plate} data-gold>
                <span className={styles.amount}><strong><Coin size={18} />{formatInt(bundle.coins)}<span className="sr-only"> coins</span></strong>{bundle.bonus > 0 ? <em>+{bundle.bonus}% bonus</em> : null}</span>
                {added?.id === bundle.id ? <span className={styles.foot} data-on><CheckIcon size={16} aria-hidden />Added</span> : <span className={styles.foot} data-pay>₹{formatInt(bundle.inr)}</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className={styles.small}>Demo coins. No real payment.</p>
      <p className="sr-only" role="status">{added?.text}</p>
    </>
  );
}
