"use client";

import { useMemo, useState } from "react";

import { CheckIcon, FilterChips, PlusIcon, SwapHorizIcon } from "@statoz/design-system/web";
import { pickBlock, slotPositions, spendableOn, swapSlots, type FantasyContest, type FantasyPlayer, type FantasyPosition, type FantasyTeam, type PlayerIndex } from "@/domain/fantasy";
import type { SportMatch } from "@/domain/matches";

import { blockReason, seasonLine, teamOf } from "../labels";
import { Shirt } from "./shirt";
import styles from "./fantasy.module.css";

const positions: FantasyPosition[] = ["GK", "DEF", "MID", "FWD"];

/**
 * Everyone who can be picked, dearest first, starters above the bench.
 * With a slot chosen it lists that position only and picks go into the slot;
 * without one, a pick goes to the first open slot of the player's position.
 */
export function PlayerList({ match, contest, index, team, slot, onPick, onRemove, onAnyPosition, creditsLeft, onSwap, incoming }: {
  match: SportMatch;
  contest: FantasyContest;
  index: PlayerIndex;
  team: FantasyTeam;
  slot: number | null;
  onPick: (slot: number, player: FantasyPlayer) => void;
  onRemove: (player: FantasyPlayer) => void;
  /** Offered beside the pitch, where the list also works on its own. */
  onAnyPosition?: (position: FantasyPosition | null) => void;
  /** Shown beside the filters when the list covers the pitch's own totals; a swap frees what the leaving player cost. */
  creditsLeft?: number;
  /** Brings someone on when their line is already full. */
  onSwap: (player: FantasyPlayer) => void;
  /** The player waiting for someone to make way. */
  incoming?: string;
}) {
  const [side, setSide] = useState("BOTH");
  const [browsing, setBrowsing] = useState<FantasyPosition | null>(null);
  const slots = useMemo(() => slotPositions(team.formation), [team.formation]);
  const position = slot === null ? browsing : slots[slot];
  // Swapping someone out: the rest of the team is no use as a replacement.
  const swapping = slot !== null && team.picks[slot] !== null;

  const rows = useMemo(() => {
    const spendable = new Map<number, number>();
    const target = (player: FantasyPlayer) => slot ?? slots.findIndex((wanted, at) => wanted === player.position && team.picks[at] === null);
    return contest.players
      .filter((player) => !(swapping && team.picks.includes(player.id)) && (position === null || player.position === position) && (side === "BOTH" || match[player.side].shortName === side))
      .sort((a, b) => Number(b.starter) - Number(a.starter) || b.price - a.price || a.name.localeCompare(b.name))
      .map((player) => {
        const into = target(player);
        const seat = into >= 0 ? into : slots.indexOf(player.position);
        if (!spendable.has(seat)) spendable.set(seat, spendableOn(team, index, seat));
        const picked = team.picks.includes(player.id);
        const block = picked ? null : pickBlock(team, index, seat, player, spendable.get(seat));
        const swap = !picked && into < 0 && swapSlots(team, index, player).length > 0;
        const reason = block && !swap ? blockReason(block, player, match) : "";
        return { player, into, picked, swap, reason };
      });
  }, [contest.players, index, match, position, side, slot, slots, swapping, team]);

  const groups = [["Starting", rows.filter((row) => row.player.starter)], ["Substitutes", rows.filter((row) => !row.player.starter)]] as const;

  return <div className={styles.list}>
    <div className={styles.listFilters}>
      {onAnyPosition ? <FilterChips label="Position" className={styles.chips} options={["ALL", ...positions]} selected={position ?? "ALL"}
        onSelect={(value) => { const next = value === "ALL" ? null : (value as FantasyPosition); setBrowsing(next); onAnyPosition(next); }} /> : null}
      <div className={styles.filterRow}>
        <FilterChips label="Team" className={styles.chips} options={["BOTH", match.home.shortName, match.away.shortName]} selected={side} onSelect={setSide} />
        {creditsLeft === undefined ? null : <p><b>{creditsLeft.toFixed(1)}</b> {swapping ? "to spend" : "left"}</p>}
      </div>
    </div>
    {groups.map(([title, group]) => group.length ? <section key={title} aria-label={title}>
      <h3 className={styles.listHeading}>{title}</h3>
      <ul>
        {group.map(({ player, into, picked, swap, reason }) => <li key={player.id}>
          <button type="button" className={styles.playerRow} data-picked={picked || undefined} data-incoming={incoming === player.id || undefined} aria-pressed={picked} aria-disabled={Boolean(reason) || undefined}
            onClick={() => { if (picked) onRemove(player); else if (swap) onSwap(player); else if (!reason) onPick(into, player); }}>
            <Shirt kit={contest.kits[player.side]} number={player.number} className={styles.rowShirt} />
            <span className={styles.rowCopy}>
              <strong>{player.name}</strong>
              <small>{reason ? <em>{reason}</em> : <>{teamOf(player, match).shortName} · {position ? "" : `${player.position} · `}{seasonLine(player)}</>}</small>
            </span>
            <span className={styles.rowPrice}><span className="sr-only">Credits: </span>{player.price.toFixed(1)}</span>
            <span className={styles.rowAction} aria-hidden="true">{picked ? <CheckIcon size={16} /> : swap ? <SwapHorizIcon size={16} /> : <PlusIcon size={16} />}</span>
          </button>
        </li>)}
      </ul>
    </section> : null)}
  </div>;
}
