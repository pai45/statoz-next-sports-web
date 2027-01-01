import type { GlyphName } from "@statoz/design-system/web";

import type { GameFormat } from "@/features/games/types";

/** The guides, by the name in their address. A quiz is called what the rest of the site calls it. */
export type GuideId =
  | "predict" | "pick" | "fantasy" | "duels"
  | "daily-quiz" | "quiz-paths" | "guess-player" | "who-are-ya" | "higher-lower" | "football-grid" | "connections" | "football-bingo"
  | "coins" | "streaks" | "levels";

export const guideGroups = ["Play", "Quizzes", "You"] as const;
export type GuideGroup = (typeof guideGroups)[number];

export type Guide = {
  id: GuideId;
  title: string;
  group: GuideGroup;
  icon: GlyphName;
  /** One line for search engines. The page does not show it. */
  about: string;
  /** What you do, in order. Each has its picture in guide-pictures.tsx. */
  steps: readonly string[];
  /** The one rule that is not a step. */
  note?: string;
  /** Its button: a page, or the quiz of this kind in the player's own sport. */
  go: { label: string; href: string } | { label: string; format: GameFormat };
};
