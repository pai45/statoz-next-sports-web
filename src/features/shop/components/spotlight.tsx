import type { CSSProperties, ReactNode } from "react";

import type { ShopBanner } from "@/mocks/shop";
import { publicAsset } from "@/shared/config";

import { avatarFace, bannerArt, frameArt } from "../lib/shop-art";
import styles from "./spotlight.module.css";

/** How a player looks: a face, a frame if they have one on, and a banner. */
export type Look = { avatarId: string | null; frameId: string | null; banner: ShopBanner };

/** The ground behind the top of the page: the stands, lit blue from one side and violet from the other. */
export function Hall({ className }: { className?: string }) {
  return <div className={`${styles.hall} ${className ?? ""}`} style={{ "--stands": `url("${publicAsset("/assets/backgrounds/hub/trending-wide.svg")}")` } as CSSProperties} aria-hidden />;
}

/** The player's face in their frame. `src` is the picture itself, for somebody whose face is known by their name. */
export function Bust({ avatarId = null, src, frameId, alt = "", className }: { avatarId?: string | null; src?: string; frameId: string | null; alt?: string; className?: string }) {
  return (
    <span className={`${styles.bust} ${className ?? ""}`}>
      <span className={styles.mug} data-bare={frameId ? undefined : true}>
        {/* eslint-disable-next-line @next/next/no-img-element -- already at the size it is shown */}
        <img key={src ?? avatarId} src={publicAsset(src ?? avatarFace(avatarId ?? undefined))} alt={alt} />
      </span>
      {/* eslint-disable-next-line @next/next/no-img-element -- a small drawing */}
      {frameId ? <img key={frameId} className={styles.frame} src={publicAsset(frameArt(frameId))} alt="" /> : null}
    </span>
  );
}

/** Two drawings of the same thing: a close one, and a wide one for where the stage has a whole desktop to itself. */
function Set({ part }: { part: "rig" | "floor" }) {
  return (
    <picture className={styles[part]}>
      <source media="(min-width: 768px)" srcSet={publicAsset(`/assets/shop/stage/${part}-wide.svg`)} />
      <img src={publicAsset(`/assets/shop/stage/${part}-phone.svg`)} alt="" />
    </picture>
  );
}

/**
 * The player in the light, at the top of the profile: their banner hangs from
 * the truss, they stand on the plinth. `glow` is a team's colour, for somebody
 * who wears all of its look. `children` takes the player's place, to make them
 * pressable. The Shop has a stage of its own, see scene.tsx.
 */
export function Spotlight({ look, glow, children }: { look: Look; glow?: string; children?: ReactNode }) {
  return (
    <div className={styles.show} data-lit={glow ? true : undefined} style={glow ? ({ "--glow": glow } as CSSProperties) : undefined}>
      <div className={styles.flag}>
        <span>
          {/* eslint-disable-next-line @next/next/no-img-element -- already at the size it is shown */}
          <img key={look.banner.id} src={publicAsset(bannerArt(look.banner, "stage"))} alt="" fetchPriority="high" />
        </span>
      </div>
      <Set part="rig" />
      <span className={styles.light}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a small drawing */}
        <img src={publicAsset("/assets/shop/stage/light-phone.svg")} alt="" />
      </span>
      <Set part="floor" />
      {glow ? <span className={styles.rays} /> : null}
      <div className={styles.player}>{children ?? <Bust avatarId={look.avatarId} frameId={look.frameId} />}</div>
    </div>
  );
}
