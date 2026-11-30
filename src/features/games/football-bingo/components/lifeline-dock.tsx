"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/design-system/components/actions/button/button";

import { lifelineCost } from "../constants";
import styles from "./football-bingo.module.css";

export function LifelineDock({ coins, purchaseError, onBuy }: {
  coins: number;
  purchaseError: boolean;
  onBuy: () => void;
}) {
  const canAfford = coins >= lifelineCost;
  const heading = useRef<HTMLHeadingElement>(null);
  const buyButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const button = buyButton.current;
    if (button && !button.disabled) button.focus();
    else heading.current?.focus();
  }, []);

  return (
    <section className={styles.plate + " " + styles.lifeline} aria-labelledby="bingo-lifeline-heading">
      <h3 id="bingo-lifeline-heading" ref={heading} tabIndex={-1}>Out of lifelines</h3>
      {!canAfford && <p className={styles.copy}>You have {coins} Oz and need {lifelineCost} Oz for a lifeline.</p>}
      {canAfford && purchaseError && <p role="status" className={styles.copy}>The purchase didn’t go through. Try again.</p>}
      <Button accent="var(--bingo-orange)" size="lg" fullWidth buttonRef={buyButton} disabled={!canAfford} onClick={onBuy}>
        Buy lifeline · {lifelineCost} Oz
      </Button>
    </section>
  );
}
