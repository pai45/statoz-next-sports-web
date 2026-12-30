"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import type { PickMarket, PickOutcome } from "@/domain/predictions";
import { useAuthSession, useRequireAuth } from "@/features/auth";
import { readEconomy, useEconomy } from "@/features/economy";
import { Go, Oz, coverStyles as c } from "@/features/matches/match-page/covers";
import { formatInt } from "@/shared/utils";
import { createPickOrderSubmission, quotePickOrder, snapStake, type PickTradeSuccess } from "../order";
import { placePick } from "../state/picks-store";
import f from "./pick-order-form.module.css";

/** Owned above the form, so the ticket around it knows when it must not close. */
export function usePickOrder(market: PickMarket, outcome: PickOutcome, onPlaced: (success: PickTradeSuccess) => void, onAuthRequired?: () => void) {
  const economy = useEconomy();
  const session = useAuthSession();
  const requireAuth = useRequireAuth();
  const [stakeOz, setStake] = useState(outcome.probabilityPercent);
  const [phase, setPhase] = useState<"idle" | "submitting" | "placed">("idle");
  const [error, setError] = useState<string | null>(null);
  const submission = useRef<ReturnType<typeof createPickOrderSubmission> | null>(null);
  submission.current ??= createPickOrderSubmission();
  const quote = quotePickOrder(market, outcome, stakeOz, economy.coins);

  function setStakeOz(value: number) {
    if (phase === "submitting") return;
    submission.current!.reset();
    setPhase("idle"); setError(null); setStake(value);
  }

  function confirm() {
    if (phase !== "idle") return;
    setPhase("submitting");
    const result = submission.current!.submit({ market, outcome, stakeOz, balanceOz: readEconomy().coins }, {
      authorize: () => {
        // A native modal makes the app's authentication dialog inert until closed.
        if (!session.isAuthenticated) onAuthRequired?.();
        return requireAuth({ intent: "lock a pick", message: "Log in to save this pick." });
      },
      place: placePick,
    });
    if (result.success) { setPhase("placed"); onPlaced(result.success); }
    else { setPhase("idle"); setError(result.error ?? null); }
  }

  return { stakeOz, setStakeOz, phase, confirm, quote, error, balance: economy.coins, isAuthenticated: session.isAuthenticated, hydrating: session.status === "hydrating" };
}

export type PickOrder = ReturnType<typeof usePickOrder>;

/** Each step costs what the side's chance is and pays 100, so a stake is always a number of steps. */
const steps = [1, 5, 10];

/** Your stake in one line: how much, what it wins, and the way in. */
export function PickOrderForm({ outcome, order }: { outcome: PickOutcome; order: PickOrder }) {
  const id = useId();
  const price = outcome.probabilityPercent;
  const { quote, phase, stakeOz, setStakeOz, balance } = order;
  const busy = phase === "submitting";
  const poor = order.isAuthenticated && balance < price;
  // A number still being typed is not a mistake: it settles on the nearest stake once you are done.
  const settled = snapStake(stakeOz, price, balance);
  const settle = () => { if (stakeOz !== settled) setStakeOz(settled); };
  const presets = [...steps.map((count) => ({ label: `×${count}`, value: price * count })), { label: "Max", value: quote.maxStake }];

  return (
    <form className={f.form} onSubmit={(event) => { event.preventDefault(); order.confirm(); }}>
      <div className={f.stepper}>
        <button type="button" aria-label={`Lower the stake by ${price} Oz`} disabled={busy || stakeOz <= price} onClick={() => setStakeOz(Math.max(price, settled - price))}>−</button>
        <label htmlFor={id}>
          <span className="sr-only">Stake in Oz, in steps of {price}</span><Oz />
          <input id={id} inputMode="numeric" autoComplete="off" style={{ width: `${Math.max(2, String(stakeOz).length)}ch` }} value={String(stakeOz)} disabled={busy} aria-invalid={Boolean(order.error)} aria-describedby={`${id}-win`}
            onChange={(event) => setStakeOz(Number(event.target.value.replace(/\D/g, "").slice(0, 7)) || 0)} onBlur={settle}
            onKeyDown={(event) => { if (event.key === "Enter" && stakeOz !== settled) { event.preventDefault(); settle(); } }} />
        </label>
        <button type="button" aria-label={`Raise the stake by ${price} Oz`} disabled={busy || settled + price > balance} onClick={() => setStakeOz(settled + price)}>+</button>
      </div>
      <div className={f.presets} role="group" aria-label="Quick stakes">
        {presets.map(({ label, value }) => <button key={label} type="button" disabled={busy || value <= 0 || value > quote.maxStake} aria-pressed={value === stakeOz} aria-label={`${label}, ${formatInt(value)} Oz`} onClick={() => setStakeOz(value)}>{label}</button>)}
      </div>
      <p id={`${id}-win`} className={c.count}><b><Oz />{formatInt((settled / price) * 100)}</b> to win<span className="sr-only">, your stake included</span></p>
      {poor ? <Link className={c.play} href="/shop?tab=coins"><Go>Get coins</Go></Link> : (
        <button type="submit" className={c.play} disabled={Boolean(quote.error) || busy || phase === "placed" || order.hydrating} aria-busy={busy}>
          <Go>{busy ? "Confirming…" : phase === "placed" ? "Locked" : order.isAuthenticated || order.hydrating ? "Confirm" : "Log in"}</Go>
        </button>
      )}
      {order.error ? <p className={f.error} role="alert">{order.error}</p> : null}
    </form>
  );
}
