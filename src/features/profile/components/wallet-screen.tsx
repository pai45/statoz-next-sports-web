"use client";

import { useMemo, useState, type CSSProperties, type ReactNode } from "react";

import { PaidIcon, ShopIcon, StyleIcon } from "@statoz/design-system/web";
import { loginHref, useAuthSession } from "@/features/auth";
import { marketCanBuy, outcomeFor, positionIsFinal, positionMaxPayout } from "@/domain/predictions";
import { useEconomy } from "@/features/economy";
import { Oz } from "@/features/matches/match-page/covers";
import { Mark } from "@/features/matches/match-page/picks";
import { useStart } from "@/features/matches/match-page/hero";
import { matchOf } from "@/features/picks/market-detail-presentation";
import { usePicks } from "@/features/picks/state/picks-store";
import { Bust } from "@/features/shop/components/spotlight";
import { useWorn } from "@/features/shop/hooks/use-worn";
import { avatarPrices, ownsProduct, type ShopProduct } from "@/features/shop/lib/shop-catalog";
import type { ShopTeam } from "@/mocks/shop/teams";
import { Key, Row, SmallKey, Title } from "@/shared/ui";
import { publicAsset } from "@/shared/config";
import { formatInt } from "@/shared/utils";

import { RunGraph } from "../history/run-graph";
import { placedPicks, type PlacedPick, type Step } from "../history/record";
import { playersOf, teamOfClub } from "../state/goods";
import { useBuyLook } from "../state/use-buy-look";
import { useIsHydrated, useProfileIdentity } from "../state/profile-identity";
import { CoinRow, coinEntries, ItemMark, Receipt, type CoinEntry } from "./coin-rows";
import { OpenResults } from "./open-results";
import { Acts, Coins, Ghost, More, signedCoins, Tile } from "./parts";
import { ProfileTabPage, Two } from "./profile-page";
import { Nameplate, Plinth, Stage, Thing } from "./stage";
import s from "./wallet.module.css";

/** Your coins: how many, what they are riding on, what they could get you, and where they went. */
export function WalletScreen() {
  const ready = useIsHydrated(), { status } = useAuthSession();
  return (
    <ProfileTabPage tab="wallet">
      {!ready || status === "hydrating" ? <Two stage={<Stage label="Loading"><Thing><span className={s.nopile} /></Thing><Plinth id="purse-wait" /></Stage>}><div className={s.waiting} aria-busy="true"><Ghost height={18} width={120} /><Ghost height={64} /><Ghost height={200} /></div></Two>
        : status === "guest" ? <GuestWallet /> : <Wallet />}
    </ProfileTabPage>
  );
}

/** The more there is, the bigger the pile. */
const pileFor = (coins: number) => (coins >= 5000 ? "pro" : coins >= 1500 ? "starter" : "rookie");
function Purse({ coins, under, children }: { coins: number; under?: ReactNode; children: ReactNode }) {
  const { banner } = useWorn();
  return (
    <Stage label="Your coins" bannerId={banner} low>
      {/* eslint-disable-next-line @next/next/no-img-element -- already at the size it is shown */}
      <Thing top={22}><img className={s.pile} data-few={coins < 300 || undefined} src={publicAsset(`/assets/profile/coins/${pileFor(coins)}.webp`)} alt="" width="166" height="150" /></Thing>
      <Plinth id="purse" />
      <Nameplate name={formatInt(coins)} coins under={under} />
      <div className={s.under}>{children}</div>
    </Stage>
  );
}

function GuestWallet() {
  return (
    <Two stage={<Purse coins={1000}><div className={s.login}><Key href={loginHref("/profile/wallet")}>Log in</Key><p>They are yours when you log in</p></div></Purse>}>
      <section>
        <Title>What coins do</Title>
        <ul className={s.rows}><Row mark={<Tile><PaidIcon size={22} /></Tile>} title="Picks" note="Put coins on what will happen" href="/picks" /><Row mark={<ItemMark kind="avatar" id="eng-declan-rice" />} title="Shop" note="Players, frames and banners" href="/shop" /></ul>
      </section>
    </Two>
  );
}

function Wallet() {
  const economy = useEconomy(), { positions } = usePicks(), { clubs } = useProfileIdentity();
  const { placed, waiting, riding } = useMemo(() => {
    const placed = placedPicks(positions);
    return { placed, waiting: placed.filter(({ position }) => position.status === "settleable"), riding: placed.filter(({ position }) => !positionIsFinal(position) && position.status !== "settleable") };
  }, [positions]);
  const { transactions } = economy, entries = useMemo(() => coinEntries(transactions, placed), [transactions, placed]);
  const inPlay = riding.reduce((sum, { position }) => sum + position.stakeOz, 0), team = teamOfClub(clubs[0]);
  const [opening, setOpening] = useState<PlacedPick[] | null>(null), [receipt, setReceipt] = useState<CoinEntry | null>(null);
  const fresh = entries.length < 2 && !placed.length;

  return (
    <>
      <Two stage={<Purse coins={economy.coins} under={inPlay ? `${formatInt(inPlay)} in play` : undefined}><Acts items={[{ label: "Get coins", icon: <PaidIcon size={19} />, href: "/profile/earn" }, { label: "Shop", icon: <ShopIcon size={19} />, href: "/shop" }]} /></Purse>}>
        {waiting.length ? <ul className={s.waits}><Row gold mark={waiting.slice(0, 2).map(({ position, market }) => <PickMark key={position.id} position={position} market={market} />)} title={waiting.length === 1 ? "1 result to open" : `${waiting.length} results to open`} end={<SmallKey gold onPress={() => setOpening(waiting)}>Open</SmallKey>} /></ul> : null}
        {riding.length ? (
          <section>
            <Title end={<Coins>{formatInt(inPlay)}</Coins>}>In play</Title>
            <ul className={s.rows}>{riding.map((one) => <Riding key={one.position.id} {...one} />)}</ul>
          </section>
        ) : null}
        {fresh ? (
          <section>
            <Title>Ways to use them</Title>
            <ul className={s.rows}>
              <Row mark={<Tile><PaidIcon size={22} /></Tile>} title="Make a pick" note="Be right and win more" end={<SmallKey href="/picks">Pick</SmallKey>} />
              <Row mark={<Tile><StyleIcon size={22} /></Tile>} title="Get a player" note={`From ${avatarPrices.bronze} coins`} end={<SmallKey href="/shop?tab=players">Shop</SmallKey>} />
            </ul>
          </section>
        ) : null}
        {team ? <Squad team={team} coins={economy.coins} /> : null}
        {fresh ? null : <Month entries={entries} coins={economy.coins} />}
        <section>
          <Title end={entries.length > 3 ? <More href="/profile/coins" label="All coins in and out">All</More> : undefined}>Latest</Title>
          <ul className={s.rows}>{entries.slice(0, 3).map((entry) => <CoinRow key={entry.id} entry={entry} onPress={() => setReceipt(entry)} />)}</ul>
        </section>
      </Two>
      {opening ? <OpenResults picks={opening} onClose={() => setOpening(null)} /> : null}
      {receipt ? <Receipt entry={receipt} onClose={() => setReceipt(null)} /> : null}
    </>
  );
}

function PickMark({ position, market }: Pick<PlacedPick, "position" | "market">) {
  const outcome = outcomeFor(market, position.outcomeId);
  return outcome ? <Mark market={market} outcome={outcome} /> : null;
}

function Riding({ position, market, name, about }: PlacedPick) {
  const match = matchOf(market), when = useStart(match?.kickoff ?? position.submittedAt), live = position.status === "live";
  return <Row mark={<PickMark position={position} market={market} />} title={name} note={live ? <span data-tone="live">Live, {about}</span> : marketCanBuy(market) && match ? `${about} · ${when}` : about} value={<span className={s.stake}>{formatInt(position.stakeOz)}<Oz /></span>} under={`wins ${formatInt(positionMaxPayout(position))}`} href={`/picks/${market.id}`} />;
}

/* ---- Your club's players ---- */

/** Four of them: yours in colour, the rest in the dark until you get them. The button gets the one you tap. */
function Squad({ team, coins }: { team: ShopTeam; coins: number }) {
  const economy = useEconomy(), all = useMemo(() => playersOf(team).slice(0, 4), [team]), mine = (one: ShopProduct) => ownsProduct(one, economy);
  const left = all.filter((one) => !mine(one)).sort((a, b) => a.price - b.price), [tapped, setTapped] = useState<string | null>(null);
  const next = left.find(({ id }) => id === tapped) ?? left[0], { buy, moment } = useBuyLook(Boolean(next) && next.price <= coins);
  if (!all.length) return null;
  return (
    <section>
      <Title end={<span className={s.soft}>{all.length - left.length} of {all.length}</span>}>Your {team.name}</Title>
      <div className={s.squad} style={{ "--team": team.glow } as CSSProperties}>
        <ul>
          {all.map((one) => {
            const has = mine(one), face = <><Bust avatarId={one.id} frameId={has ? team.frameId : null} className={s.bust} /><strong>{one.plate}</strong>{has ? <small data-yours>Yours</small> : <small><Oz />{one.price}</small>}</>;
            return <li key={one.id} data-has={has || undefined}>{has ? <span>{face}</span> : <button type="button" aria-pressed={one === next} aria-label={`${one.name}, ${one.price} coins`} onClick={() => setTapped(one.id)}>{face}</button>}</li>;
          })}
        </ul>
        {next ? next.price <= coins ? <Key tone="gold" onPress={() => buy([next])}>Get {next.plate}<span className={s.price}><Oz />{next.price}</span></Key>
          : <p className={s.short}><span><b>{formatInt(next.price - coins)}</b> more coins for {next.plate}</span><SmallKey href="/profile/earn">Get coins</SmallKey></p> : null}
      </div>
      {moment}
    </section>
  );
}

/* ---- The last month ---- */

const month = 30 * 86_400_000;
function Month({ entries, coins }: { entries: CoinEntry[]; coins: number }) {
  // The day is read once: a graph must not move while it is looked at.
  const [since] = useState(() => Date.now() - month);
  const inside = entries.filter(({ at }) => Date.parse(at) >= since).reverse();
  const steps = inside.map((entry): Step => ({ id: entry.id, value: entry.balanceAfter, label: entry.title, result: signedCoins(entry.delta), tone: entry.delta > 0 ? "hit" : undefined, at: entry.at }));
  if (steps.length < 2) return null;
  return <div className={s.month}><RunGraph title="Last 30 days" steps={steps} color="#fdc700" from={inside[0].balanceAfter - inside[0].delta} least={200} limits={[0, Infinity]} format={formatInt} says={`${formatInt(coins)} now`} waiting="" /></div>;
}
