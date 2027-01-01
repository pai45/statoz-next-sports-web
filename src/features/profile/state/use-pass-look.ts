"use client";

import { useWorn } from "@/features/shop/hooks/use-worn";

import type { PassLook } from "../components/pass-card";
import { titleOf } from "../data/medals";
import { usePlayed, type Played } from "./medals";
import { usePlayerProgress } from "./player-progress";
import { useProfileIdentity } from "./profile-identity";
import { playerDisplayName } from "./player-standing";

/** What stands on your pass, and everything it was counted from. */
export function usePassLook(): { look: PassLook; played: Played } {
  const { displayName, clubs, title } = useProfileIdentity(), worn = useWorn(), played = usePlayed(), { level } = usePlayerProgress();
  return { look: { name: displayName || playerDisplayName, avatarId: worn.avatar, frameId: worn.frame, bannerId: worn.banner, level, title: titleOf(played.medals, title)?.name, club: clubs[0] }, played };
}
