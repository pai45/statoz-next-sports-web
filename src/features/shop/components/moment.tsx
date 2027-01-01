"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";

import { BrandIcon, CheckIcon } from "@statoz/design-system/web";
import { Cta } from "@/features/games/shared/stage/stage";
import type { CoinBundle } from "@/mocks/shop";
import type { ShopTeam } from "@/mocks/shop/teams";
import { publicAsset } from "@/shared/config";
import { useFullScreenMoment } from "@/shared/hooks";
import { formatInt, formatOzCompact } from "@/shared/utils";

import { bannerById } from "../lib/banners";
import { coinsFor, heapOf, packShow, packTimes, spendShow, spendTimes } from "../lib/buy-motion";
import { isMuted, keepMuted, type BuySound } from "../lib/buy-sound";
import { planBuy, type Cue, type GoldStage, type Programme } from "../lib/gold-stage";
import { piecesOf, type TeamLook } from "../lib/looks";
import { bannerArt } from "../lib/shop-art";
import { shopKinds, type ShopProduct, type Worn } from "../lib/shop-catalog";
import { Bust } from "./spotlight";
import styles from "./moment.module.css";

/** What the moments are played with. It is made while somebody is still trying things on, the sound last, see use-gold.ts. */
export type Gold = { stage: GoldStage | null; sound: BuySound | null };
type Phase = "play" | "open" | "leave";

/** The purse as the top bar writes it. */
const inPurse = (coins: number) => (coins < 100_000 ? formatInt(coins) : formatOzCompact(coins));
const shake = (ms: number | number[]) => navigator.vibrate?.(ms);

/* ---- What both moments stand in ---- */

type FrameProps = {
  label: string;
  phase: Phase;
  glow: string;
  stripes: string;
  /** What was in the purse when they pressed. */
  purse: number;
  count: RefObject<HTMLElement | null>;
  /** Where the gold is drawn. */
  host: RefObject<HTMLDivElement | null>;
  root: RefObject<HTMLDialogElement | null>;
  sound: BuySound | null;
  /** A press anywhere, and Escape. */
  onHurry: () => void;
  hurry: string;
  /** The browser closed it: a second Escape in a row cannot be refused. */
  onShut: () => void;
  style?: CSSProperties;
  children: ReactNode;
} & Record<`data-${string}`, string | number | true | undefined>;

/** All of the screen: the room, the plinth, the purse in the place it has in the top bar, and the way past it. */
function Frame({ label, phase, glow, stripes, purse, count, host, root, sound, onHurry, hurry, onShut, style, children, ...data }: FrameProps) {
  const [loud, setLoud] = useState(() => !isMuted());
  const [place, setPlace] = useState<CSSProperties>({ visibility: "hidden" });
  const act = useRef(onHurry);
  useEffect(() => { act.current = onHurry; });
  useFullScreenMoment();

  useLayoutEffect(() => {
    const dialog = root.current!, still = (event: Event) => event.preventDefault();
    if (!dialog.open) dialog.showModal();
    dialog.focus({ preventScroll: true });
    const lay = () => {
      const { low, star } = planBuy(dialog.clientWidth, dialog.clientHeight), box = document.querySelector("[data-purse]")?.getBoundingClientRect();
      for (const [name, value] of [["--x", star.x], ["--y", star.y], ["--star", star.w]] as const) dialog.style.setProperty(name, `${value}px`);
      dialog.toggleAttribute("data-low", low);
      setPlace(box ? { left: box.left + 6, top: box.top, height: box.height } : { left: 12, top: 8, height: 44 });
    };
    lay();
    const eye = new ResizeObserver(lay);
    eye.observe(dialog);
    // The page behind it stays where it is.
    dialog.addEventListener("wheel", still, { passive: false });
    return () => { eye.disconnect(); dialog.removeEventListener("wheel", still); };
  }, [root]);

  return (
    <dialog ref={root} className={styles.moment} aria-label={label} tabIndex={-1} data-phase={phase} style={{ ...style, "--glow": glow, "--stripes": stripes } as CSSProperties} {...data}
      onCancel={(event) => { event.preventDefault(); act.current(); }} onClose={onShut}>
      <div className={styles.dark} aria-hidden />
      {/* eslint-disable-next-line @next/next/no-img-element -- a small drawing */}
      <img className={styles.plinth} src={publicAsset("/assets/shop/stage/floor-phone.svg")} alt="" />
      {children}
      <div ref={host} className={styles.gold} aria-hidden />
      <p className={styles.purse} style={place} aria-hidden><BrandIcon name="ozCoins" size={24} alt="" /><b ref={count}>{inPurse(purse)}</b></p>
      <button type="button" className={styles.hurry} onClick={onHurry} aria-label={hurry} />
      {sound ? (
        <button type="button" className={styles.sound} aria-label="Sound" aria-pressed={loud} onClick={() => { sound.mute(loud); keepMuted(loud); setLoud(!loud); }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M4 9.5v5h3.500L12 18.500v-13L7.5 9.500z" fill="currentColor" />
            <path d={loud ? "M15.5 9a4.5 4.5 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" : "M16 9.500l5 5M21 9.500l-5 5"} />
          </svg>
        </button>
      ) : null}
    </dialog>
  );
}

/** Plays a programme as soon as the gold is ready, and puts it away again. `onPlain` where it cannot be drawn. */
function usePlay(ready: Promise<Gold>, host: RefObject<HTMLDivElement | null>, programme: (sound: BuySound | null) => Programme, onPlain: () => void) {
  const [sound, setSound] = useState<BuySound | null>(null);
  const stage = useRef<GoldStage | null>(null);
  const latest = useRef({ programme, onPlain });
  useLayoutEffect(() => { latest.current = { programme, onPlain }; });
  const play = useCallback(() => {
    let here = true;
    void ready.then((gold) => {
      if (!here || !host.current) return;
      setSound(gold.sound);
      gold.sound?.wake();
      stage.current = gold.stage;
      if (!gold.stage) return latest.current.onPlain();
      const purse = document.querySelector("[data-purse]")?.getBoundingClientRect();
      gold.stage.play(host.current, purse ? { x: purse.left + 18, y: purse.top + purse.height / 2 } : { x: 24, y: 28 }, latest.current.programme(gold.sound));
    });
    return () => { here = false; stage.current?.stop(); };
  }, [ready, host]);
  return { sound, stage, play };
}

/* ---- Something bought ---- */

export type Bought = {
  /** Another number for another purchase. */
  id: number;
  /** What is new, in the order it comes out: the player, the frame, the banner. */
  items: readonly ShopProduct[];
  on: Worn;
  paid: number;
  purse: number;
  /** The team they now wear from head to toe. */
  team: ShopTeam | null;
  /** The set this belongs to, and which of it is theirs. */
  look: TeamLook | null;
  mine: readonly string[];
  /** One in a row, or a small thing after the first of this visit: it is over sooner. */
  quick: boolean;
  /** Its own team's colours, for the light in the room. */
  glow: string;
  stripes: string;
};

/** 1 to 4: how hard the gold is to open, and how loud the stands are. */
export function grandeur(items: readonly ShopProduct[]): number {
  const worth = items.reduce((sum, item) => sum + item.price, 0);
  return worth >= 450 ? 4 : worth >= 200 ? 3 : worth >= 75 ? 2 : 1;
}

const capital = (word: string) => word[0].toUpperCase() + word.slice(1);
const nouns = { avatar: "Player", frame: "Frame", banner: "Banner" } as const;
/** In ms: when the button can be pressed, and when it goes by itself if there is none. Both from the last thing that comes out. */
const after = { armed: 950, leave: 2500, gone: 640 };

type BuyMomentProps = {
  bought: Bought;
  /** The rest of the set, when they have the coins for it. */
  rest: { price: number; onBuy: () => void } | null;
  ready: Promise<Gold>;
  /** The Shop can be seen again. It has to stand where it will stay, for the player flies to their place in it. */
  onLeave: () => void;
  onGone: () => void;
};

/**
 * What is bought is made of the coins that paid for it: they leave the purse,
 * melt into one piece of gold, and it breaks open on the plinth. With a team's
 * set under way it then shows what is still missing, with one button for it; if
 * not, it goes to the Shop's stage by itself. A press skips to the opening, and
 * the next one leaves.
 */
export function BuyMoment({ bought, rest, ready, onLeave, onGone }: BuyMomentProps) {
  const { items, on, paid, purse, team, look, quick } = bought;
  const root = useRef<HTMLDialogElement>(null), host = useRef<HTMLDivElement>(null), star = useRef<HTMLDivElement>(null), count = useRef<HTMLElement>(null);
  const [state, setState] = useState<{ id: number; phase: Phase; armed: boolean }>({ id: bought.id, phase: "play", armed: false });
  // Another purchase in the same place starts again from the dark.
  const { phase, armed } = state.id === bought.id ? state : { phase: "play" as Phase, armed: false };
  const turn = useCallback((next: { phase: Phase; armed: boolean }) => setState({ id: bought.id, ...next }), [bought.id]);
  const grand = Math.min(4, grandeur(items) + (team ? 1 : 0));
  const spend = { price: paid, knocks: grand, things: items.length, quick, tone: bought.glow };
  const times = spendTimes(spend), late = Math.round((times.things.at(-1)! - times.open) * 1000);

  const { sound, stage, play } = usePlay(ready, host, (voice) => {
    const coins = coinsFor(paid), every = Math.ceil(coins / 14);
    const cues: Cue[] = [
      ...Array.from({ length: coins }, (_, i): Cue => ({ at: (times.leave * i) / coins, counts: true, run: () => { if (count.current) count.current.textContent = inPurse(purse - Math.round((paid * (i + 1)) / coins)); } })),
      ...Array.from({ length: Math.ceil(coins / every) }, (_, i): Cue => ({ at: 0.02 + (times.leave * i * every) / coins, run: () => voice?.coin((i * every) / coins) })),
      // The pictures of the opening are drawn in the dark, one after the other: all at once they would hold up the coins.
      ...[0.1, 0.24, 0.38, 0.52].map((at, i): Cue => ({ at: quick ? at * 0.6 : at, counts: true, run: () => root.current?.setAttribute("data-drawn", String(i + 1)) })),
      { at: times.melt - 0.42, run: () => voice?.rush(0.42) },
      { at: times.melt, run: () => { voice?.melt(); shake(14); } },
      { at: times.land, run: () => { voice?.land(); shake(34); } },
      ...times.knocks.map((at, i): Cue => ({ at, run: () => { voice?.crack(i); shake(12); } })),
      { at: times.open, counts: true, run: () => { turn({ phase: "open", armed: false }); voice?.open(grand); shake([60, 40, 24]); } },
      ...times.things.slice(1).map((at, i): Cue => ({ at, run: () => { voice?.lock(i); shake(26); } })),
      ...(team ? [{ at: times.things.at(-1)! + 0.34, run: () => { voice?.fanfare(); shake([20, 50, 20, 50, 50]); } }] : []),
    ];
    return { show: (ground) => spendShow(spend, ground), cues, stops: [times.open], rested: times.rested };
  }, () => { root.current?.setAttribute("data-drawn", "4"); if (count.current) count.current.textContent = inPurse(purse - paid); turn({ phase: "open", armed: false }); });
  useLayoutEffect(() => root.current?.removeAttribute("data-drawn"), [bought.id]);
  useEffect(() => play(), [play, bought.id]);

  const leave = useCallback(() => { sound?.away(); stage.current?.stop(); onLeave(); turn({ phase: "leave", armed: false }); }, [sound, stage, onLeave, turn]);
  const waits = rest !== null;
  useEffect(() => {
    if (phase !== "open") return;
    const arm = window.setTimeout(() => turn({ phase: "open", armed: true }), late + after.armed);
    return () => window.clearTimeout(arm);
  }, [phase, late, turn]);
  useEffect(() => {
    if (!armed || waits) return;
    const go = window.setTimeout(leave, after.leave - after.armed);
    return () => window.clearTimeout(go);
  }, [armed, waits, leave]);

  // The player goes to their place in the Shop, which has just been laid out under this.
  useLayoutEffect(() => {
    if (phase !== "leave") return;
    const node = star.current!, place = document.querySelector("[data-shop-page] [data-land='star']")?.getBoundingClientRect(), from = node.getBoundingClientRect();
    if (place?.width) node.animate([{ transform: "none" }, { transform: `translate(${place.left + place.width / 2 - from.left - from.width / 2}px, ${place.top + place.height / 2 - from.top - from.height / 2}px) scale(${place.width / from.width})` }], { duration: 560, easing: "cubic-bezier(.6, 0, .2, 1)", fill: "forwards" });
    const timer = window.setTimeout(onGone, after.gone);
    return () => window.clearTimeout(timer);
  }, [phase, onGone]);

  function hurry() {
    if (phase === "play") stage.current?.hurry();
    else if (phase === "open" && armed) leave();
  }

  const beat = (kind: ShopProduct["kind"]) => Math.max(0, items.findIndex((item) => item.kind === kind)) * 360;
  const banner = bannerById(on.banner), best = items[0], fresh = (kind: ShopProduct["kind"]) => items.some((item) => item.kind === kind) || undefined;
  const title = team ? `${team.name} set` : items.map((item) => item.plate).join(" + ");
  const kind = capital(team ? `${team.colour} glow` : items.length > 1 ? `${items.length} pieces` : best.tier ?? nouns[best.kind]);
  /* eslint-disable @next/next/no-img-element -- pictures already at the size they are shown */
  return (
    <Frame label={`${title}: yours`} phase={phase} glow={bought.glow} stripes={bought.stripes} purse={purse} count={count} host={host} root={root} sound={sound} onHurry={hurry} hurry={phase === "play" ? "Skip" : "Back to the Shop"} onShut={() => { onLeave(); onGone(); }}
      data-set={team ? true : undefined} data-shows={items.length === 1 ? best.kind : undefined} data-armed={armed || undefined} data-grand={grand}
      style={{ "--frame-at": `${beat("frame")}ms`, "--cloth-at": `${beat("banner")}ms`, "--then": `${late + 200}ms` } as CSSProperties}>
      <div key={`room-${bought.id}`} className={styles.room} aria-hidden>
        <div className={styles.cloth} data-new={fresh("banner")}><img src={publicAsset(bannerArt(banner, "stage"))} alt="" /></div>
        <span className={styles.bands}><i /><i /><i /></span>
        <span className={styles.rays} />
      </div>
      <div key={`star-${bought.id}`} ref={star} className={styles.star} data-tier={on.frame ? undefined : best.tier ?? "steel"} data-frame={fresh("frame")} aria-hidden>
        <Bust className={styles.bust} avatarId={on.avatar} frameId={on.frame} />
        <span className={styles.sheen} />
      </div>
      <div key={`words-${bought.id}`} className={styles.words}>
        <p className={styles.name} style={{ "--long": Math.max(7, title.length) } as CSSProperties}>{title}</p>
        <p className={styles.chips}><span data-tier={team || items.length > 1 ? undefined : best.tier}>{best.tier && !team && items.length === 1 ? <i /> : null}{kind}</span><em>{team ? "Set complete" : "Yours"}</em></p>
      </div>
      {look ? (
        <ul key={`slots-${bought.id}`} className={styles.slots} aria-label={`${look.team.name} set`}>
          {piecesOf(look).map((piece) => {
            const has = bought.mine.includes(piece.key);
            return (
              <li key={piece.key} data-kind={piece.kind} data-has={has || undefined} data-new={items.includes(piece) || undefined} style={{ "--nth": shopKinds.indexOf(piece.kind) } as CSSProperties}>
                <span><img src={publicAsset(piece.art)} alt={`${piece.name}${piece.kind === "avatar" ? "" : ` ${nouns[piece.kind].toLowerCase()}`}`} /></span>
                {has ? <b><CheckIcon size={13} aria-label="yours" /></b> : null}
              </li>
            );
          })}
        </ul>
      ) : null}
      {rest ? (
        <div key={`foot-${bought.id}`} className={styles.foot} inert={!armed}>
          <Cta title="Complete the set" price={rest.price} onPress={() => { if (armed) rest.onBuy(); }} />
          <button type="button" className={styles.done} onClick={leave}>Not now</button>
        </div>
      ) : null}
      <p className="sr-only" role="status">{phase === "open" ? `${title}. ${team ? `Set complete, ${team.colour} glow unlocked` : "Yours"}.` : ""}</p>
    </Frame>
  );
  /* eslint-enable @next/next/no-img-element */
}

/* ---- Coins bought ---- */

/** The pack rains down in a heap, the amount counts up with it, and then all of it goes to the purse. */
export function PackMoment({ bundle, pack, purse, ready, onGone }: { bundle: CoinBundle; /** Its place from the smallest up. */ pack: number; purse: number; ready: Promise<Gold>; onGone: () => void }) {
  const root = useRef<HTMLDialogElement>(null), host = useRef<HTMLDivElement>(null), count = useRef<HTMLElement>(null), amount = useRef<HTMLElement>(null);
  const [phase, setPhase] = useState<Phase>("play");
  const { pour, full, boom, go, gone } = packTimes;

  const { sound, stage, play } = usePlay(ready, host, (voice) => {
    const coins = heapOf(pack), every = Math.ceil(coins / 16), steps = 24;
    const say = (node: HTMLElement | null, text: string) => { if (node) node.textContent = text; };
    const cues: Cue[] = [
      { at: 0.1, counts: true, run: () => root.current?.setAttribute("data-drawn", "4") },
      ...Array.from({ length: coins }, (_, i): Cue => ({ at: pour + (full - pour) * (i / coins) ** 0.8, counts: true, run: () => { say(amount.current, formatInt(Math.round((bundle.coins * 0.9 * (i + 1)) / coins))); if (i % every === 0) voice?.coin(i / coins); } })),
      { at: boom, counts: true, run: () => { say(amount.current, formatInt(bundle.coins)); setPhase("open"); voice?.land(); voice?.open(Math.min(4, 1 + Math.ceil(pack / 2))); shake([60, 40, 24]); } },
      { at: go, run: () => voice?.away() },
      ...Array.from({ length: steps }, (_, i): Cue => ({ at: go + 0.48 + ((gone - go - 0.48) * i) / steps, counts: true, run: () => { say(count.current, inPurse(purse + Math.round((bundle.coins * (i + 1)) / steps))); if (i % 3 === 0) voice?.coin(i / steps); } })),
      { at: gone, counts: true, run: () => setPhase("leave") },
    ];
    return { show: (ground) => packShow(pack, bundle.accent, ground), cues, stops: [boom, go], rested: gone + 0.2 };
  }, () => { root.current?.setAttribute("data-drawn", "4"); if (amount.current) amount.current.textContent = formatInt(bundle.coins); if (count.current) count.current.textContent = inPurse(purse + bundle.coins); setPhase("open"); window.setTimeout(() => setPhase("leave"), 1600); });
  useEffect(() => play(), [play]);
  useEffect(() => {
    if (phase !== "leave") return;
    const timer = window.setTimeout(onGone, 260);
    return () => window.clearTimeout(timer);
  }, [phase, onGone]);

  return (
    <Frame label={`${formatInt(bundle.coins)} coins`} phase={phase} glow={bundle.accent} stripes={`${bundle.accent},color-mix(in srgb, ${bundle.accent} 50%, #fff) 50%,${bundle.accent}`} purse={purse} count={count} host={host} root={root} sound={sound} onHurry={() => { stage.current?.hurry(); }} hurry="Skip" onShut={onGone} data-pack>
      <div className={styles.room} aria-hidden><span className={styles.bands}><i /><i /><i /></span><span className={styles.rays} /></div>
      <div className={styles.words}>
        <p className={styles.amount} style={{ "--long": formatInt(bundle.coins).length } as CSSProperties}><span ref={amount}>0</span></p>
        <p className={styles.chips}><span>{bundle.label} pack</span>{bundle.bonus ? <em>+{bundle.bonus}% bonus</em> : null}</p>
      </div>
    </Frame>
  );
}
