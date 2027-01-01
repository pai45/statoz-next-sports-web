import type { CSSProperties } from "react";

import type { PlayerSummary } from "@/domain/players";
import { publicAsset } from "@/shared/config/base-path";

import styles from "./face.module.css";
import { Shirt } from "./identity";

export type Face = Pick<PlayerSummary, "sport" | "name" | "number" | "image" | "thumb" | "kit">;

/** A player in the octagon everybody stands in: the picture, the shirt of somebody without one, or the initials. */
export function PlayerFace({ face, size, color }: { face: Face; /** Left out it fills its place. */ size?: number; /** The colour behind the picture: the side's. */ color?: string }) {
  const src = (size ?? 99) > 64 ? face.image ?? face.thumb : face.thumb ?? face.image;
  return (
    <span className={styles.face} style={{ width: size, "--club": color, "--size": `${size ?? 64}px` } as CSSProperties} aria-hidden>
      {src
        // eslint-disable-next-line @next/next/no-img-element -- already at the size it is shown
        ? <img src={publicAsset(src)} alt="" loading="lazy" decoding="async" />
        : <i>{face.kit?.[0] ? <Shirt kit={face.kit} number={face.number} sleeves={face.sport !== "basketball"} /> : face.name.split(" ").filter((_, index, all) => !index || index === all.length - 1).map((word) => word[0]).join("")}</i>}
    </span>
  );
}
