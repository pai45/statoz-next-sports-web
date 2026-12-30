import {
  boardPointsFor,
  rankedBoard,
  scorableCount,
  type MatchPredictionLeaderboardEntry,
  type PredictionQuiz,
  type UserPrediction,
} from "@/domain/predictions";
import type { LeaderboardEntry } from "@/features/leaderboard/types";

/**
 * The board rows. The player joins the field only once their card is settled —
 * before that there is no score to rank them by.
 */
export function boardEntries(
  rivals: MatchPredictionLeaderboardEntry[],
  quiz: PredictionQuiz,
  prediction: UserPrediction | undefined,
  name: string,
): LeaderboardEntry[] {
  const field = [...rivals];
  if (prediction?.status === "settled") {
    const correct = prediction.correctCount ?? 0;
    const answered = Object.keys(prediction.answers).length;
    field.push({
      rank: 0,
      name,
      points: boardPointsFor(correct, scorableCount(quiz), answered),
      correct,
      movement: 0,
      isUser: true,
      isNew: false,
    });
  }
  return rankedBoard(field).map((entry) => ({
    rank: entry.rank,
    name: entry.name,
    score: entry.points,
    movement: entry.movement,
    isNew: entry.isNew,
    badge: entry.badge,
    isUser: entry.isUser,
    xp: entry.points,
    subtitle: `${entry.correct} CORRECT`,
  }));
}
