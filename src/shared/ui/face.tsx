import type { CSSProperties, ReactNode } from "react";

import { publicAsset } from "@/shared/config";

import styles from "./face.module.css";

/** A player's face. Gold round it is you. Without a picture it holds what it is given, a question mark say. */
export function Face({ src, size, you, rim, level, children, className }: {
  src?: string;
  size: number;
  you?: boolean;
  /** The colour of a frame they wear. */
  rim?: string;
  level?: number;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <span className={`${styles.face} ${className ?? ""}`} data-you={you || undefined} style={{ "--s": `${size}px`, "--p": `${size > 80 ? 3 : 2}px`, "--h": `${size > 80 ? 26 : 18}px`, "--rim": rim } as CSSProperties} aria-hidden>
      <span className={styles.rim}>
        {/* eslint-disable-next-line @next/next/no-img-element -- already at the size it is shown */}
        {src ? <img src={publicAsset(src)} alt="" decoding="async" /> : <i>{children}</i>}
      </span>
      {level ? <span className={styles.level}><b>{level}</b></span> : null}
    </span>
  );
}
