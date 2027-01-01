import Link from "next/link";
import type { ReactNode } from "react";

import { publicAsset } from "@/shared/config";

import styles from "./podium.module.css";

const places = [1, 2, 3] as const;

/** Drawn twice by scripts/illustrations/podium.mjs: for a desktop, and for the width of a phone. */
function Drawing({ part, className }: { part: string; className: string }) {
  return (
    <picture className={className}>
      <source media="(min-width: 768px)" srcSet={publicAsset(`/assets/leaderboard/${part}-wide.svg`)} />
      <img src={publicAsset(`/assets/leaderboard/${part}-phone.svg`)} alt="" />
    </picture>
  );
}

export type OnPodium = {
  key: string;
  name: string;
  value: string;
  unit?: string;
  /** A picture fills its place; a crest is drawn at the size given. */
  face: (size: number) => ReactNode;
  self?: boolean;
  /** What a press does, said after the name and the figure. */
  action?: string;
} & ({ href?: string; onOpen?: undefined } | { href?: undefined; onOpen?: () => void });

/** The first three, the leader in the light. A step nobody has earned stands empty. */
export function Podium({ label = "Top three", people }: { label?: string; people: readonly (OnPodium | undefined)[] }) {
  return (
    <div className={styles.stage}>
      <span className={styles.light} aria-hidden />
      <ol className={styles.steps} aria-label={label}>
        {places.map((place) => {
          const one = people[place - 1];
          const body = (
            <>
              <Drawing part={`step-${place}`} className={styles.step} />
              {one ? <span className={styles.who}>{one.face(place === 1 ? 136 : 108)}</span> : null}
              <span className={styles.plate}>
                <b aria-hidden>{place}</b>
                {one ? <><strong>{one.name}</strong><em>{one.value}{one.unit ? <> <small>{one.unit}</small></> : null}</em></> : null}
              </span>
            </>
          );
          const said = one && `${place}. ${one.name}, ${one.value}${one.unit ? ` ${one.unit}` : ""}${one.action ? `. ${one.action}` : ""}`;
          return (
            <li key={place} value={place} data-place={place} data-self={one?.self || undefined} data-entry={one?.key}>
              {one?.href ? <Link href={one.href} prefetch={false} aria-label={said}>{body}</Link> : one?.onOpen ? <button type="button" aria-label={said} onClick={one.onOpen}>{body}</button> : <div>{body}</div>}
            </li>
          );
        })}
      </ol>
      <Drawing part="base" className={styles.base} />
    </div>
  );
}
