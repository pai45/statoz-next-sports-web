import type { SportMatch } from "@/domain/matches";
import { useProfileIdentity } from "@/features/profile/state/profile-identity";
import { followableLeagues } from "@/mocks/onboarding";

const plain = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "");

/** Whether a club you follow is playing. Feeds write names their own way, so either one may hold the other. */
export function useFollows(): (match: SportMatch) => boolean {
  const { favoriteTeams } = useProfileIdentity();
  const clubs = followableLeagues.flatMap(({ id, sport, teams }) => teams.filter((team) => team.id === favoriteTeams[id]).map(({ name, shortName }) => ({ sport, name: plain(name), code: plain(shortName) })));
  return (match) => clubs.some(({ sport, name, code }) => sport === match.sport && [match.home, match.away].some((team) => {
    const other = plain(team.name);
    return other.includes(name) || name.includes(other) || plain(team.shortName) === code;
  }));
}
