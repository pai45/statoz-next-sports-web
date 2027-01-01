import type { CSSProperties } from "react";

import { publicAsset } from "@/shared/config";

import { bannerArt } from "../lib/shop-art";
import { Bust, type Look } from "./spotlight";
import styles from "./scene.module.css";

/**
 * The room the Shop is in. Nothing stands around the player: the banner they
 * have on is the back of the stage and runs out into the page, the floor shines
 * with it, and they are on the plinth in the light. `glow` is a team's colour,
 * for somebody who wears all of its look. Without a look the plinth is empty.
 *
 * The page places it with `--cx`, the middle of the player, `--hor`, how far
 * down the floor is, `--u`, one step of the drawings, and `--bust`, how wide
 * the player is.
 */
export function Scene({ look, glow, tier, cheer }: { look?: Look; glow?: string; tier?: string; cheer?: string | null }) {
  /* eslint-disable @next/next/no-img-element -- drawings, and banners already at the size they are shown */
  const cloth = look && publicAsset(bannerArt(look.banner, "stage"));
  return (
    <div className={styles.scene} data-lit={glow ? true : undefined} style={glow ? ({ "--glow": glow } as CSSProperties) : undefined} aria-hidden>
      {look ? (
        <>
          <img key={`wash-${look.banner.id}`} className={styles.wash} src={publicAsset(bannerArt(look.banner, "card"))} alt="" />
          <div key={`cloth-${look.banner.id}`} className={styles.cloth}><img src={cloth} alt="" fetchPriority="high" /></div>
          <img key={`shine-${look.banner.id}`} className={styles.shine} src={cloth} alt="" />
        </>
      ) : null}
      <div className={styles.ground} />
      <img className={styles.rig} src={publicAsset("/assets/shop/stage/rig-phone.svg")} alt="" />
      <img className={styles.beam} src={publicAsset("/assets/shop/stage/light-phone.svg")} alt="" />
      <img className={styles.plinth} src={publicAsset("/assets/shop/stage/floor-phone.svg")} alt="" />
      {glow ? <div key={glow} className={styles.rays} /> : null}
      {look ? <div className={styles.who} data-land="star" data-tier={look.frameId ? undefined : tier} data-bare={look.frameId ? undefined : true}><Bust avatarId={look.avatarId} frameId={look.frameId} /></div> : null}
      {cheer ? (
        <span key={cheer} className={styles.cheer}>
          <i />
          {[-90, -52, -18, 20, 56, 92].map((x, index) => <img key={x} src={publicAsset("/assets/icons/oz_coins.svg")} alt="" style={{ "--x": `${x}px`, "--wait": `${index * 60}ms` } as CSSProperties} />)}
        </span>
      ) : null}
    </div>
  );
  /* eslint-enable @next/next/no-img-element */
}
