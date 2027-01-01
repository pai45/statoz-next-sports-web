import { readableOnDark } from "@/features/matches/components/football-momentum-chart";
import { shopFrames } from "@/mocks/shop";
import { shopTeams } from "@/mocks/shop/teams";

import { levelFrameById } from "./levels";

/** StatOz's own blue, for somebody without a frame. */
export const plainGlow = "#4c8dff";

/** The light of a frame: its team's, its level's, or its own colour where nobody gave it one. */
export function glowOf(frameId: string | null | undefined): string {
  if (!frameId) return plainGlow;
  const light = shopTeams.find((team) => team.frameId === frameId)?.glow ?? levelFrameById(frameId)?.glow;
  if (light) return light;
  const color = shopFrames.find(({ id }) => id === frameId)?.color;
  return color ? readableOnDark(color) : plainGlow;
}

/** What a frame is called, wherever it came from. */
export const frameName = (frameId: string): string => levelFrameById(frameId)?.name ?? `${shopFrames.find(({ id }) => id === frameId)?.label ?? "Team"} frame`;
