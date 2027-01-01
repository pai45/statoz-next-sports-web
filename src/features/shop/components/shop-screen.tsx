"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { CheckIcon } from "@statoz/design-system/web";
import { sportOrder, type Sport } from "@/domain/sports";
import { useAuthSession, useRequireAuth } from "@/features/auth";
import { addCoinTopUp, equipCosmetic, purchaseItem, readEconomy, useEconomy, useIsEconomyHydrated } from "@/features/economy";
import { labelFor } from "@/features/matches/components/sport-hub-tabs";
import { SportIcon } from "@/features/matches/components/sport-icon";
import { allPlayerCards } from "@/features/packs/data/catalog";
import { portraitForCard } from "@/features/packs/data/portraits";
import { coinBundles, type CoinBundle } from "@/mocks/shop";
import { shopTeams, squadOf } from "@/mocks/shop/teams";
import { usePrefersReducedMotion } from "@/shared/hooks";
import { formatInt } from "@/shared/utils";

import { useGold } from "../hooks/use-gold";
import { useWorn } from "../hooks/use-worn";
import { bannerById } from "../lib/banners";
import { equipShopItem } from "../lib/equip-shop-item";
import { dealPrice, lookAround, lookFinder, piecesOf, priceOf, shelve, teamWorn, type TeamLook } from "../lib/looks";
import { buildShopCatalog, inOrder, ownsProduct, searchShop, shopKinds, slotFromTab, type ShopKind, type ShopProduct, type ShopSlot, type Worn } from "../lib/shop-catalog";
import { openDay, useShopDay } from "../state/day-store";
import { CoinPiles, CoinSpotlight } from "./coin-piles";
import { ShopFront } from "./front";
import type { Bought, Gold } from "./moment";
import { Scene } from "./scene";
import { Shelf } from "./shelf";
import { ShopBar, slotNames } from "./shop-bar";
import { Coin, ShopTile, type TileState } from "./shop-tile";
import { Bust, Hall } from "./spotlight";
import { Stand } from "./stand";
import { Spark, Today } from "./today";
import styles from "./shop.module.css";

const BuyMoment = dynamic(() => import("./moment").then((part) => part.BuyMoment), { ssr: false });
const PackMoment = dynamic(() => import("./moment").then((part) => part.PackMoment), { ssr: false });

const nouns: Record<ShopKind, string> = { avatar: "", frame: "frame", banner: "banner" };
const tabs: Record<ShopSlot, string | null> = { today: null, avatar: "players", frame: "frames", banner: "banners", coins: "coins" };
/** "Lakers frame", "Ferrari banner"; a player is just their name. */
const fullName = (product: ShopProduct) => `${product.name} ${nouns[product.kind]}`.trim();
const capital = (word: string) => word[0].toUpperCase() + word.slice(1);

const catalog = buildShopCatalog(allPlayerCards.flatMap((card) => {
  const src = portraitForCard(card);
  return src ? [{ card, src }] : [];
}));
const find = lookFinder(catalog);
const worthOf = (products: readonly ShopProduct[]) => products.reduce((sum, product) => sum + product.price, 0);

const metals: Record<NonNullable<ShopProduct["tier"]>, string> = { platinum: "#6fd8ff", gold: "#ffc93a", silver: "#c9d8f2", bronze: "#ff9d4d" };
/** The light something has inside: its team's, or else its own metal's. */
function lightOf({ kind, id, tier }: ShopProduct): { glow: string; stripes: string } {
  const team = shopTeams.find((entry) => (kind === "frame" ? entry.frameId === id : kind === "avatar" ? squadOf(entry.frameId).includes(id) : false));
  if (team) return team;
  const glow = kind === "banner" ? bannerById(id).accent : tier ? metals[tier] : "#5cdfff";
  return { glow, stripes: `${glow},color-mix(in srgb, ${glow} 50%, #fff) 50%,${glow}` };
}

/** Where the bar under the menu ends while the page scrolls. */
function barBottom(inside: HTMLElement): number {
  const bar = inside.closest("[data-shop-page]")!.querySelector<HTMLElement>("[data-sport-bar]")!;
  return parseFloat(getComputedStyle(bar).top) + bar.offsetHeight;
}
/** How far down the page the goods come up to the bar. Beside the player they are there from the start. */
function goodsTop(side: HTMLElement, goods: HTMLElement): number {
  return getComputedStyle(side).position === "sticky" ? 0 : Math.max(0, Math.round(goods.getBoundingClientRect().top + window.scrollY - barBottom(side)));
}
function toStage() {
  window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
}

/** Search results drawn at once. More come as the end of them nears. */
const batch = 72;

/** The page before the browser has said who is looking. */
export function ShopDoor() {
  return (
    <div className={styles.shop} data-shop-page>
      <Hall className={styles.hall} />
      <Scene />
      <h1 className="sr-only">Shop</h1>
      <ShopBar selected="today" />
      <div className={styles.width}><div className={styles.side} /><div className={styles.case} /></div>
    </div>
  );
}

/** What was just done, in place of what could be bought. */
type Note = { title: string; line: string; done?: boolean; glow?: string };

/**
 * The Shop: the player on a stage that is the page itself, and everything they
 * could have in one case beside them, in the same width as Matches and Quiz. It
 * opens on what is on offer today. A tap on what is yours puts it on for good; a
 * tap on anything else tries it on, and the button under the player buys all of
 * it. On a phone the player scrolls away with the page, and that button comes to
 * the foot of the screen for what was tapped further down.
 */
export function ShopScreen({ searching = false }: { searching?: boolean }) {
  const params = useSearchParams();
  const economy = useEconomy();
  const requireAuth = useRequireAuth();
  const guest = useAuthSession().status === "guest";
  const hydrated = useIsEconomyHydrated();
  const worn = useWorn();
  const day = useShopDay(find);

  const [slot, setSlot] = useState<ShopSlot>("today");
  const [sport, setSport] = useState<Sport>("football");
  /** The shelf that shows all it has. */
  const [whole, setWhole] = useState<string | null>(null);
  const [bundle, setBundle] = useState(() => coinBundles.find(pack => pack.tag === "POPULAR") ?? coinBundles[0]);
  /** Tried on, the last one tapped at the end. */
  const [picked, setPicked] = useState<readonly ShopProduct[]>([]);
  /** Today's page puts a whole look on: the look of this team, or the deal, which is on before anything is tapped. */
  const [choice, setChoice] = useState<string | null>(null);
  const [note, setNote] = useState<Note | null>(null);
  const [landed, setLanded] = useState(0);
  /** What was just bought, while it is all there is to see. `docked`: they were further down the page. */
  const [moment, setMoment] = useState<{ bought: Bought; rest: { products: readonly ShopProduct[]; price: number } | null; ready: Promise<Gold>; docked: boolean } | null>(null);
  const [pack, setPack] = useState<{ bundle: CoinBundle; purse: number; ready: Promise<Gold> } | null>(null);
  const moments = useRef(0);
  /** The front of the day, from the press that opens it until the last piece is in its place. */
  const [front, setFront] = useState<"opening" | "leaving" | null>(null);
  /** They were in the Shop before the day began, so its shutter comes down in front of them. */
  const [inside, setInside] = useState(false);
  const [query, setQuery] = useState<string | null>(searching ? "" : null);
  const [count, setCount] = useState(batch);
  const panel = useRef<HTMLElement>(null);
  const side = useRef<HTMLElement>(null);
  const grid = useRef<HTMLUListElement>(null);
  /** The player and their button have gone up out of sight. */
  const [away, setAway] = useState(false);

  // Links say what to open: `?tab=coins`, `?focus=frame_lakers`, `?q=messi`. The page writes the first of them itself.
  const asked = params.toString();
  const [answered, setAnswered] = useState<string | null>(null);
  if (asked !== answered) {
    setAnswered(asked);
    const wanted = params.get("focus") ? catalog.find((product) => product.id === params.get("focus")) : undefined;
    const field = wanted?.sport ?? sportOrder.find((value) => value === params.get("sport"));
    if (field) setSport(field);
    setSlot(wanted?.kind ?? slotFromTab(params.get("tab")) ?? (params.get("sport") ? "avatar" : "today"));
    if (wanted) { setPicked([wanted]); setNote(null); }
    if (params.get("q")) setQuery(params.get("q"));
  }
  /** Keeps the address in step, so a reload or a shared link opens the same Shop. */
  function open(to: ShopSlot, field: Sport = sport) {
    const url = new URL(window.location.href);
    for (const key of ["focus", "q", "tab", "sport"]) url.searchParams.delete(key);
    if (tabs[to]) url.searchParams.set("tab", tabs[to]);
    if (to === "avatar") url.searchParams.set("sport", field);
    setSlot(to); setSport(field); setQuery(null); setWhole(null); setNote(null);
    window.history.replaceState(null, "", url);
  }

  /* ---- The case ---- */

  const words = query?.trim() ?? "";
  // It is put in order when it is opened, not when something is bought: what was just tapped must not jump away.
  const opening = `${hydrated}|${sport}|${slot}|${words}`;
  const [laid, setLaid] = useState({ opening, economy, worn });
  if (laid.opening !== opening) { setLaid({ opening, economy, worn }); setCount(batch); }
  const showing = words ? "found" : slot;
  const found = useMemo(() => (words ? inOrder(searchShop(catalog, words), laid.economy, laid.worn, false) : []), [words, laid]);
  const shelves = useMemo(() => {
    if (slot === "today" || slot === "coins") return [];
    return shelve(inOrder(catalog.filter((product) => product.kind === slot), laid.economy, laid.worn, false), slot, sport, labelFor);
  }, [slot, sport, laid]);
  const stateOf = (product: ShopProduct): TileState => (worn[product.kind] === product.id ? "on" : ownsProduct(product, economy) ? "yours" : "sale");

  // Another tab starts at the top of the page. Another sport starts at the top of its goods, for whoever was past that
  // already, and what is found comes right under the field: a phone's keyboard covers the rest.
  const last = useRef(slot);
  useEffect(() => {
    const turned = last.current !== slot, goods = goodsTop(side.current!, panel.current!);
    last.current = slot;
    const top = words ? goods : turned ? 0 : Math.min(window.scrollY, goods);
    if (window.scrollY !== top) window.scrollTo({ top, behavior: "instant" });
  }, [opening, slot, words]);
  useEffect(() => {
    const node = side.current!;
    // Gone once less than half of the button is left under the bar.
    const watch = new IntersectionObserver(([entry]) => setAway(!entry.isIntersecting && entry.boundingClientRect.top < 0), { rootMargin: `-${barBottom(node) + 30}px 0px 0px` });
    watch.observe(node);
    return () => watch.disconnect();
  }, []);
  const more = count < found.length;
  useEffect(() => {
    if (!more) return;
    const nearEnd = () => { if (grid.current && grid.current.getBoundingClientRect().bottom < window.innerHeight + 600) setCount((now) => now + batch); };
    window.addEventListener("scroll", nearEnd, { passive: true });
    return () => window.removeEventListener("scroll", nearEnd);
  }, [more]);

  /* ---- On the stage ---- */

  const reduced = usePrefersReducedMotion();
  const has = (product: ShopProduct) => ownsProduct(product, economy);
  const deal = useMemo(() => (day?.deal ? find(day.deal) : null), [day]);
  const shut = showing === "today" && query === null && deal !== null && !day!.opened;
  if (day && !shut && !front && !inside) setInside(true);
  const enter = useCallback(() => setFront("leaving"), []);
  const settle = useCallback(() => setFront(null), []);
  // The button they pressed goes with what lay over the page, so the focus moves on with it. Only then: nothing under an open dialog can have it.
  const covered = shut || front !== null, under = covered || moment !== null || pack !== null, before = useRef(under), pressed = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (before.current && !under && document.activeElement === document.body) (pressed.current?.isConnected ? pressed.current : side.current)?.focus({ preventScroll: true });
    if (!under) pressed.current = null;
    before.current = under;
  }, [under]);
  const looks = useMemo(() => (day?.looks ?? []).flatMap((look) => find(look) ?? []), [day]);
  // What is theirs in full is worn, not tried.
  const wanted = showing !== "today" ? null : choice && choice !== "deal" ? looks.find((look) => look.team.frameId === choice) : day?.opened ? deal : null;
  const chosen = wanted && !piecesOf(wanted).every(has) ? wanted : null;
  const tries = chosen ? piecesOf(chosen) : showing === "today" || picked.every(has) ? [] : picked;
  const wear = (kind: ShopKind) => tries.find((product) => product.kind === kind)?.id ?? worn[kind];
  const on: Worn = { avatar: wear("avatar"), frame: wear("frame"), banner: wear("banner") };
  const team = teamWorn(on);
  const offer = chosen && chosen === deal ? dealPrice(chosen, economy) : null;
  const total = offer ? offer.price : priceOf(tries, economy);

  /** The rest of a team's look around the last thing tapped, or around who they are. */
  const known = (kind: ShopKind) => catalog.find((product) => product.kind === kind && product.id === on[kind]);
  const face = known("avatar");
  const around = showing === "today" || showing === "coins" ? null : [tries.at(-1), face, known("frame")].reduce<TeamLook | null>((look, product) => look ?? (product ? lookAround(product, on, economy, find) : null), null);
  const missing = around ? piecesOf(around).filter((product) => on[product.kind] !== product.id) : [];

  /** What a purchase is shown with, made while they are still deciding. */
  const gold = useGold(!reduced && !guest && (tries.length > 0 || showing === "coins"));

  // Held in a ref so a piece keeps the same handler, and a tap redraws two of them and not seventy.
  const act = useRef<(product: ShopProduct) => void>(() => {});
  useEffect(() => {
    act.current = (product) => {
      const others = tries.filter((other) => other.kind !== product.kind);
      const state = stateOf(product);
      setNote(null);
      if (state === "sale") {
        setPicked(tries.includes(product) ? tries.filter((other) => other !== product) : [...others, product]);
        return;
      }
      setPicked(others);
      // What is on already comes back from under a try. A frame can also go: a player and a banner cannot.
      const goes = state === "on" && product.kind === "frame" && others.length === tries.length;
      if (goes) equipCosmetic("frame", null);
      else equipShopItem(product.kind, product.id);
      if (!others.length) setNote({ title: product.name, line: goes ? "Frame is off" : "On you" });
    };
  });
  const tap = useCallback((product: ShopProduct) => act.current(product), []);

  function putOn(products: readonly ShopProduct[]) {
    for (const product of products) equipShopItem(product.kind, product.id);
  }
  function choose(look: TeamLook) {
    setChoice(look === deal ? "deal" : look.team.frameId);
    setNote(null);
    if (piecesOf(look).every(has)) { putOn(piecesOf(look)); setNote({ title: `${look.team.name} set`, line: "On you" }); }
  }
  function addRest() {
    setNote(null);
    if (missing.every(has) && !tries.length) { putOn(missing); return; }
    setPicked([...tries.filter((product) => !missing.some((other) => other.kind === product.kind)), ...missing]);
  }
  function clear() {
    const last = tries.at(-1);
    setPicked([]);
    setNote(null);
    // The button that was pressed goes away with the items, so the last of them takes the focus.
    (document.getElementById(last?.key ?? "") ?? side.current)?.focus({ preventScroll: true });
  }
  /** Pays for these and puts them on. `free` come with the deal. The moment that follows is only the showing of it: all is paid and kept by then. */
  function buy(products: readonly ShopProduct[], free: readonly ShopProduct[] = []) {
    const before = readEconomy(), items = shopKinds.flatMap((kind) => products.find((product) => product.kind === kind && !ownsProduct(product, before)) ?? []);
    const costs = (product: ShopProduct) => (free.includes(product) ? 0 : product.price), paid = items.reduce((sum, product) => sum + costs(product), 0);
    if (!items.length || !requireAuth({ intent: "buy this" }) || paid > before.coins) return;
    if (!items.every((product) => purchaseItem({ kind: product.kind, id: product.id, price: costs(product), title: free.includes(product) ? `${fullName(product)}, free in the deal` : fullName(product) }).ok)) return;
    putOn(products);
    setPicked([]);
    const wears: Worn = { ...on }, now = readEconomy();
    for (const product of products) wears[product.kind] = product.id;
    const whole = teamWorn(wears);
    setNote(whole ? { title: "Set complete", line: `${capital(whole.colour)} glow unlocked`, done: true, glow: whole.glow }
      : { title: products.length > 1 ? products.map((product) => product.plate).join(" + ") : products[0].name, line: products.length > 1 ? `All ${products.length} are yours` : "Yours, and on you" });
    if (reduced) {
      // Bought further down, they go up to see it on.
      if (docked) toStage();
      side.current?.focus({ preventScroll: true });
      return;
    }
    // The set it is a part of. All they just got has to be in it: what is offered next never takes the place of that.
    const inSet = [items.at(-1), ...(["avatar", "frame"] as const).map((kind) => catalog.find((product) => product.kind === kind && product.id === wears[kind]))]
      .flatMap((product) => (product ? lookAround(product, wears, now, find) ?? [] : [])).find((look) => items.every((item) => piecesOf(look).includes(item))) ?? null;
    const left = inSet ? piecesOf(inSet).filter((product) => wears[product.kind] !== product.id) : [], price = priceOf(left, now);
    const look = whole || price ? inSet : null, colours = whole ?? lightOf(items[0]), worth = items.reduce((sum, product) => sum + product.price, 0);
    moments.current++;
    setMoment({
      bought: { id: moments.current, items, on: wears, paid, purse: before.coins, team: whole, look, mine: look ? piecesOf(look).filter((piece) => ownsProduct(piece, now)).map((piece) => piece.key) : [], quick: moment !== null || (moments.current > 1 && worth < 200), glow: colours.glow, stripes: colours.stripes },
      rest: look && price > 0 && price <= now.coins ? { products: left, price } : null, ready: moment?.ready ?? gold(), docked: moment?.docked ?? docked,
    });
  }
  function addCoins(bundle: CoinBundle) {
    const { coins } = readEconomy(), now = addCoinTopUp({ id: bundle.id, coins: bundle.coins, title: bundle.label });
    if (!reduced) {
      // The pack they chose is still there afterwards.
      pressed.current = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
      setPack({ bundle, purse: coins, ready: gold() });
    }
    return now.coins;
  }
  const showShop = useCallback(() => { if (moment?.docked) window.scrollTo({ top: 0, behavior: "instant" }); }, [moment]);
  const closeMoment = useCallback(() => { setMoment(null); setLanded((times) => times + 1); }, []);
  const closePack = useCallback(() => setPack(null), []);

  // The deal is on without a tap, and is no reason for a plate over the page.
  const docked = away && !covered && tries.length > 0 && (showing !== "today" || choice !== null);
  const title = note?.title ?? (team && (tries.length !== 1) ? `${team.name} set` : tries.length > 1 ? tries.map((product) => product.plate).join(" + ") : (tries[0] ?? face)?.name ?? "You");
  const line = note ? <>{note.done ? <Spark /> : <CheckIcon size={17} aria-hidden />}{note.line}</>
    : team ? <><Spark />{capital(team.colour)} glow bonus</>
      : tries.length === 1 ? (tries[0].tier ? <><i data-tier={tries[0].tier} />{capital(tries[0].tier)}</> : capital(nouns[tries[0].kind]) || "Player")
        : tries.length ? null : "Tap anything to try it on";

  // The plate is slim: a name as on the tile, and the rest of the look waits on the stage.
  const stand = (plate = false) => (
    <Stand plate={plate} title={!plate || team ? title : tries.length > 1 ? "Your look" : tries[0]?.plate ?? title} many={!note && !team && tries.length > 1} line={line} glow={note?.done ? note.glow : note ? undefined : team?.glow}
      onClear={tries.length && !chosen ? clear : undefined}
      rest={!plate && missing.length && !note?.done ? { products: missing, price: priceOf(missing, economy), onAdd: addRest } : null}
      buy={tries.length ? { price: total, was: offer?.saved ? total + offer.saved : undefined, onBuy: () => buy(tries, offer && chosen ? [chosen.frame, chosen.banner] : []) } : null}
      next={note?.done ? { href: "/profile", label: "See your profile" } : null}
      purse={guest ? Infinity : economy.coins} onCoins={() => open("coins")} />
  );

  return (
    <div className={styles.shop} data-shop-page data-finding={words ? true : undefined} data-docked={docked || undefined} data-moment={moment ? true : undefined} data-front={front === "leaving" ? "in" : front || shut ? "shut" : undefined}>
      <Hall className={styles.hall} />
      {showing === "coins" ? <Scene /> : <Scene look={{ avatarId: on.avatar, frameId: on.frame, banner: bannerById(on.banner) }} glow={team?.glow} tier={face?.tier} cheer={landed ? String(landed) : null} />}
      <h1 className="sr-only">Shop</h1>
      {deal && (shut || front) ? (
        <ShopFront key={day!.day} look={deal} offer={dealPrice(deal, economy)} has={{ frame: has(deal.frame), banner: has(deal.banner) }} falls={inside}
          onOpen={() => { openDay(); setChoice(null); setNote(null); setFront("opening"); }} onLeave={enter} onGone={settle} />
      ) : null}
      <div className={styles.inside} inert={shut || front === "opening"}>
        <ShopBar selected={words ? null : slot} onSelect={(next) => open(next)} query={query} onQuery={setQuery} searching={searching} />

        <div className={styles.width}>
          <section ref={side} className={styles.side} tabIndex={-1} aria-label={showing === "coins" ? "Coin pack preview" : "You"}>
            {showing === "coins" ? (
              <>
                <CoinSpotlight bundle={bundle} />
                <p className={styles.packName}>
                  <strong>{formatInt(bundle.coins)} Oz Coins</strong>
                  <span>{bundle.label} pack{bundle.bonus ? ` · +${bundle.bonus}% bonus` : ""}</span>
                </p>
              </>
            ) : stand()}
            <p className="sr-only" role="status">{note ? `${note.title}. ${note.line}` : tries.length ? `${tries.map(fullName).join(" and ")}, on the stage` : ""}</p>
          </section>

          <section ref={panel} id="shop-goods" className={styles.case} role="tabpanel" aria-label={words ? "Search results" : slotNames[slot]}>
            {showing === "today" ? <Today deal={day?.opened ? deal : null} looks={looks} ready={day !== null} economy={economy} chosen={chosen} onChoose={choose} />
              : showing === "coins" ? <CoinPiles onPreview={setBundle} onAdd={addCoins} />
                : showing === "found" ? (found.length ? (
                  <ul key={opening} ref={grid} className={styles.grid}>
                    {found.slice(0, count).map((product) => <ShopTile key={product.key} product={product} state={stateOf(product)} tried={tries.includes(product)} onTap={tap} />)}
                  </ul>
                ) : <p className={styles.none}>Nothing by that name.</p>) : (
                  <>
                    {slot === "avatar" ? (
                      <div className={styles.sports} role="group" aria-label="Sport">
                        {sportOrder.map((value) => (
                          <button key={value} type="button" aria-pressed={sport === value} aria-label={labelFor(value)} title={labelFor(value)} onClick={() => open("avatar", value)}>
                            <SportIcon sport={value} size={24} aria-hidden /><span aria-hidden>{labelFor(value)}</span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className={styles.head}>
                        <h2>{slotNames[slot]}</h2>
                        <p>Each <span><Coin size={18} />{formatInt(worthOf(shelves[0].products.slice(0, 1)))}<span className="sr-only"> coins</span></span></p>
                      </div>
                    )}
                    <div key={opening} className={styles.shelves}>
                      {shelves.map((shelf) => <Shelf key={shelf.id} shelf={shelf} priced={slot === "avatar"} whole={whole === shelf.id} onWhole={setWhole} stateOf={stateOf} isTried={(product) => tries.includes(product)} onTap={tap} />)}
                    </div>
                  </>
                )}
          </section>
        </div>
        {docked && showing !== "coins" ? (
          <section className={styles.dock} aria-label="Trying on">
            <button type="button" className={styles.seen} onClick={toStage} aria-label="See it on the stage"><Bust avatarId={on.avatar} frameId={on.frame} /></button>
            {stand(true)}
          </section>
        ) : null}
      </div>
      {moment ? <BuyMoment bought={moment.bought} ready={moment.ready} rest={moment.rest ? { price: moment.rest.price, onBuy: () => buy(moment.rest!.products) } : null} onLeave={showShop} onGone={closeMoment} /> : null}
      {pack ? <PackMoment bundle={pack.bundle} pack={coinBundles.indexOf(pack.bundle)} purse={pack.purse} ready={pack.ready} onGone={closePack} /> : null}
    </div>
  );
}
