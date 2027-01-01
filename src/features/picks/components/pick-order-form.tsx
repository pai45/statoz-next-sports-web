"use client";

import Link from "next/link";
import { useId, useRef, useState, type ReactNode } from "react";
import { stakeLimit, type PickMarket, type PickOutcome } from "@/domain/predictions";
import { useAuthSession, useRequireAuth } from "@/features/auth";
import { readEconomy, useEconomy } from "@/features/economy";
import { Go, Oz, coverStyles as c } from "@/features/matches/match-page/covers";
import { formatInt } from "@/shared/utils";
import { createPickOrderSubmission, quotePickOrder, type PickTradeSuccess } from "../order";
import { placePick, readPicks, selectPositionsForMarket, usePicks } from "../state/picks-store";
import f from "./pick-order-form.module.css";

/** Owned above the form, so the ticket around it knows when it must not close. */
export function usePickOrder(market: PickMarket, outcome: PickOutcome, onPlaced: (success: PickTradeSuccess) => void, onAuthRequired?: () => void) {
  const economy = useEconomy();
  const session = useAuthSession();
  const requireAuth = useRequireAuth();
  const picks = usePicks();
  const positions = session.isAuthenticated ? selectPositionsForMarket(picks, market.id) : [];
  const [draft, setStake] = useState<string | null>(null);
  const amount = draft ?? String(Math.max(1, Math.min(50, economy.coins, stakeLimit(market, outcome, positions))));
  const stakeOz = /^\d+$/.test(amount) ? Number(amount) : NaN;
  const [phase, setPhase] = useState<"idle" | "submitting" | "placed">("idle");
  const [error, setError] = useState<string | null>(null);
  const submission = useRef<ReturnType<typeof createPickOrderSubmission> | null>(null);
  submission.current ??= createPickOrderSubmission();
  const quote = quotePickOrder(market, outcome, stakeOz, economy.coins, positions);

  function setStakeOz(value: string) {
    if (phase === "submitting") return;
    submission.current!.reset();
    setPhase("idle"); setError(null); setStake(value);
  }

  function confirm() {
    if (phase !== "idle") return;
    setPhase("submitting");
    const result = submission.current!.submit({ market, outcome, stakeOz, balanceOz: readEconomy().coins, positions: session.isAuthenticated ? selectPositionsForMarket(readPicks(), market.id) : [] }, {
      authorize: () => {
        // A native modal makes the app's authentication dialog inert until closed.
        if (!session.isAuthenticated) onAuthRequired?.();
        return requireAuth({ intent: "lock your pick" });
      },
      place: placePick,
    });
    if (result.success) { setPhase("placed"); onPlaced(result.success); }
    else { setPhase("idle"); setError(result.error ?? null); }
  }

  return { amount, stakeOz, setStakeOz, phase, confirm, quote, error, balance: economy.coins, isAuthenticated: session.isAuthenticated, hydrating: session.status === "hydrating" };
}

export type PickOrder = ReturnType<typeof usePickOrder>;

const shortcuts = [10, 50, 100];

export function PickOrderForm({ outcome, order, change }: { outcome: PickOutcome; order: PickOrder; /** The way to another answer, beside the one it is about. */ change?: ReactNode }) {
  const id = useId();
  const { quote, phase, amount, stakeOz, setStakeOz, balance } = order;
  const busy = phase === "submitting";
  const poor = order.isAuthenticated && balance < 1;
  const error = order.error ?? (poor ? null : quote.error);
  const presets = [...shortcuts.map((value) => ({ label: String(value), value })), { label: "Max", value: quote.maxStake }];

  return (
    <form className={f.form} onSubmit={(event) => { event.preventDefault(); order.confirm(); }}>
      <div className={f.caption}>
        <span>Stake on <strong>{outcome.label}</strong></span>
        {change}
        {order.isAuthenticated ? <span className={f.free}>{formatInt(balance)} Oz available</span> : null}
      </div>
      <div className={f.stepper}>
        <button type="button" aria-label="Lower the stake by 1 Oz" disabled={busy || !(stakeOz > 1)} onClick={() => setStakeOz(String(stakeOz - 1))}>−</button>
        <label htmlFor={id}>
          <span className="sr-only">Stake in Oz</span><Oz />
          <input id={id} inputMode="numeric" autoComplete="off" placeholder="0" style={{ width: `${Math.max(2, amount.length + 1)}ch` }}
            value={amount} disabled={busy} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : `${id}-win`}
            onChange={(event) => setStakeOz(event.target.value)} onFocus={(event) => event.target.select()} />
        </label>
        <button type="button" aria-label="Raise the stake by 1 Oz" disabled={busy || !quote.maxStake || stakeOz >= quote.maxStake} onClick={() => setStakeOz(String((stakeOz || 0) + 1))}>+</button>
      </div>
      <div className={f.presets} role="group" aria-label="Quick stakes">
        {presets.map(({ label, value }) => <button key={label} type="button" disabled={busy || value <= 0 || value > quote.maxStake} aria-pressed={value === stakeOz} aria-label={`${label === "Max" ? "Max, " : ""}${formatInt(value)} Oz`} onClick={() => setStakeOz(String(value))}>{label}</button>)}
      </div>
      <p id={`${id}-win`} className={c.count} aria-live="polite"><b><Oz />{quote.error ? "–" : formatInt(quote.maxPayoutOz)}</b> to win<span className="sr-only">, your stake included</span></p>
      {poor ? <Link className={c.play} href="/shop?tab=coins"><Go>Get coins</Go></Link> : (
        <button type="submit" className={c.play} disabled={Boolean(quote.error) || busy || phase === "placed" || order.hydrating} aria-busy={busy}>
          <Go>{busy ? "Confirming…" : phase === "placed" ? "Locked" : order.isAuthenticated || order.hydrating ? "Confirm" : "Log in"}</Go>
        </button>
      )}
      {!quote.error && quote.profitOz === 0 ? <p className={f.even}>A win at this amount only returns your stake.</p> : null}
      {quote.note ? <p className={f.even}>{quote.note}</p> : null}
      {error ? <p id={`${id}-error`} className={f.error} role="alert">{error}</p> : null}
    </form>
  );
}
