"use client";

import { useMemo, useState } from "react";

import { marketCanBuy, outcomeFor, positionIsFinal, positionMaxPayout } from "@/domain/predictions";
import { Oz } from "@/features/matches/match-page/covers";
import { Mark } from "@/features/matches/match-page/picks";
import { minuteText } from "@/features/matches/match-page/labels";
import { outcomeFill, scoreOf } from "@/features/picks/market-detail-presentation";
import { settlePosition, usePicks } from "@/features/picks/state/picks-store";
import { Key, SmallKey } from "@/shared/ui";

import { coinsRun, placedPicks, profitOf, signed, type PlacedPick } from "./record";
import { DayHead, Days } from "./days";
import { RunGraph } from "./run-graph";
import { Ticket, Who } from "./ticket";
import s from "./history.module.css";

const coins = (value: number) => value.toLocaleString("en-GB");

export function Picks() {
  const { hydrated, positions } = usePicks();
  const placed = useMemo(() => placedPicks(positions), [positions]);
  const [opened, setOpened] = useState<string[]>([]);
  if (!hydrated) return null;

  const isOpen = ({ position }: PlacedPick) => !positionIsFinal(position) || opened.includes(position.id);
  const open = placed.filter(isOpen).sort((a, b) => order(a) - order(b));
  const riding = placed.filter(({ position }) => !positionIsFinal(position) && position.status !== "settleable").reduce((sum, { position }) => sum + position.stakeOz, 0);
  const { steps, won, of } = coinsRun(placed);
  const reveal = (id: string) => { setOpened((all) => [...all, id]); settlePosition(id); };

  return (
    <div className={s.layout}>
      <RunGraph title="Coins from picks" steps={steps} color="#fdc700" from={0} least={200} format={signed} says={`${won} of ${of} won`} waiting={placed.length ? "Your first result starts the line" : ""} />
      <div className={s.list}>
        {placed.length ? (
          <>
            {open.length ? (
              <section>
                <DayHead end={riding ? `${coins(riding)} coins in play` : undefined}>Open</DayHead>
                <ul className={s.tickets}>{open.map((one) => <PickPlaced key={one.position.id} placed={one} opened={opened.includes(one.position.id)} onReveal={() => reveal(one.position.id)} />)}</ul>
              </section>
            ) : null}
            <Days items={placed.filter((one) => !isOpen(one))} dayOf={({ position }) => position.resolvedAt ?? position.submittedAt}>{(one) => <PickPlaced key={one.position.id} placed={one} />}</Days>
          </>
        ) : <div className={s.nothing}><p>Your first pick starts the line</p><Key href="/picks">See today’s picks</Key></div>}
      </div>
    </div>
  );
}

const rank = { settleable: 0, live: 1, pending: 2, unresolved: 3, won: 0, lost: 0, voided: 0 };
const order = ({ position }: PlacedPick) => rank[position.status];

function PickPlaced({ placed, opened = false, onReveal }: { placed: PlacedPick; opened?: boolean; onReveal?: () => void }) {
  const { position, market, name, about } = placed;
  const outcome = outcomeFor(market, position.outcomeId);
  const over = positionIsFinal(position), ready = position.status === "settleable", live = position.status === "live";
  const profit = profitOf(position);
  const was = Math.round(position.averageProbabilityPercent), is = outcome?.probabilityPercent ?? was;
  const score = live ? scoreOf(market) : null;

  const stub = ready ? <SmallKey gold onPress={onReveal!} label={`Reveal ${name}, ${about}`}>Reveal</SmallKey>
    : position.status === "voided" ? <><b data-lands={opened || undefined}>{coins(position.payoutOz)}<Oz /></b><small>back</small></>
    : over ? <b data-tone={profit > 0 ? "hit" : "miss"} data-lands={opened || undefined}>{signed(profit)}<Oz /></b>
    : <><b data-tone="gold">{coins(positionMaxPayout(position))}<Oz /></b><small>{position.status === "unresolved" ? "Checking" : "to win"}</small></>;

  return (
    <Ticket kind={ready ? "ready" : live ? "live" : over ? "done" : "open"} wash={[outcome ? outcomeFill(outcome) : "#35598a"]} href={ready ? undefined : `/picks/${market.id}`} label={`${name}, ${about}`} stub={stub}>
      <Who name={name} picture={outcome ? <Mark market={market} outcome={outcome} /> : null} under={live || (!over && !ready && marketCanBuy(market)) ? (
        <>
          {live ? <span data-tone="live">{[score?.join("–"), market.liveLabel && market.liveLabel !== "LIVE" ? minuteText(market.liveLabel) : score ? null : "Live"].filter(Boolean).join(", ")}</span> : null}
          {marketCanBuy(market) ? <span aria-label={`was ${was} percent, now ${is}`}>{was}%{is !== was ? <span data-tone={is > was ? "hit" : "miss"}> {is > was ? "▲" : "▼"} {is}%</span> : null}</span> : null}
        </>
      ) : null}>{about}</Who>
    </Ticket>
  );
}
