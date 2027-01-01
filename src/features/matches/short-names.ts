import type { SportTeam } from "@/domain/matches";
import type { Sport } from "@/domain/sports";
import { teamPaletteRegistry } from "@/mocks/identity/team-palettes.generated";
import { leagueById } from "@/mocks/matches/catalog";

/** Teams the registry does not hold, or holds under a name too long for a ticket. */
const known: Record<string, string> = { "Portland Trail Blazers": "Blazers", "Red Bull New York": "Red Bulls", "Desert Vipers": "Vipers", "Paris Saint-Germain": "PSG", "Borussia Dortmund": "Dortmund", "Shakhtar Donetsk": "Shakhtar", "Slovan Bratislava": "Slovan" };
const endings = / (?:FC|CF|Fire FC|Union|Revolution|Crew|Knight Riders|Warriorz)$/;

/** A side as people say it: Man City, Bengaluru, Lakers. The full name decides, since two leagues can share a code. */
export function shortTeamName(sport: Sport, { name }: Pick<SportTeam, "name">): string {
  return known[name]
    ?? teamPaletteRegistry.find((team) => team.sport === sport && team.name === name)?.displayName
    ?? (sport === "basketball" ? name.split(" ").at(-1)! : name.replace(endings, ""));
}

/** "Dutch Grand Prix" is the Dutch GP. */
export const raceName = (name: string) => name.replace("Grand Prix", "GP");

const longestLeague = 16;

/** The league by name where there is room for it, by its letters where there is not. */
export function shortLeagueName(leagueId: string, code: string): string {
  const name = leagueById(leagueId)?.name;
  return name && name.length <= longestLeague ? name : code;
}
