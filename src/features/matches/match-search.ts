import type { SportMatch, SportTeam } from "@/domain/matches";
import { normalizeName, sameTeam } from "@/domain/players";
import { sportModuleFor, type Sport } from "@/domain/sports";
import { groupMotorsportFixtures, matchLeagues, motorsportWeekendFor, sportFixtures } from "@/mocks/matches";

type SearchEntityKind = "league" | "team" | "weekend";

export type MatchSearchGroup = {
  key: string;
  kind: SearchEntityKind;
  title: string;
  code: string;
  sport: Sport;
  accent: string;
  fixtures: SportMatch[];
  rank: number;
};

export function groupsForQuery(query: string): MatchSearchGroup[] {
  const groups: MatchSearchGroup[] = [];
  const listedWeekends = new Set<string>();

  for (const league of matchLeagues) {
    if (league.sport === "tennis") continue;
    const fixtures = groupMotorsportFixtures(sportFixtures.filter(fixture => fixture.leagueId === league.id)).sort(compareKickoff);
    if (fixtures.length === 0) continue;
    const rank = queryRank(query, [league.name, league.shortCode]);
    if (rank === null) continue;
    if (league.sport === "motorsport") fixtures.forEach(fixture => listedWeekends.add(fixture.id));
    groups.push({
      key: league.id,
      kind: "league",
      title: league.name,
      code: league.shortCode,
      sport: league.sport,
      accent: league.accent,
      fixtures,
      rank,
    });
  }

  const eventGroups = new Map<string, MatchSearchGroup>();
  for (const match of groupMotorsportFixtures(sportFixtures.filter(fixture => fixture.sport === "motorsport"))) {
    const weekend = motorsportWeekendFor(match);
    if (!weekend || listedWeekends.has(match.id)) continue;
    const rank = queryRank(query, [weekend.title, weekend.circuit ?? "", ...weekend.sessions.map(session => session.label)]);
    if (rank === null) continue;
    const existing = eventGroups.get(match.leagueId);
    if (existing) {
      existing.fixtures.push(match);
      existing.rank = Math.min(existing.rank, rank);
    } else {
      eventGroups.set(match.leagueId, {
        key: match.leagueId, kind: "weekend", title: weekend.series, code: match.leagueLabel,
        sport: match.sport, accent: `var(--ds-color-accent-${sportModuleFor(match.sport).accent})`, fixtures: [match], rank,
      });
    }
  }
  groups.push(...eventGroups.values());

  const teams = new Map<string, { team: SportTeam; sport: Sport }>();
  for (const fixture of sportFixtures) {
    if (fixture.sport === "tennis" || fixture.sport === "motorsport") continue;
    teams.set(`${fixture.sport}:${fixture.home.id}`, {
      team: fixture.home,
      sport: fixture.sport,
    });
    teams.set(`${fixture.sport}:${fixture.away.id}`, {
      team: fixture.away,
      sport: fixture.sport,
    });
  }

  for (const [key, candidate] of teams) {
    const rank = teamRank(query, candidate.team);
    if (rank === null) continue;
    groups.push({
      key,
      kind: "team",
      title: candidate.team.name,
      code: candidate.team.shortName,
      sport: candidate.sport,
      accent: candidate.team.color,
      fixtures: sportFixtures
        .filter(
          (fixture) => fixture.sport === candidate.sport
            && (fixture.home.id === candidate.team.id || fixture.away.id === candidate.team.id),
        )
        .sort(compareKickoff),
      rank,
    });
  }

  const kindOrder = { league: 0, team: 1, weekend: 2 };
  return groups.sort((left, right) => kindOrder[left.kind] - kindOrder[right.kind]
    || left.rank - right.rank || left.title.localeCompare(right.title));
}

/** Nicknames such as "man city" count as the full name. */
function teamRank(query: string, team: SportTeam): number | null {
  return sameTeam(team.name, query) ? 0 : queryRank(query, [team.name, team.shortName]);
}
/** 0 for the name itself, 1 for its start, 2 for part of it. Accents and spaces do not matter to the first two. */
function queryRank(query: string, values: string[]): number | null {
  const plain = normalizeName(query);
  let best = 3;
  for (const raw of values) {
    const value = raw.trim().toLocaleLowerCase(), bare = normalizeName(raw);
    if (value === query || (plain && bare === plain)) best = 0;
    else if (value.startsWith(query) || (plain && bare.startsWith(plain))) best = Math.min(best, 1);
    else if (value.includes(query)) best = Math.min(best, 2);
  }
  return best === 3 ? null : best;
}

function compareKickoff(left: SportMatch, right: SportMatch): number {
  return left.kickoff.localeCompare(right.kickoff);
}

/** The team and league pages that exist, fetched when a search starts. */
export type SearchDirectory = { leagues: { id: string; sport: Sport; name: string; fullName: string; shortCode: string }[]; teams: { league: string; sport: Sport; team: SportTeam }[] };

export function teamsForQuery(query: string, { teams }: SearchDirectory) {
  return teams.flatMap(entry => {
    const rank = teamRank(query, entry.team);
    return rank === null ? [] : [{ ...entry, rank }];
  }).sort((left, right) => left.rank - right.rank || left.team.name.localeCompare(right.team.name));
}
export function leaguesForQuery(query: string, { leagues }: SearchDirectory) {
  return leagues.flatMap(league => {
    const rank = queryRank(query, [league.name, league.fullName, league.shortCode, sportModuleFor(league.sport).label]);
    return rank === null ? [] : [{ league, rank }];
  }).sort((left, right) => left.rank - right.rank).map(found => found.league);
}
const statusOrder: Partial<Record<SportMatch["status"], number>> = { live: 0, scheduled: 1 };
/** Every fixture a search finds, once: what is on now, then what is next, then the latest results. */
export function matchesForQuery(query: string): SportMatch[] {
  const found = new Map<string, { match: SportMatch; rank: number }>();
  for (const { fixtures, rank } of groupsForQuery(query)) for (const match of fixtures) {
    const known = found.get(match.id);
    if (!known || rank < known.rank) found.set(match.id, { match, rank });
  }
  const state = (match: SportMatch) => statusOrder[match.status] ?? 2;
  return [...found.values()].sort((left, right) => Number(left.rank === 2) - Number(right.rank === 2) || state(left.match) - state(right.match)
    || (state(left.match) === 2 ? compareKickoff(right.match, left.match) : compareKickoff(left.match, right.match))).map(entry => entry.match);
}
