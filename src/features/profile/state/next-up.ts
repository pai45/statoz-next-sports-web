"use client";

import { useMemo } from "react";

import { sportOrder } from "@/domain/sports";
import { useDailyBoard } from "@/features/games/daily/daily-status";
import { mostXp } from "@/features/games/daily/daily-xp";
import { useDayKey } from "@/features/games/daily/use-countdown";
import type { GameId } from "@/features/games/types";
import { freeQuiz } from "@/features/matches/components/feed-parts";
import { predictionFor, usePredictions } from "@/features/predictions/state/prediction-store";
import { dailyGamesFor } from "@/mocks/games";
import { sportFixtures } from "@/mocks/matches";

import { useProfileIdentity } from "./profile-identity";

/** The next match whose free quiz is not played yet, in your sport if it has one. */
export function useNextMatch() {
  const { primarySport } = useProfileIdentity();
  const predictions = usePredictions();
  return useMemo(() => {
    const open = sportFixtures
      .filter((match) => match.status === "scheduled" && match.sport !== "tennis")
      .sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff))
      .flatMap((match) => { const quiz = freeQuiz(match); return quiz && !predictionFor(predictions, match.id, quiz.id) ? [{ match, quiz }] : []; });
    return open.find(({ match }) => match.sport === primarySport) ?? open[0];
  }, [predictions, primarySport]);
}

/** A quiz of today that still pays, in your sport first. One that is half played comes before the others. */
export function useNextQuiz(): { game: GameId; started: boolean } | undefined {
  const { primarySport } = useProfileIdentity();
  const board = useDailyBoard(useDayKey());
  const sports = [...new Set([primarySport ?? "football", ...sportOrder])].filter((sport) => sport !== "tennis");
  for (const sport of sports) {
    const games = dailyGamesFor(sport).filter((game) => mostXp(game) > 0);
    const started = games.find((game) => board.statusOf(game).state === "in-progress");
    const game = started ?? games.find((one) => board.statusOf(one).state === "new");
    if (game) return { game, started: game === started };
  }
}
