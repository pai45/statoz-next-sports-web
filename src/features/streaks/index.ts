/**
 * What every page needs: the count in the top bar and the host that waits for a
 * celebration. The streak screen and the rewards bring the quizzes and the card
 * pool with them, so import those from their own files, not from here.
 */
export { StreakCelebrationHost } from "./components/streak-celebration-host";
export { streakMilestones, streakMilestoneFor } from "./data/milestones";
export {
  addLocalCalendarDays,
  bestStreak,
  coerceStreakSnapshot,
  currentStreak,
  localDateFromKey,
  localDateKey,
  readStreakSnapshot,
  recordStreakActivity,
  useIsStreakHydrated,
  useStreakSnapshot,
} from "./state/streak-store";
export type {
  StreakActivity,
  StreakCategory,
  StreakCelebration,
  StreakClaimResult,
  StreakMilestone,
  StreakMilestoneReward,
  StreakRecordResult,
  StreakSnapshot,
} from "./types";
