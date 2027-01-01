import type { SportMatch } from "@/domain/matches";
import type { Sport } from "@/domain/sports";
import { fixturesForSport, leagueById, matchDemoAnchor, motorsportWeekendFor } from "@/mocks/matches";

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

/** The date so many days on, or back. */
export const shiftDay = (key: string, by: number) => new Date(Date.parse(key) + by * 86_400_000).toISOString().slice(0, 10);

/** A month, as 2026-08, for a calendar whose weeks start on Monday: the places left empty before its first day, then its days. */
export function calendarMonth(month: string): { title: string; blanks: number; keys: string[] } {
  const first = new Date(`${month}-01`), length = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return {
    title: new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(first),
    blanks: (first.getUTCDay() + 6) % 7,
    keys: Array.from({ length }, (_, index) => shiftDay(`${month}-01`, index)),
  };
}

/** What a day's tile says. This week goes by its weekdays, the rest of the year by month. */
export function dayTile(key: string, today: string): { over: string; weekday: string; date: number; full: string } {
  const at = Date.parse(key), ahead = Math.round((at - Date.parse(today)) / 86_400_000);
  const say = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(at);
  return {
    over: ahead === 0 ? "Today" : say(Math.abs(ahead) < 7 ? { weekday: "short" } : { month: "short" }),
    weekday: say({ weekday: "short" }),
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
