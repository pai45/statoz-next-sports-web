"use client";

import { useMemo } from "react";

import { pastDuels, useDuelRecord } from "@/features/duels/store";
import { useEconomy, type EconomyOwned } from "@/features/economy";
import { useQuizHistory } from "@/features/games/history/use-quiz-history";
import type { QuizPlay } from "@/features/games/history/quiz-history";
import { usePicks } from "@/features/picks/state/picks-store";
import { usePredictions } from "@/features/predictions/state/prediction-store";
import { bestStreak, useStreakSnapshot } from "@/features/streaks/state/streak-store";
import { shopTeams, squadOf } from "@/mocks/shop/teams";

import { medalStandings, type MedalCounts, type MedalStanding } from "../data/medals";
import { answersRun, coinsRun, isRevealed, placedPicks, playedMatches, type PlacedPick, type PlayedMatch } from "../history/record";

/** A pick this unlikely is a long shot. */
const longShot = 25;

/** Teams they have the frame, the banner and at least one player of. */
export const fullLooks = (owned: Pick<EconomyOwned, "frameIds" | "bannerIds" | "avatarIds">): number =>
  shopTeams.filter(({ frameId, bannerId }) => owned.frameIds.includes(frameId) && owned.bannerIds.includes(bannerId) && squadOf(frameId).some((id) => owned.avatarIds.includes(id))).length;

/** Every count comes from what was really played. Coins up is the highest they have stood, so a bad week takes no medal away. */
export function countMedals({ played, placed, plays, streak, looks, duelsWon }: { played: PlayedMatch[]; placed: PlacedPick[]; plays: readonly QuizPlay[]; streak: number; looks: number; duelsWon: number }): MedalCounts {
  const quizzes = plays.filter(({ game }) => game !== "duel"), solved = quizzes.filter(({ tone }) => tone === "hit");
  const coins = coinsRun(placed), won = placed.filter(({ position }) => position.status === "won");
  return {
    eye: answersRun(played).right,
    sweep: played.filter((one) => isRevealed(one) && one.total > 0 && one.good === one.total).length,
    days: played.length,
    call: coins.won,
    profit: Math.max(0, ...coins.steps.map(({ value }) => value)),
    shot: won.filter(({ position }) => position.averageProbabilityPercent <= longShot).length,
    quiz: quizzes.length,
    solve: solved.length,
    all: new Set(solved.map(({ sport }) => sport)).size,
    fire: streak,
    look: looks,
    rival: duelsWon,
  };
}

/** What this player has played, and their medals from it. */
export type Played = { played: PlayedMatch[]; placed: PlacedPick[]; plays: QuizPlay[]; streak: number; medals: MedalStanding[] };

export function usePlayed(): Played {
  const { predictions } = usePredictions(), { positions } = usePicks();
  const plays = useQuizHistory(), duels = useDuelRecord(), streak = bestStreak(useStreakSnapshot(), "overall"), { owned } = useEconomy();
  const played = useMemo(() => playedMatches(predictions), [predictions]);
  const placed = useMemo(() => placedPicks(positions), [positions]);
  const looks = useMemo(() => fullLooks(owned), [owned]), duelsWon = pastDuels(duels).filter(({ result }) => result === "won").length;
  return useMemo(() => ({ played, placed, plays, streak, medals: medalStandings(countMedals({ played, placed, plays, streak, looks, duelsWon })) }), [played, placed, plays, streak, looks, duelsWon]);
}

