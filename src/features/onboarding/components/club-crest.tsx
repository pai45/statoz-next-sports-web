import { crestForSport } from "@/domain/matches";
import type { Club } from "@/domain/onboarding";
import { TeamBadge } from "@/features/matches/components/team-badge";

/** Black letters on the light clubs, white on the rest. */
function ink(color: string): string {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16) / 255);
  return 0.3 * r + 0.59 * g + 0.11 * b > 0.6 ? "#10141f" : "#ffffff";
}

/**
 * A club's crest, made up by us from its two colours and its code: the same one
 * it wears in Matches. Real badges belong to the clubs, so none is shown where
 * a player picks or wears one.
 */
export function ClubCrest({ club, size }: { club: Club; size: number }) {
  return <TeamBadge size={size} team={{ ...club, secondaryColor: club.color2, badgeTextColor: ink(club.color), crest: crestForSport(club.sport) }} />;
}
