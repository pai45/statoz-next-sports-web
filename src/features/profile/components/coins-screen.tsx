"use client";

import { useMemo, useState } from "react";

import { PaidIcon } from "@statoz/design-system/web";
import { useEconomy } from "@/features/economy";
import { dayKeyFor, parseDayKey } from "@/features/games/daily/day";
import { useDayKey } from "@/features/games/daily/use-countdown";
import { usePicks } from "@/features/picks/state/picks-store";
import { Chips, Empty, Group, Key, Quiet } from "@/shared/ui";
import { formatInt } from "@/shared/utils";

import { sayDay } from "../history/days";
import { placedPicks } from "../history/record";
import { useIsHydrated } from "../state/profile-identity";
import { CoinRow, coinEntries, Receipt, timeOf, type CoinEntry } from "./coin-rows";
import { Ghost } from "./parts";
import { ProfileInnerPage } from "./profile-page";
import s from "./wallet.module.css";

type Way = "all" | "in" | "out";
const ways: readonly { id: Way; label: string }[] = [{ id: "all", label: "All" }, { id: "in", label: "In" }, { id: "out", label: "Out" }];
/** Days on the page before the rest is asked for. */
const firstDays = 7;
/** They had their first coins before there was a day to write down. */
const joined = "joined";

/** Every coin in and out, a day at a time. */
export function CoinsScreen() {
  const ready = useIsHydrated();
  return (
    <ProfileInnerPage title="Coins" back="/profile/wallet" backLabel="Back to your wallet" gate={{ intent: "see your coins", message: "Log in to see your coins", at: "/profile/coins" }}>
      {ready ? <Ledger /> : <div className={s.waiting} aria-busy="true"><Ghost height={92} /><Ghost height={62} /><Ghost height={62} /></div>}
    </ProfileInnerPage>
  );
}

function Ledger() {
  const { transactions } = useEconomy(), { positions } = usePicks(), today = useDayKey();
  const entries = useMemo(() => coinEntries(transactions, placedPicks(positions)).map((entry) => ({ entry, day: Date.parse(entry.at) ? dayKeyFor(new Date(entry.at)) : joined })), [transactions, positions]);
  const [way, setWay] = useState<Way>("all"), [all, setAll] = useState(false), [receipt, setReceipt] = useState<CoinEntry | null>(null);
  if (!today) return null;
  const from = weekBefore(today), week = entries.filter(({ day }) => day !== joined && day >= from).map(({ entry }) => entry.delta);
  const came = week.filter((delta) => delta > 0).reduce((sum, delta) => sum + delta, 0), went = week.filter((delta) => delta < 0).reduce((sum, delta) => sum - delta, 0);
  const shown = entries.filter(({ entry }) => way === "all" || (way === "in") === entry.delta > 0), days = [...new Set(shown.map(({ day }) => day))], open = all ? days : days.slice(0, firstDays);

  return (
    <>
      {came || went ? (
        <div className={s.flow}>
          <p><b data-in>+{formatInt(came)}</b><small>in</small></p><p><b>−{formatInt(went)}</b><small>out</small></p><em>Last 7 days</em>
          <span aria-hidden><i style={{ flexGrow: came }} /><i style={{ flexGrow: went }} /></span>
        </div>
      ) : null}
      <Chips label="Which coins" items={ways} selected={way} onSelect={setWay} />
      {open.map((day) => <Group key={day} title={day === joined ? "The start" : sayDay(day, today)}>{shown.filter((one) => one.day === day).map(({ entry }) => <CoinRow key={entry.id} entry={entry} when={timeOf(entry.at)} onPress={() => setReceipt(entry)} />)}</Group>)}
      {shown.length ? null : <Empty icon={<PaidIcon size={36} />} action={<Key href={way === "out" ? "/shop" : "/profile/earn"}>{way === "out" ? "Go to the Shop" : "Get coins"}</Key>}>{way === "out" ? "You haven’t spent any coins" : "No coins yet"}</Empty>}
      {days.length > open.length ? <div className={s.older}><Quiet onPress={() => setAll(true)}>Show older</Quiet></div> : null}
      {receipt ? <Receipt entry={receipt} onClose={() => setReceipt(null)} /> : null}
    </>
  );
}

/** The first of the seven days that end today. */
function weekBefore(today: string): string {
  const day = parseDayKey(today)!;
  day.setDate(day.getDate() - 6);
  return dayKeyFor(day);
}
