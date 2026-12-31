"use client";

import type { CSSProperties } from "react";

import { FlameIcon, Monogram } from "@statoz/design-system/web";
import type { PlayerCard } from "@/domain/cards";
import { portraitForCard } from "@/features/packs/data/portraits";
import { publicAsset } from "@/shared/config";

import { useSwing } from "../../shared/stage/effects";
import { Burst, Climb } from "../../shared/stage/stage";
import type { Call } from "../engine/chain";
import styles from "./higher-lower.module.css";

/** How long the hidden rating swings before it lands. */
export const swingMs = 1100;

/**
 * Two cards on two lifts. The left one is level; when a call is made the right
 * one rides up and down with its rating until it stops, higher or lower. Then
 * it slides across to become the one to beat, so the chain is one long line of
 * the same cards rather than ten separate questions.
 */
export function Duel({ chain, index, call = null, settled = false, run = 0, still = false }: {
  chain: readonly PlayerCard[];
  /** The card on the left; the one after it is the question. */
  index: number;
  /** Set once the player has called it, which starts the lift. */
  call?: Call | null;
  /** True once the lift has stopped. */
  settled?: boolean;
  /** Right calls in a row. */
  run?: number;
  /** Being looked back at: everything in its place, nothing moving. */
  still?: boolean;
}) {
  const from = chain[index];
  const to = chain[index + 1];
  const swinging = useSwing(from.rating, to.rating, call !== null && !settled, swingMs);
  const rating = settled ? to.rating : swinging;
  const right = call !== null && (call === "higher") === to.rating > from.rating;
  const verdict = settled ? (right ? "hit" : "miss") : undefined;
  // The card that just left stays a moment, to slide out of sight.
  const shown = still ? [index, index + 1] : [index - 1, index, index + 1].filter((at) => at >= 0);

  return (
    <div className={styles.duel} data-left data-still={still || undefined}>
      {shown.map((at) => {
        const card = chain[at];
        const hidden = at === index + 1;
        const away = hidden && call !== null ? levelOf(rating - from.rating) : 0;
        return (
          <figure
            key={card.id}
            className={styles.lift}
            data-side={at < index ? "gone" : hidden ? "right" : "left"}
            data-first={at === 0 || undefined}
            data-swinging={(hidden && call !== null && !settled) || undefined}
            data-verdict={hidden ? verdict : undefined}
            data-way={away < 0 ? "lower" : undefined}
            style={{ "--level": away } as CSSProperties}
          >
            <Face card={card} rating={hidden && call === null ? null : hidden ? Math.round(rating) : card.rating} />
            <i className={styles.post} aria-hidden>
              <Climb size={20} />
            </i>
            {hidden && verdict === "hit" && !still ? <Burst /> : null}
          </figure>
        );
      })}
      {run > 1 && !still ? (
        <p key={run} className={styles.run}>
          <FlameIcon size={17} aria-hidden />
          {run}
          <span className="sr-only"> in a row</span>
        </p>
      ) : null}
    </div>
  );
}

/** Where the lift stands for a gap in rating: even a gap of one is easy to see, and a big one stays on the screen. */
const levelOf = (gap: number) => Math.sign(gap) * Math.min(1, Math.abs(gap) / 14 + Math.min(0.35, Math.abs(gap)));

function Face({ card, rating }: { card: PlayerCard; rating: number | null }) {
  const portrait = portraitForCard(card);
  return (
    <div className={styles.card}>
      <span className={styles.photo}>
        {portrait ? (
          // eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized webp portraits
          <img src={publicAsset(portrait)} alt="" loading="eager" decoding="async" draggable={false} />
        ) : (
          <Monogram name={card.name} accent="var(--tone)" size={72} />
        )}
      </span>
      <span className={styles.rating} data-hidden={rating === null || undefined} aria-label={rating === null ? "Rating hidden" : `Rated ${rating}`}>
        {rating ?? "?"}
      </span>
      <figcaption>
        <strong>{card.name}</strong>
        <small>{card.country}</small>
      </figcaption>
    </div>
  );
}

