"use client";

import { useState, type ReactNode } from "react";

import { PackRevealSequence } from "@/features/packs/components/pack-reveal-sequence";
import type { PackRevealItem } from "@/features/packs/types";
import { useProfileIdentity } from "@/features/profile/state/profile-identity";

import { claimStreakMilestone } from "../rewards";

/**
 * Taking a streak reward. Coins land at once; cards play their reveal first, so
 * `reveal` has to be rendered over whatever asked, outside anything transformed.
 */
export function useClaim({ actionLabel, onRevealed }: { /** On the button that ends a card reveal. */ actionLabel: string; onRevealed?: () => void }): { claimed: number | null; claim: (days: number) => void; reveal: ReactNode } {
  const { primarySport } = useProfileIdentity();
  const [claimed, setClaimed] = useState<number | null>(null);
  const [cards, setCards] = useState<{ days: number; items: PackRevealItem[]; label: string } | null>(null);

  function claim(days: number) {
    const result = claimStreakMilestone(days, primarySport);
    if (!result.ok) return;
    if (result.kind === "cards") setCards({ days, items: result.items, label: result.label });
    else setClaimed(days);
  }

  return {
    claimed,
    claim,
    reveal: cards ? (
      <PackRevealSequence
        items={cards.items}
        completeLabel={cards.label}
        actionLabel={actionLabel}
        onComplete={() => {
          setClaimed(cards.days);
          setCards(null);
          onRevealed?.();
        }}
      />
    ) : null,
  };
}
