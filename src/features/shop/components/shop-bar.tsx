"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";

import { SearchIcon } from "@statoz/design-system/web";
import { useStuck } from "@/features/matches/components/sport-hub-tabs";
import hub from "@/features/matches/components/sport-hub-tabs.module.css";

import type { ShopSlot } from "../lib/shop-catalog";
import { ShopField } from "./shop-field";
import { ShopSlotIcon } from "./shop-icons";
import styles from "./shop.module.css";

export const slotNames: Record<ShopSlot, string> = { today: "Today", avatar: "Players", frame: "Frames", banner: "Banners", coins: "Coins" };
const slots = Object.keys(slotNames) as ShopSlot[];

type ShopBarProps = {
  selected: ShopSlot | null;
  onSelect?: (slot: ShopSlot) => void;
  /** What is being searched for; null while the search is closed. */
  query?: string | null;
  onQuery?: (query: string | null) => void;
  /** The page was opened to search. */
  searching?: boolean;
};

/** What the Shop has, in the bar where Matches and Quiz have their sports. As there, a phone names only the tab it is on. It turns into the search field. */
export function ShopBar({ selected, onSelect, query = null, onQuery, searching = false }: ShopBarProps) {
  const bar = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const glass = useRef<HTMLButtonElement>(null);
  const stuck = useStuck(bar);
  useEffect(() => { if (searching) field.current?.focus(); }, [searching]);

  // Focus has to follow within the tap, or phones keep the keyboard closed.
  function search() {
    flushSync(() => onQuery?.(""));
    field.current?.focus({ preventScroll: true });
  }
  function close() {
    flushSync(() => onQuery?.(null));
    glass.current?.focus({ preventScroll: true });
  }
  function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = slots.length - 1;
    const next = { ArrowRight: (index + 1) % slots.length, ArrowLeft: (index + last) % slots.length, Home: 0, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    (event.currentTarget.parentElement?.children[next] as HTMLElement | undefined)?.focus();
    onSelect?.(slots[next]);
  }

  return (
    <div ref={bar} className={hub.bar} data-sport-bar data-stuck={stuck || undefined} data-search="closed">
      {query !== null ? (
        <ShopField input={field} value={query} placeholder="Search the Shop" onChange={(value) => onQuery?.(value)} closeLabel="Close the search" onClose={close} />
      ) : (
        <div className={hub.inner}>
          <div role="tablist" aria-label="Shop" className={`${hub.tabs} ${styles.kinds}`}>
            {slots.map((slot, index) => (
              <button key={slot} type="button" role="tab" id={`shop-tab-${slot}`} aria-controls="shop-goods" aria-label={slotNames[slot]} aria-selected={selected === slot} tabIndex={selected === slot || (selected === null && index === 0) ? 0 : -1}
                onClick={() => onSelect?.(slot)} onKeyDown={(event) => move(event, index)}>
                <span className={hub.icon}><ShopSlotIcon slot={slot} /></span>
                <span className={hub.name}>{slotNames[slot]}</span>
              </button>
            ))}
          </div>
          <div className={hub.tools}>
            <button ref={glass} type="button" onClick={search} aria-label="Search the Shop" title="Search the Shop"><SearchIcon size={21} aria-hidden /></button>
          </div>
        </div>
      )}
    </div>
  );
}
