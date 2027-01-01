"use client";

import { useEffect, useRef, useState } from "react";

import type { PickMarket, PickOutcome, PickPosition } from "@/domain/predictions";
import { MarketOutcomeMark, hasMarketOutcomeMark } from "@/features/matches/components/market-outcome-mark";
import { kindOf } from "@/features/matches/market-team";
import { Oz } from "@/features/matches/match-page/covers";
import { css } from "@/features/matches/match-page/parts";
import { Mark, shortLabel } from "@/features/matches/match-page/picks";

import { findAnswers, outcomeFill } from "../market-detail-presentation";
import m from "./more-answers.module.css";

/** How many of the others stand there before you ask for all of them. */
const atFirst = 9;

type AnswerListProps = {
  market: PickMarket;
  /** Everybody who has no side of the ticket of their own. */
  others: PickOutcome[];
  positions: PickPosition[];
  /** The one that has the fourth side now. */
  current?: PickOutcome;
  onPick: (outcome: PickOutcome) => void;
  onClose: () => void;
};

/** Everybody else who can win it, in place of the stake: the one you pick takes the fourth side. */
export function AnswerList({ market, others, positions, current, onPick, onClose }: AnswerListProps) {
  const [query, setQuery] = useState("");
  const [all, setAll] = useState(false);
  const field = useRef<HTMLInputElement>(null), panel = useRef<HTMLDivElement>(null);
  const kind = kindOf(market), search = `Search all ${market.outcomes.length} ${kind}s`;
  const found = query.trim() ? findAnswers(market, query) : all ? others : others.slice(0, atFirst);
  // On a phone the keyboard would cover the list before you have seen it, so there the list itself takes the keys.
  useEffect(() => { (window.matchMedia("(hover: hover)").matches ? field : panel).current?.focus({ preventScroll: true }); }, []);
  return (
    <div ref={panel} className={m.panel} tabIndex={-1} onKeyDown={(event) => { if (event.key === "Escape") onClose(); }}>
      <div className={m.find}>
        <label>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
          <input ref={field} value={query} placeholder={search} aria-label={search} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="go"
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || !query.trim() || !found[0]) return;
              // The side it goes to has the keys before this one is up, and would take it for a press of its own.
              event.preventDefault();
              onPick(found[0]);
            }} />
        </label>
        <button type="button" aria-label={`Close the ${kind} list`} onClick={onClose}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button>
      </div>
      <div className={m.list}>
        {found.map((outcome) => {
          const held = positions.some(({ outcomeId }) => outcomeId === outcome.id);
          return (
            <button key={outcome.id} type="button" className={m.answer} style={css({ "--fill": outcomeFill(outcome) })} aria-pressed={outcome === current} aria-label={`${outcome.label}, ${outcome.probabilityPercent}% chance${held ? ", you have Oz on it" : ""}`} onClick={() => onPick(outcome)}>
              <i>{hasMarketOutcomeMark(market, outcome) ? <MarketOutcomeMark market={market} outcome={outcome} size={36} /> : <Mark market={market} outcome={outcome} />}</i>
              <span>{shortLabel(market, outcome)}</span>
              {held ? <em><Oz /></em> : null}
              <b>{outcome.probabilityPercent}%</b>
            </button>
          );
        })}
        {!query.trim() && !all && others.length > atFirst ? <button type="button" className={m.all} onClick={() => setAll(true)}>Show all {others.length}</button> : null}
        {found.length ? null : <p className={m.none} role="status">No {kind} found</p>}
      </div>
    </div>
  );
}

export const SwapSign = () => <svg className={m.swap} viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8.5h13M14.5 5l3.5 3.5-3.5 3.5M19 15.5H6M9.5 12 6 15.5 9.5 19" /></svg>;

/** Back to the list, from the answer that came out of it. */
export const ChangeAnswer = ({ market, onPress }: { market: PickMarket; onPress: () => void }) => <button type="button" className={m.change} data-change onClick={onPress}><SwapSign />Change {kindOf(market)}</button>;
