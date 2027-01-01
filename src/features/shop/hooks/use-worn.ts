"use client";

import { useMemo } from "react";

import { useEconomy } from "@/features/economy";
import { useProfileIdentity } from "@/features/profile/state/profile-identity";

import type { Worn } from "../lib/shop-catalog";

/**
 * What the player has on. Setup saves a face and a banner to the profile only,
 * so the profile is asked first and the purse answers for what it has not said.
 */
export function useWorn(): Worn {
  const { avatarId, bannerId } = useProfileIdentity();
  const { owned, equipped } = useEconomy();
  const avatar = owned.avatarIds.includes(avatarId) ? avatarId : equipped.avatarId;
  const banner = owned.bannerIds.includes(bannerId) ? bannerId : equipped.bannerId;
  const frame = equipped.frameId;
  return useMemo(() => ({ avatar, banner, frame }), [avatar, banner, frame]);
}
