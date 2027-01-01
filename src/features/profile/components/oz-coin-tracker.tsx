"use client";

import { useState, type CSSProperties } from "react";

import {
  accentVar,
  BrandIcon,
  FilterChips,
  InteractiveLineChart,
} from "@statoz/design-system/web";
import { useEconomy, type EconomyTransaction } from "@/features/economy";
import { formatInt, formatOzCompact } from "@/shared/utils";

import { Section } from "@/features/matches/match-page/parts";
import match from "@/features/matches/match-page/match-page.module.css";
import styles from "./oz-coin-tracker.module.css";

type CoinChartRange = "all" | "week" | "day";
type CoinHistoryFilter = "all" | "earned" | "spent";

const gold = accentVar("gold");
const chartRanges: CoinChartRange[] = ["all", "week", "day"];
const historyFilters: CoinHistoryFilter[] = ["all", "earned", "spent"];

export function OzCoinTracker() {
  const economy = useEconomy();
  const [range, setRange] = useState<CoinChartRange>("all");
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [historyFilter, setHistoryFilter] = useState<CoinHistoryFilter>("all");
  const ledger = chronological(economy.transactions);
  const visibleLedger = coinLedgerForRange(ledger, range);
  const values = coinBalanceValues(economy.coins, visibleLedger);
  const activeIndex = selectedCoinChartIndex(selectedIndex, values.length);
  const earned = positiveActivity(ledger);
  const spent = negativeActivity(ledger);

  const filtered = ledger.filter((entry) => historyFilter === "all" ||
    (historyFilter === "earned" ? entry.delta > 0 && entry.kind !== "openingBalance" : entry.delta < 0)).reverse();
  const point = visibleLedger[activeIndex];

  return (
    <div className={match.grid}>
      <Section title="Oz Coins" end={
        <strong className={styles.balance}>
          <BrandIcon name="ozCoins" size={22} alt="" />{formatInt(economy.coins)}
        </strong>
      }>
        <div className={styles.totals}>
          <span>Earned <b className="text-success">+{formatOzCompact(earned)}</b></span>
          <span>Spent <b>{formatOzCompact(spent)}</b></span>
        </div>
        {ledger.length > 1 ? (
          <>
            <p className={styles.sample}>
              {point && coinTimestamp(point.at)} <b>{formatInt(values[activeIndex])} Oz</b>
            </p>
            <InteractiveLineChart
              values={values}
              selectedIndex={selectedIndex}
              onSelectedIndexChange={setSelectedIndex}
              label="Oz Coin balance history"
              valueText={(value) => `${formatInt(value)} Oz Coin balance`}
              stepped
              accent={gold}
              height="10rem"
            />
            <FilterChips label="Oz Coin chart range" options={chartRanges} selected={range}
              className={styles.filters} onSelect={(item) => {
                setRange(item as CoinChartRange);
                setSelectedIndex(null);
              }} />
          </>
        ) : (
          <p className={styles.empty}>Your balance chart will appear after your first transaction.</p>
        )}
      </Section>
      <Section title="Coin history">
        <FilterChips label="Oz Coin history filters" options={historyFilters} selected={historyFilter}
          className={styles.filters} onSelect={(item) => setHistoryFilter(item as CoinHistoryFilter)} />
        {filtered.length > 0 ? (
          <ul className={styles.entries}>
            {filtered.map((entry) => (
              <li key={entry.id} className={styles.historyEntry}>
                <div className="min-w-0">
                  <strong>{entry.title}</strong>
                  <p>{[entry.subtitle, coinTimestamp(entry.at)].filter(Boolean).join(" · ")}</p>
                </div>
                <div className={styles.historyEntryValue}>
                  <strong style={{ color: transactionColor(entry) }}>
                    {entry.delta >= 0 ? "+" : "−"}{formatInt(Math.abs(entry.delta))}
                  </strong>
                  <span>{formatInt(entry.balanceAfter)} Oz</span>
                </div>
              </li>
            ))}
          </ul>
        ) : <p className={styles.empty}>No transactions in this view.</p>}
      </Section>
    </div>
  );
}

function chronological(ledger: EconomyTransaction[]): EconomyTransaction[] {
  return [...ledger].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
}

function coinLedgerForRange(ledger: EconomyTransaction[], range: CoinChartRange): EconomyTransaction[] {
  if (ledger.length === 0 || range === "all") return ledger;
  const anchor = Date.parse(ledger.at(-1)?.at ?? "");
  if (!Number.isFinite(anchor)) return ledger;
  const cutoff = anchor - (range === "week" ? 7 : 1) * 24 * 60 * 60 * 1000;
  const filtered = ledger.filter((entry) => Date.parse(entry.at) >= cutoff);
  if (filtered.length >= 2 || ledger.length <= 2) return filtered.length > 0 ? filtered : ledger;
  return ledger.slice(-2);
}

function coinBalanceValues(balance: number, ledger: EconomyTransaction[]): number[] {
  return ledger.length > 0 ? ledger.map((entry) => entry.balanceAfter) : [balance];
}

function selectedCoinChartIndex(selected: number | null, pointCount: number): number {
  if (pointCount <= 1) return 0;
  if (selected === null) return pointCount - 1;
  return Math.min(Math.max(selected, 0), pointCount - 1);
}

function positiveActivity(ledger: EconomyTransaction[]): number {
  return ledger.reduce((total, entry) => total + (entry.delta > 0 && entry.kind !== "openingBalance" ? entry.delta : 0), 0);
}

function negativeActivity(ledger: EconomyTransaction[]): number {
  return ledger.reduce((total, entry) => total + (entry.delta < 0 ? Math.abs(entry.delta) : 0), 0);
}

function transactionColor(entry: EconomyTransaction): CSSProperties["color"] {
  if (entry.kind === "openingBalance") return gold;
  return entry.delta >= 0 ? "var(--ds-color-success)" : "var(--ds-color-danger)";
}

function coinTimestamp(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(date).toUpperCase();
}
