"use client";

import { AdaptiveDrawer } from "@statoz/design-system/web";
import { Go, coverStyles as c } from "@/features/matches/match-page/covers";

import { setLeagueFilter, setPickSort, setStatusFilter, type PicksSnapshot, type PickSort, type PickStatusFilter } from "../state/picks-store";
import { lookStyles as k } from "./pick-parts";
import t from "./pick-trade-sheet.module.css";
import p from "./picks-screen.module.css";

const leagues = { all: "All", ipl: "IPL", epl: "Premier League", fifa: "World Cup", nba: "NBA", laliga: "LaLiga", "serie-a": "Serie A" };
const states: Record<PickStatusFilter, string> = { all: "All", open: "Open", live: "Live", closed: "Closed", settled: "Settled", voided: "Refunded" };
const sorts: Record<PickSort, string> = { start: "Starts first", closing: "Closes first", new: "Newest", volume: "Most coins", trending: "Moving" };

/** What to show and in which order. It changes the list as you tap, so the button at the end only says how many are left. */
export function PicksSettingsSheet({ open, onClose, picks, count }: { open: boolean; onClose: () => void; picks: PicksSnapshot; count: number }) {
  return (
    <AdaptiveDrawer hud open={open} onClose={onClose} title="Filter and sort picks" className={`${k.look} ${t.sheet}`}>
      <div className={`${t.ticket} ${p.filters}`}>
        <h2 className={k.lit}>Filters</h2>
        <Choice label="League" options={leagues} value={picks.leagueFilter} onChange={setLeagueFilter} />
        <Choice label="Show" options={states} value={picks.statusFilter} onChange={setStatusFilter} />
        <Choice label="Order" options={sorts} value={picks.sort} onChange={setPickSort} />
        <button type="button" className={c.play} onClick={onClose}><Go>{count ? `Show ${count}` : "None left"}</Go></button>
      </div>
    </AdaptiveDrawer>
  );
}

function Choice<Id extends string>({ label, options, value, onChange }: { label: string; options: Record<Id, string>; value: string; onChange: (id: Id) => void }) {
  return (
    <fieldset>
      <legend>{label}</legend>
      {(Object.keys(options) as Id[]).map((id) => <button key={id} type="button" aria-pressed={id === value} onClick={() => onChange(id)}>{options[id]}</button>)}
    </fieldset>
  );
}
