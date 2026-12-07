import { crestForSport, type MatchLeague, type SportMatch, type SportTeam, type TeamCrest } from "@/domain/matches";
import type { Sport } from "@/domain/sports";
import { resolveTeamPalette } from "@/mocks/identity/team-palettes.generated";

export const matchLeagues: MatchLeague[] = [
  { id: "mls", sport: "football", name: "Major League Soccer", shortCode: "MLS", accent: "#5cdfff" }, { id: "epl", sport: "football", name: "Premier League", shortCode: "EPL", accent: "#5cdfff" }, { id: "fifa", sport: "football", name: "World Cup", shortCode: "FIFA", accent: "#51ff94" }, { id: "ipl", sport: "cricket", name: "Indian Premier League", shortCode: "IPL", accent: "#c27aff" }, { id: "t20i", sport: "cricket", name: "International T20", shortCode: "T20I", accent: "#ff8904" }, { id: "ilt20", sport: "cricket", name: "International League T20", shortCode: "ILT20", accent: "#ffb900" }, { id: "wnba", sport: "basketball", name: "WNBA", shortCode: "WNBA", accent: "#ff8904" }, { id: "nba", sport: "basketball", name: "NBA", shortCode: "NBA", accent: "#f42d29" }, { id: "wimbledon", sport: "tennis", name: "Wimbledon", shortCode: "WIMBLEDON", accent: "#51ff94" }, { id: "atp", sport: "tennis", name: "ATP Tour", shortCode: "ATP", accent: "#2b7fff" }, { id: "wta", sport: "tennis", name: "WTA Tour", shortCode: "WTA", accent: "#c27aff" }, { id: "f1", sport: "motorsport", name: "Formula 1", shortCode: "F1", accent: "#f42d29" }, { id: "indy", sport: "motorsport", name: "IndyCar", shortCode: "INDY", accent: "#2b7fff" },
];

export function team(id: string, name: string, shortName: string, color: string, secondaryColor: string, badgeTextColor = "#ffffff"): SportTeam { return { id, name, shortName, color, secondaryColor, badgeTextColor }; }

type FixtureExtras = Partial<Pick<SportMatch, "homeScore" | "awayScore" | "liveMinute" | "resultLine">> & {
  tennisSets?: Array<[number, number]>;
  /** A crest for both sides in place of the sport's own, to compare designs. */
  crest?: TeamCrest;
};

export function fixture(id: string, sport: Sport, leagueId: string, home: SportTeam, away: SportTeam, kickoff: string, status: SportMatch["status"], rewardXp: number, volumeOz: number, extras: FixtureExtras = {}): SportMatch {
  const league = matchLeagues.find((candidate) => candidate.id === leagueId);
  if (!league) throw new Error(`Unknown mock league: ${leagueId}`);
  const resolve = (team: SportTeam): SportTeam => {
    const palette = resolveTeamPalette({ sport, name: team.name, abbreviation: team.shortName, competition: league.shortCode });
    const dressed = palette ? { ...team, color: palette.primaryColor, secondaryColor: palette.secondaryColor, badgeTextColor: palette.textColor, secondaryTextColor: palette.secondaryTextColor } : team;
    return { ...dressed, crest: extras.crest ?? crestForSport(sport) };
  };
  return { id, sport, leagueId, leagueLabel: league.shortCode, home: resolve(home), away: resolve(away), kickoff, status, rewardXp, volumeOz, homeScore: extras.homeScore, awayScore: extras.awayScore, liveMinute: extras.liveMinute, resultLine: extras.resultLine, tennisSets: extras.tennisSets?.map(([homeScore, awayScore]) => ({ homeScore, awayScore })) };
}
