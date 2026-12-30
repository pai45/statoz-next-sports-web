"use client";

import { useEffect, useState } from "react";
import { AdaptiveDrawer } from "@statoz/design-system/web";
import type { PickMarket, PickOutcome } from "@/domain/predictions";
import { MarketOutcomeMark } from "@/features/matches/components/market-outcome-mark";
import { css } from "@/features/matches/match-page/parts";
import { answerName, outcomeFill, outcomeInk, pickHeading, pickSubject } from "../market-detail-presentation";
import { PickOrderForm, usePickOrder } from "./pick-order-form";
import { Lit, lookStyles as k } from "./pick-parts";
import type { PlacedPick } from "./pick-trading";
import t from "./pick-trade-sheet.module.css";

type Trade = { market: PickMarket; outcome: PickOutcome };
type Props = { onClose: () => void; onPlaced: (placed: PlacedPick) => void };

/** An answer tapped on a card: the ticket for it, over the page it was tapped on. */
export function PickTradeSheet({ trade, ...props }: Props & { trade: Trade | null }) {
  return trade ? <Ticket key={`${trade.market.id}:${trade.outcome.id}`} {...trade} {...props} /> : null;
}

function Ticket({ market, outcome, onClose, onPlaced }: Trade & Props) {
  const order = usePickOrder(market, outcome, (success) => onPlaced({ ...success, market, outcome }), onClose);
  const close = () => { if (order.phase !== "submitting") onClose(); };
  const fill = outcomeFill(outcome);
  const heading = pickHeading(market), subject = pickSubject(market);
  // The ticket is taken away, not closed, so the way back to the card it came from is kept here.
  const [card] = useState(() => document.activeElement as HTMLElement | null);
  useEffect(() => () => card?.focus({ preventScroll: true }), [card]);
  return (
    <AdaptiveDrawer hud open onClose={close} title={`${market.question}: ${outcome.label}`} className={`${k.look} ${t.sheet}`}>
      <div className={t.ticket} data-part="face" style={css({ "--fill": fill, "--on": outcomeInk(fill), "--chance": `${outcome.probabilityPercent}%` })}>
        <header>
          {subject === heading ? null : <p>{subject}</p>}
          {heading ? <h2 className={k.lit}><Lit>{heading}</Lit></h2> : null}
          <button type="button" className={t.close} aria-label="Close" onClick={close}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button>
        </header>
        <div className={t.side}>
          <MarketOutcomeMark market={market} outcome={outcome} size={52} />
          <strong>{answerName(market, outcome)}</strong>
          <b aria-label={`${outcome.probabilityPercent}% chance`}>{outcome.probabilityPercent}%</b>
        </div>
      </div>
      <div className={t.ticket} data-part="stub"><PickOrderForm outcome={outcome} order={order} /></div>
    </AdaptiveDrawer>
  );
}
