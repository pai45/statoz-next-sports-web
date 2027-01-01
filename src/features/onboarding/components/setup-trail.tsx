import { CheckIcon } from "@statoz/design-system/web";
import { publicAsset } from "@/shared/config";

import styles from "./onboarding.module.css";

/** The quiz's own trail: two stops, then the coins. */
export function SetupTrail({ now }: { now: 1 | 2 }) {
  return (
    <div className={styles.trail} role="img" aria-label={`Step ${now} of 2, then 1,000 coins`}>
      <svg width="270" height="48" viewBox="0 0 270 48" fill="none" strokeWidth="5" aria-hidden>
        <path d="M24 17C60 17 72 31 108 31" stroke={now > 1 ? "var(--cyan)" : "#2b3c5e"} />
        <path d="M108 31C146 31 158 17 190 17" stroke="#2b3c5e" />
      </svg>
      <i data-state={now > 1 ? "done" : "now"}>{now > 1 ? <CheckIcon size={16} /> : 1}</i>
      <i data-state={now > 1 ? "now" : undefined}>2</i>
      {/* eslint-disable-next-line @next/next/no-img-element -- already at the size it is shown */}
      <img src={publicAsset("/assets/onboarding/coin.webp")} alt="" />
      <b>1,000</b>
    </div>
  );
}
