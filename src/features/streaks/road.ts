import { streakMilestones } from "./data/milestones";
import type { StreakMilestone, StreakSnapshot } from "./types";

export type RewardState = "claimed" | "ready" | "next" | "ahead";
export type RewardStop = { milestone: StreakMilestone; state: RewardState };

/** Every reward in order, and where the player stands with it. `next` is the first one still to be reached. */
export function rewardStops(snapshot: Pick<StreakSnapshot, "claimedMilestones" | "announcedMilestones">, streak: number): RewardStop[] {
  const next = streakMilestones.find(({ days }) => days > streak && !snapshot.announcedMilestones.includes(days));
  return streakMilestones.map((milestone) => ({
    milestone,
    state: snapshot.claimedMilestones.includes(milestone.days) ? "claimed"
      : snapshot.announcedMilestones.includes(milestone.days) ? "ready"
      : milestone === next ? "next"
      : "ahead",
  }));
}

/** How much of the stretch leading up to a stop the streak has burned through, from 0 to 1. */
export function stretchDone(index: number, streak: number): number {
  const from = index > 0 ? streakMilestones[index - 1].days : 0;
  return Math.min(1, Math.max(0, (streak - from) / (streakMilestones[index].days - from)));
}

/** "250 Oz", "Gold card", "Elite pack". */
export function rewardName({ reward, rewardLabel }: StreakMilestone): string {
  if (reward.kind === "coins") return `${reward.coins.toLocaleString("en")} Oz`;
  return rewardLabel.charAt(0) + rewardLabel.slice(1).toLowerCase();
}

/** What is left before a reward, or what became of it. */
export function rewardStanding({ milestone, state }: RewardStop, streak: number): string {
  if (state === "claimed") return "claimed";
  if (state === "ready") return "ready to claim";
  const left = milestone.days - streak;
  return left > 0 ? `in ${left} ${left === 1 ? "day" : "days"}` : `at ${milestone.days} days`;
}

/** On a button: "Claim 250 Oz", "Claim gold card". */
export function claimLabel(milestone: StreakMilestone): string {
  const name = rewardName(milestone);
  return `Claim ${milestone.reward.kind === "coins" ? name : name.toLowerCase()}`;
}
