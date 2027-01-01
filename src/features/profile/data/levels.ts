/** What a level gives. The frames are not in the Shop: a level is the only way to one. */
export type LevelReward =
  | { level: number; kind: "frame"; name: string; frameId: string; /** The light of somebody who wears it. */ glow: string }
  | { level: number; kind: "coins"; name: string; coins: number };

export const levelRewards: readonly LevelReward[] = [
  { level: 5, kind: "frame", name: "Steel frame", frameId: "level_5", glow: "#a9c0ee" },
  { level: 8, kind: "coins", name: "200 coins", coins: 200 },
  { level: 10, kind: "frame", name: "Floodlight frame", frameId: "level_10", glow: "#a878ff" },
  { level: 15, kind: "frame", name: "Match night frame", frameId: "level_15", glow: "#fdc700" },
  { level: 25, kind: "frame", name: "Gold gate frame", frameId: "level_25", glow: "#ffce3a" },
];

export const levelFrames = levelRewards.filter((reward) => reward.kind === "frame");
export const levelFrameById = (id: string | null | undefined) => levelFrames.find(({ frameId }) => frameId === id);

/** The first one still to come. */
export const nextReward = (level: number): LevelReward | undefined => levelRewards.find((reward) => reward.level > level);

/** The finest thing between two levels, for the moment the second one is reached. */
export const rewardBetween = (from: number, to: number): LevelReward | undefined => levelRewards.findLast(({ level }) => level > from && level <= to);
