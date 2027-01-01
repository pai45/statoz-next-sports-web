"use client";

import { useEffect, useRef, useState } from "react";

import { formatInt } from "@/shared/utils";

import { subscribeCoinRewards } from "../state/economy-store";
import { CoinStack } from "./coin-stack";
import styles from "./coin-stack.module.css";

/** Coalesce simultaneous prizes without queuing a series of popups over the game. */
export function CoinRewardHost() {
  const [credit, setCredit] = useState(0);
  const notice = useRef<HTMLDivElement>(null);

  useEffect(() => subscribeCoinRewards(amount => setCredit(value => value + amount)), []);
  useEffect(() => {
    if (!credit) return;
    // A manual popover sits above open game dialogs without taking focus.
    notice.current?.showPopover?.();
    const timer = window.setTimeout(() => setCredit(0), 2300);
    return () => window.clearTimeout(timer);
  }, [credit]);

  return credit ? (
    <div className={styles.notice} ref={notice} popover="manual" role="status" key={credit}>
      <span><CoinStack amount={credit} collect /></span>
      <strong>+{formatInt(credit)}</strong> Oz Coins
    </div>
  ) : null;
}
