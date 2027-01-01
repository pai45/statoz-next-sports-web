"use client";

import { useEffect, useState } from "react";
import { outcomeFor, pickCardResult, type PickMarket, type PickPosition } from "@/domain/predictions";
import type { ClockFormat } from "@/features/matches/clock-format";
import { Oz } from "@/features/matches/match-page/covers";
import { css } from "@/features/matches/match-page/parts";
import { Mark } from "@/features/matches/match-page/picks";
import { useBrowserTimeZone, useClockFormat } from "@/features/matches/use-browser-time-zone";
import { formatInt } from "@/shared/utils";
import { marketTimestamp, matchOf, outcomeFill } from "../market-detail-presentation";
import b from "./my-bets.module.css";

const states = { open: "Pending", live: "Live", unresolved: "Checking", won: "Won", lost: "Lost", void: "Refunded" };

export function betSummary(market: PickMarket, position: PickPosition, timeZone: string, clock?: ClockFormat) {
  const result = pickCardResult(market, position);
  const status = states[result.state];
  const value = result.resolved ? result.payout : result.potential;
  const label = result.resolved ? "Return" : "To win";
  const match = matchOf(market);
  const fixture = match && match.sport !== "motorsport" ? `${match.home.name} v ${match.away.name}` : market.contextTitle;
  const text = [
    `StatOz Picks · ${position.leagueLabel}`,
    market.type === "event" ? fixture : null,
    position.marketQuestion,
    `${position.outcomeLabel} · ${status}`,
    `Stake ${formatInt(position.stakeOz)} Oz · ${label} ${formatInt(value)} Oz`,
    marketTimestamp(position.submittedAt, false, timeZone, clock),
  ].filter(Boolean).join("\n");
  return { status, value, label, text, state: result.state };
}

type Props = { market: PickMarket; positions: PickPosition[]; onClaim: (position: PickPosition) => void };

export function MyBets({ market, positions, onClaim }: Props) {
  const [expanded, setExpanded] = useState(false);
  const ordered = positions.toSorted((a, b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt));
  const visible = expanded ? ordered : ordered.slice(0, 3);
  const total = ordered.reduce((sum, bet) => sum + bet.stakeOz, 0);
  return (
    <section className={b.bets}>
      <header className={b.heading}>
        <h3>My bets ({ordered.length})</h3>
        {total > 0 ? <span className={b.total}><Oz />{formatInt(total)} <span>staked</span></span> : null}
      </header>
      {ordered.length === 0 ? <p className={b.empty}>No bets on this pick yet.</p> : (
        <ol className={b.slips}>
          {visible.map((position) => (
            <BetSlip key={position.id} market={market} position={position} onClaim={onClaim} />
          ))}
        </ol>
      )}
      {ordered.length > 3 ? <button type="button" className={b.more} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? "Show fewer" : `Show all ${ordered.length} bets`}</button> : null}
    </section>
  );
}

type SlipProps = Omit<Props, "positions"> & { position: PickPosition };

function BetSlip({ market, position, onClaim }: SlipProps) {
  const timeZone = useBrowserTimeZone(), clock = useClockFormat();
  const [manual, setManual] = useState("");
  const outcome = outcomeFor(market, position.outcomeId);
  const summary = betSummary(market, position, timeZone, clock);
  const placed = marketTimestamp(position.submittedAt, true, timeZone, clock);
  const label = `${position.outcomeLabel}, ${formatInt(position.stakeOz)} Oz, ${placed}`;
  return (
    <li>
      <article className={b.slip} data-state={summary.state} aria-label={`${label}, ${summary.status}`}
        style={css({ "--fill": outcome ? outcomeFill(outcome) : "var(--soft)" })}>
        <div className={b.face}>
          <div className={b.identity}>
            {outcome ? <span className={b.mark}><Mark market={market} outcome={outcome} /></span> : null}
            <div>
              <strong>{position.outcomeLabel}</strong>
              <time dateTime={position.submittedAt}>{placed}</time>
            </div>
          </div>
          <span className={b.state}>{summary.status}</span>
          <div className={b.figures}>
            <span>Stake<b><Oz />{formatInt(position.stakeOz)}</b></span>
            <i aria-hidden="true" />
            <span>{summary.label}<b><Oz />{formatInt(summary.value)}</b></span>
          </div>
          {position.status === "settleable" ? (
            <button className={b.claim} type="button" onClick={() => onClaim(position)}>
              {summary.state === "lost" ? "Result" : summary.state === "void" ? "Refund" : "Claim"}
            </button>
          ) : null}
        </div>
        <ShareBet text={summary.text} onManual={setManual} label={label} />
      </article>
      {manual ? (
        <label className={b.manual}>
          Copy this bet
          <textarea readOnly rows={6} value={manual} onFocus={(event) => event.target.select()} />
        </label>
      ) : null}
    </li>
  );
}

function ShareBet({ text, label, onManual }: { text: string; label: string; onManual: (message: string) => void }) {
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 2200);
    return () => window.clearTimeout(timer);
  }, [notice]);
  async function share() {
    setNotice("");
    onManual("");
    const url = window.location.origin + window.location.pathname;
    if (navigator.share) {
      try {
        await navigator.share({ title: "My StatOz pick", text, url });
        setNotice("Shared");
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    const message = `${text}\n${url}`;
    try {
      await navigator.clipboard.writeText(message);
      setNotice("Copied");
    } catch {
      onManual(message);
    }
  }
  return (
    <button type="button" className={b.share} aria-label={`Share bet on ${label}`} onClick={share}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {notice ? <path d="m4 12 5 5L20 6" /> : (
          <>
            <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
            <path d="M8.6 10.5 15.4 6.5M8.6 13.5l6.8 4" />
          </>
        )}
      </svg>
      <span className="sr-only" role="status">{notice}</span>
    </button>
  );
}
