import type { SportMatch } from "@/domain/matches";
import { useProfileIdentity } from "@/features/profile/state/profile-identity";
import { clubOf } from "@/mocks/onboarding/followable-leagues";

/** Whether a club you follow is playing. */
export function useFollows(): (match: SportMatch) => boolean {
  const { clubs } = useProfileIdentity();
  return (match) => [match.home, match.away].some((team) => clubs.includes(clubOf(match.sport, team)?.key ?? ""));
}
