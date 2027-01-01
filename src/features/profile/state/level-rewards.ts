import { equipCosmetic, grantFrame, settleCoinReward } from "@/features/economy";

import type { LevelReward } from "../data/levels";
import { takeLevel } from "./profile-identity";

/** Takes what a level gives: coins once, a frame by putting it on. */
export function takeReward(reward: LevelReward): void {
  if (reward.kind === "frame") {
    grantFrame(reward.frameId);
    equipCosmetic("frame", reward.frameId);
  } else if (takeLevel(reward.level)) {
    settleCoinReward({ id: `level-${reward.level}`, coins: reward.coins, title: "LEVEL REWARD", subtitle: `Level ${reward.level}` });
  }
}
