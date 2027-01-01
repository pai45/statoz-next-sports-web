"use client";

import type { CSSProperties, ReactNode } from "react";

import { CheckIcon } from "@statoz/design-system/web";
import type { EconomySnapshot } from "@/features/economy";
import { publicAsset } from "@/shared/config";
import { useClock } from "@/shared/hooks";
import { formatInt } from "@/shared/utils";

import { piecesOf, priceOf, type TeamLook } from "../lib/looks";
import { bannerArt } from "../lib/shop-art";
import { ownsProduct, type ShopProduct } from "../lib/shop-catalog";
import { bannerById } from "../lib/banners";
import { secondsLeft } from "../state/day-store";
import { Coin } from "./shop-tile";
import { Bust } from "./spotlight";
import styles from "./today.module.css";

/* eslint-disable @next/next/no-img-element -- every picture here is already at the size it is shown */

export function Spark({ size = 17 }: { size?: number }) {
  return <svg className={styles.spark} width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 1l2.600 8.400L23 12l-8.400 2.600L12 23l-2.600-8.400L1 12l8.400-2.600z" /></svg>;
}

/** What is left of the day, on a flip clock. */
function Countdown() {
  const now = useClock();
  const left = now === null ? 0 : secondsLeft(now);
  const parts = [Math.floor(left / 3600), Math.floor(left / 60) % 60, left % 60];
  return (
    <span className={styles.clock} role="timer" aria-label={`${parts[0]} hours ${parts[1]} minutes left`} data-blank={now === null || undefined}>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M9 2h6M12 14V9.500" /><circle cx="12" cy="14" r="8" /></svg>
      {parts.map((part, index) => <span key={index} aria-hidden>{index ? ":" : ""}<b>{String(part).padStart(2, "0")}</b></span>)}
    </span>
  );
}

const Yours = ({ children = "Yours" }: { children?: ReactNode }) => <span className={styles.yours}><CheckIcon size={16} aria-hidden />{children}</span>;

function Step({ product, art, children, free = false, owned }: { product: ShopProduct; art: ReactNode; children: string; free?: boolean; owned: boolean }) {
  return (
    <li data-free={free || undefined}>
      <span className={styles.beam} />
      {art}
      <span className={styles.block}>
        <b>{children}</b>
        {owned ? <Yours /> : free ? <span className={styles.gift}><s>{formatInt(product.price)}</s><em>Free</em></span> : <span className={styles.price}><Coin size={22} />{formatInt(product.price)}</span>}
      </span>
    </li>
  );
}

type TodayProps = {
  deal: TeamLook | null;
  looks: readonly TeamLook[];
  /** The day is known. */
  ready: boolean;
  economy: EconomySnapshot;
  chosen: TeamLook | null;
  onChoose: (look: TeamLook) => void;
};

/** What is on offer today, once the front of the day is open (front.tsx): a star whose frame and banner come free, and four whole team looks. */
export function Today({ deal, looks, ready, economy, chosen, onChoose }: TodayProps) {
  return (
    <div className={styles.today}>
      {!ready ? <div className={styles.podium} data-blank /> : !deal ? null : (
        <section className={styles.podium} style={{ "--glow": deal.team.glow, "--stripes": deal.team.stripes } as CSSProperties} aria-label="Today's deal">
          <Deal look={deal} economy={economy} chosen={chosen === deal} onChoose={onChoose} />
        </section>
      )}
      {looks.length ? (
        <>
          <div className={styles.head}>
            <h2>Full looks</h2>
            <p><Spark /><span>Wear all 3 to glow<span> in team colours</span></span></p>
          </div>
          <ul className={styles.rooms}>
            {looks.map((look) => <li key={look.team.frameId}><Room look={look} economy={economy} chosen={chosen === look} onChoose={onChoose} /></li>)}
          </ul>
        </>
      ) : null}
    </div>
  );
}

/** A winners' podium: the one you pay for is on top, the two that come free beside it. */
function Deal({ look, economy, chosen, onChoose }: { look: TeamLook; economy: EconomySnapshot; chosen: boolean; onChoose: (look: TeamLook) => void }) {
  const { team, player, frame, banner } = look;
  const art = publicAsset(bannerArt(bannerById(banner.id), "stage"));
  const has = (product: ShopProduct) => ownsProduct(product, economy);
  const done = piecesOf(look).every(has);
  return (
    <>
      <img className={styles.back} src={art} alt="" />
      <span className={styles.rays} />
      <div className={styles.title}>
        <h2>{done ? "Next deal in" : "Today's deal"}</h2>
        <Countdown />
      </div>
      <ul className={styles.steps}>
        <Step product={frame} free owned={has(frame)} art={<span className={styles.frame} data-land="frame"><img src={publicAsset(frame.art)} alt="" /></span>}>Frame</Step>
        <Step product={player} owned={has(player)} art={<span className={styles.face} data-tier={player.tier}><img src={publicAsset(player.art)} alt="" /></span>}>{player.plate}</Step>
        <Step product={banner} free owned={has(banner)} art={<span className={styles.banner} data-land="banner"><img src={art} alt="" /></span>}>Banner</Step>
      </ul>
      {done ? null : <button type="button" className={styles.tap} aria-pressed={chosen} aria-label={`Try on the ${team.name} set: ${player.name}, with the frame and the banner`} onClick={() => onChoose(look)} />}
    </>
  );
}

/** A full look is a room in its team's colours, and the player comes out of it. */
function Room({ look, economy, chosen, onChoose }: { look: TeamLook; economy: EconomySnapshot; chosen: boolean; onChoose: (look: TeamLook) => void }) {
  const { team, player, frame, banner } = look;
  const pieces = piecesOf(look), price = priceOf(pieces, economy), full = pieces.reduce((sum, product) => sum + product.price, 0);
  const mine = pieces.filter((product) => ownsProduct(product, economy));
  const done = mine.length === pieces.length;
  const has = mine.includes(player) ? player.plate : mine.includes(frame) ? "Frame" : null;
  return (
    <button type="button" className={styles.room} style={{ "--glow": team.glow, "--stripes": team.stripes } as CSSProperties} aria-pressed={chosen} onClick={() => onChoose(look)}>
      <span className={styles.wall}><img src={publicAsset(bannerArt(bannerById(banner.id), "card"))} alt="" loading="lazy" /><i /></span>
      <span className={styles.ring} />
      <span className={styles.bust}><Bust avatarId={player.id} frameId={frame.id} /></span>
      {has && !done ? <span className={styles.has}><CheckIcon size={13} aria-hidden />{has} is yours</span> : null}
      <span className={styles.block}>
        <b data-long={team.name.length > 10 || undefined}>{team.name}<span className="sr-only">: {player.name}, frame and banner</span></b>
        {done ? <Yours /> : <span className={styles.price}>{price < full ? <s aria-label={`${formatInt(full)} before`}>{formatInt(full)}</s> : null}<Coin size={18} />{formatInt(price)}<span className="sr-only"> coins</span></span>}
      </span>
    </button>
  );
}
