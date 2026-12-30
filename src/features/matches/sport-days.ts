import type { SportMatch } from "@/domain/matches";
import { marketCanBuy, type PickMarket } from "@/domain/predictions";
import type { Sport } from "@/domain/sports";
import { fixturesForSport, leagueById, matchDemoAnchor, motorsportWeekendFor } from "@/mocks/matches";
import { pickMarkets } from "@/mocks/picks";

import { picksFor } from "./match-page/match-picks";
import { selectWeekendUpdate } from "./motorsport-weekend";
import type { MatchLeague } from "./types";

/** A day with something on, in the player's own time: `key` is its date, as 2026-08-25. */
export type SportDay = { key: string; live: boolean; matches: SportMatch[] };

const dayKey = (at: string, timeZone: string) => new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(at));
export const todayIn = (timeZone: string) => dayKey(matchDemoAnchor, timeZone);

/** A race weekend shows the session that is on or next, and the race itself; not all five. */
function worthATicket(match: SportMatch): boolean {
  const weekend = motorsportWeekendFor(match);
  return !weekend || match.id === weekend.raceId || match.id === selectWeekendUpdate(weekend).focus?.fixtureId;
}

const turn = { live: 0, scheduled: 1, finished: 2 } satisfies Record<SportMatch["status"], number>;
/** What is on, then what is next, then what is over. */
const inTurn = (left: SportMatch, right: SportMatch) => turn[left.status] - turn[right.status] || left.kickoff.localeCompare(right.kickoff);

/** The days a sport is played on, first to last. An empty day is not one of them. */
export function sportDays(sport: Sport, timeZone: string): SportDay[] {
  const today = todayIn(timeZone), days = new Map<string, SportMatch[]>();
  for (const match of fixturesForSport(sport).filter(worthATicket)) {
    const starts = dayKey(match.kickoff, timeZone);
    // A match that is on is today's, even when it is past midnight here; one that is over cannot be still to come.
    const day = match.status === "live" || (match.status === "finished" && starts > today) ? today : starts;
    days.set(day, [...(days.get(day) ?? []), match]);
  }
  return [...days].sort(([left], [right]) => left.localeCompare(right)).map(([key, matches]) => ({ key, live: matches.some(({ status }) => status === "live"), matches: matches.sort(inTurn) }));
}

/** Where the page opens: today, or else the next day with a match, or the last one there was. */
export const openingDay = (days: SportDay[], today: string) => days.find(({ key }) => key >= today) ?? days.at(-1);

/** What a day's tile says. This week goes by its weekdays, the rest of the year by month. */
export function dayTile(key: string, today: string): { over: string; date: number; full: string } {
  const at = Date.parse(key), ahead = Math.round((at - Date.parse(today)) / 86_400_000);
  const say = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(at);
  return {
    over: ahead === 0 ? "Today" : say(Math.abs(ahead) < 7 ? { weekday: "short" } : { month: "short" }),
    date: new Date(at).getUTCDate(),
    full: `${ahead === 0 ? "Today, " : ""}${say({ weekday: "long", day: "numeric", month: "long", year: "numeric" })}`,
  };
}

/** One day's matches by league, in the order their matches come. A league with a club you follow stands first, and that club's match first in it. */
export function byLeague(matches: SportMatch[], follows: (match: SportMatch) => boolean): Array<{ league: MatchLeague; matches: SportMatch[] }> {
  const mineFirst = [...matches.filter(follows), ...matches.filter((match) => !follows(match))];
  return [...new Set(mineFirst.map(({ leagueId }) => leagueId))].flatMap((id) => {
    const league = leagueById(id);
    return league ? [{ league, matches: mineFirst.filter(({ leagueId }) => leagueId === id) }] : [];
  });
}

const picksInARow = 4, dayPicks = 3;

/** One row of picks for a day: the ones on its matches, a different match each while there are enough, and the season's. */
export function picksForDay({ sport, matches, isToday, holds }: { sport: Sport; matches: SportMatch[]; isToday: boolean; /** You have coins in it. */ holds: (market: PickMarket) => boolean }): PickMarket[] {
  const own = matches.map((match) => picksFor(match).filter((market) => holds(market) || (match.status !== "finished" && marketCanBuy(market))));
  const rounds = Array.from({ length: Math.max(0, ...own.map(({ length }) => length)) }, (_, round) => own.flatMap((markets) => markets[round] ?? [])).flat();
  const open = pickMarkets.filter((market) => market.sport === sport && marketCanBuy(market));
  const loose = isToday ? open.filter(({ matchId, type }) => !matchId && type !== "future") : [];
  const day = [...rounds.filter(holds), ...rounds.filter((market) => !holds(market)), ...loose].slice(0, dayPicks);
  return [...day, ...open.filter(({ type }) => type === "future")].slice(0, picksInARow);
}
