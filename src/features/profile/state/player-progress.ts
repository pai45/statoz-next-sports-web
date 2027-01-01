"use client";

import { useMemo } from "react";

import {
  earnedTracks,
  levelFromXp,
  levelProgress,
  totalTrackXp,
  type LevelProgress,
  type ProgressTrack,
  type TrackXp,
} from "@/domain/progression";
// Direct path, not the games barrel: the barrel loads every game screen, and
// some of those import the profile barrel back, which leaves a module undefined
// mid-evaluation under webpack.
import { useGameCareer } from "@/features/games/state/game-career";
import { duelGains, useDuelRecord } from "@/features/duels/store";
import { useEconomy } from "@/features/economy";
import { fantasyXp, useFantasy } from "@/features/fantasy/state/fantasy-store";
import { collectionFromIds } from "@/features/packs";
import { predictionCareer, usePredictions } from "@/features/predictions";


/**
 * Everything the dossier reports about the player, assembled from the stores
 * that already own each number.
 *
 * Flutter reads one global bloc holding XP, coins, match history and streaks
 * together. The web keeps them where they are earned — a store per mode, a
 * store for the packs — and this is where they are added up. Nothing is stored
 * here; it is a projection, so a mode that records a win is reflected on the
 * profile without anything having to be kept in step.
 */
export type PlayerProgress = {
  /** XP per mode, plus the meta track the collection earns. */
  xpByTrack: TrackXp;
  totalXp: number;
  level: number;
  /** Where the player sits inside their current level. */
  band: LevelProgress;
  /** Tracks carrying any XP, in display order. */
  tracks: ProgressTrack[];
};

/** A track's own level, on the same curve as the profile total. */
export function trackLevel(xpByTrack: TrackXp, track: ProgressTrack): number {
  return levelFromXp(xpByTrack[track] ?? 0);
}

export function usePlayerProgress(): PlayerProgress {
  const games = useGameCareer();
  const economy = useEconomy();
  const predictions = usePredictions();
  const fantasy = useFantasy();
  const duels = useDuelRecord();

  return useMemo(() => {
    const predicting = predictionCareer(predictions);
    const collection = collectionFromIds(
      economy.owned.playerCardIds,
      economy.owned.actionCardIds,
    );

    // Opening packs is the one thing that earns XP off the pitch, which is
    // exactly what the app's Cards / Meta track is for.
    const xpByTrack: TrackXp = { ...games.xpByTrack };
    if (collection.xp > 0) xpByTrack.cardsMeta = collection.xp;
    // Settled prediction cards are the PREDICT track; nothing else writes it.
    if (predicting.xp > 0) xpByTrack.prediction = predicting.xp;
    const fantasyEarned = fantasyXp(fantasy);
    if (fantasyEarned > 0) xpByTrack.fantasy = fantasyEarned;
    const duelEarned = duelGains(duels).reduce((sum, { xp }) => sum + xp, 0);
    if (duelEarned > 0) xpByTrack.duel = duelEarned;

    const totalXp = totalTrackXp(xpByTrack);
    const band = levelProgress(totalXp);

    return {
      xpByTrack,
      totalXp,
      level: band.level,
      band,
      tracks: earnedTracks(xpByTrack),
    };
  }, [duels, economy, fantasy, games, predictions]);
}
