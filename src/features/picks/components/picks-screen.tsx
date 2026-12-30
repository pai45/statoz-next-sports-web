"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import type { PickMarketType } from "@/domain/predictions";
import { useAuthSession } from "@/features/auth";
import { Go, coverStyles as c } from "@/features/matches/match-page/covers";
import { Back } from "@/features/matches/match-page/parts";
import { PickCover, pickStyles } from "@/features/matches/match-page/picks";
import s from "@/features/matches/match-page/match-page.module.css";
import { pickAbout } from "@/features/matches/pick-titles";

import { resetFilters, selectClaimable, selectFilteredMarkets, selectPositionsForMarket, setTypeFilter, usePicks } from "../state/picks-store";
import { lookStyles as k } from "./pick-parts";
import { usePickTrading } from "./pick-trading";
import { PicksSettingsSheet } from "./picks-settings-sheet";
import p from "./picks-screen.module.css";

const types: { id: PickMarketType | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "match", label: "Matches" },
  { id: "event", label: "Events" },
  { id: "future", label: "Futures" },
];

/** Every open pick as its ticket, bought and claimed in place. */
export function PicksScreen() {
  const picks = usePicks();
  const { isAuthenticated } = useAuthSession();
  const { openTrade, claim, claimAll, overlays } = usePickTrading();
  const [filtering, setFiltering] = useState(false);
  const markets = selectFilteredMarkets(picks);
  const ready = isAuthenticated ? selectClaimable(picks).length : 0;
  const filtered = picks.leagueFilter !== "all" || picks.statusFilter !== "open" || picks.sort !== "start";

  return (
    <div className={`${k.look} ${p.page}`} data-picks-page>
      <header className={p.top}>
        <Leave />
        <h1 className={k.lit}>All picks</h1>
        <div className={p.icons}>
          <Link href="/how-to-play/pick" aria-label="How to play picks" title="How to play"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M9.4 9.3a2.7 2.7 0 1 1 3.9 2.6c-.8.4-1.3 1-1.3 1.9v.2M12 17h.01" /></svg></Link>
          <button type="button" aria-label={filtered ? "Filter and sort picks, filters on" : "Filter and sort picks"} title="Filter" data-on={filtered || undefined} onClick={() => setFiltering(true)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M18 7h2M4 17h2M11 17h9" /><circle cx="15.5" cy="7" r="2.5" /><circle cx="8.5" cy="17" r="2.5" /></svg></button>
        </div>
      </header>

      {ready ? (
        <section className={`${s.yours} ${p.plate}`} aria-label="Your results" data-glow><div className={s.yoursInner}>
          <strong>{ready > 1 ? <><b>{ready}</b> results are in</> : "Your result is in"}</strong>
          <button type="button" className={c.play} onClick={claimAll}><Go>Reveal</Go></button>
        </div></section>
      ) : null}

      <div className={p.tabs} role="group" aria-label="Kind of pick">
        {types.map(({ id, label }) => <button key={id} type="button" aria-pressed={picks.typeFilter === id} onClick={() => setTypeFilter(id)}>{label}</button>)}
      </div>

      {!picks.hydrated ? (
        <div className={pickStyles.line} aria-label="Loading picks" aria-busy="true">{Array.from({ length: 10 }, (_, index) => <span key={index} className={p.blank} />)}</div>
      ) : markets.length ? (
        <div className={pickStyles.line}>
          {markets.map((market) => <PickCover key={market.id} market={market} about={pickAbout(market)} positions={isAuthenticated ? selectPositionsForMarket(picks, market.id) : []} onPick={openTrade} onClaim={claim} />)}
        </div>
      ) : (
        <div className={p.empty}><h2 className={k.lit}>No picks here</h2><button type="button" className={c.play} onClick={resetFilters}><Go>Show all</Go></button></div>
      )}

      <PicksSettingsSheet open={filtering} onClose={() => setFiltering(false)} picks={picks} count={markets.length} />
      {overlays}
    </div>
  );
}

function Leave() {
  const router = useRouter();
  return <button type="button" className={s.back} aria-label="Go back" onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}><Back /></button>;
}
