import type { SportMatch } from "@/domain/matches";
import { marketCanBuy, type PickMarket } from "@/domain/predictions";
import { matchSportOrder, type Sport } from "@/domain/sports";
import { matchDiscovery } from "@statoz/design-system/web/tokens/match-discovery.generated";

/** The sections that are chosen, in the order of web.statoz.in, and the most cards in each. */
const most = { picks: 7, matches: 6, futures: 6, more: 6, races: 3, quizzes: 8, events: 10, predictions: 7 };
/** What Trending shows, as IDs. */
export type Trending = Record<keyof typeof most, string[]>;
export const trendingSections = Object.keys(most) as (keyof Trending)[];

type Choice = {
  fixtures: SportMatch[];
  markets: PickMarket[];
  /** How much a match is yours, by the clubs and leagues you follow. */
  yours?: (match: SportMatch) => number;
  /** Which race weekend a session belongs to. */
  weekendOf?: (match: SportMatch) => string;
  /** Whether its free quiz is still to be played. */
  playable?: (match: SportMatch) => boolean;
};

/**
 * What is on now comes first, then what is next, and a result only where there
 * is nothing else. The sports take turns, so each section has all of them, and
 * no match or pick is in two sections of its own kind.
 */
export function selectTrending({ fixtures, markets, yours = () => 0, weekendOf = ({ id }) => id, playable = () => true }: Choice): Trending {
  const matches = firstOf(fixtures, ({ id }) => id).map((match) => ({ match, weight: yours(match) }))
    .sort((a, b) => stage[a.match.status] - stage[b.match.status] || b.weight - a.weight || nearest(a.match, b.match)).map(({ match }) => match);
  const sides = inTurn(matches.filter(({ sport }) => sport !== "motorsport"));
  const picks = selectFeaturedPicks(markets);
  // Once its last match is played, a season has no winner left to guess.
  const playedOut = ({ leagueId }: PickMarket) => {
    const season = fixtures.filter((match) => match.leagueId === leagueId);
    return season.length > 0 && season.every(({ status }) => status === "finished");
  };
  const open = markets.filter((market) => isOpen(market) && !picks.includes(market) && !(market.type === "future" && playedOut(market))).sort(busiest);
  const ofType = (type: PickMarket["type"]) => inTurn(open.filter((market) => market.type === type));
  const chosen: Record<keyof Trending, { id: string }[]> = {
    picks,
    matches: sides,
    futures: ofType("future"),
    more: sides.slice(most.matches),
    races: firstOf(matches.filter(({ sport }) => sport === "motorsport"), weekendOf),
    quizzes: inTurn(matches.filter((match) => match.status === "scheduled" && playable(match))),
    events: ofType("event"),
    predictions: ofType("match"),
  };
  return Object.fromEntries(trendingSections.map((section) => [section, chosen[section].slice(0, most[section]).map(({ id }) => id)])) as Trending;
}

/** The picks at the very top: on who wins, the featured ones first, then those with the most coins on them. */
export function selectFeaturedPicks(markets: PickMarket[]): PickMarket[] {
  const open = markets.filter((market) => market.type === "match" && market.sport !== "tennis" && isOpen(market)).sort((a, b) => b.volumeOz - a.volumeOz || a.id.localeCompare(b.id));
  const featured = new Set<PickMarket>();
  for (const { sport, preferred } of matchDiscovery.carouselSlots) {
    const left = open.filter((market) => market.sport === sport && !featured.has(market));
    const market = left.find(({ id }) => id === preferred) ?? left[0];
    if (market) featured.add(market);
  }
  return [...new Set([...featured, ...open])].slice(0, most.picks);
}

const stage: Record<SportMatch["status"], number> = { live: 0, scheduled: 1, finished: 2 };
/** The next one first, or, once played, the last one. */
const nearest = (a: SportMatch, b: SportMatch) => (a.status === "finished" ? b.kickoff.localeCompare(a.kickoff) : a.kickoff.localeCompare(b.kickoff)) || a.id.localeCompare(b.id);

const isOpen = (market: PickMarket) => marketCanBuy(market) && market.outcomes.length > 0;
/** Live first, then the most coins. */
const busiest = (a: PickMarket, b: PickMarket) => Number(b.status === "live") - Number(a.status === "live") || b.volumeOz - a.volumeOz || a.id.localeCompare(b.id);

/** One of each sport, then the next of each. */
function inTurn<T extends { sport: Sport }>(items: T[]): T[] {
  const lines = matchSportOrder.map((sport) => items.filter((item) => item.sport === sport));
  return items.flatMap((_, turn) => lines.flatMap((line) => line[turn] ?? []));
}

function firstOf<T>(items: T[], keyOf: (item: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter((item) => !seen.has(keyOf(item)) && seen.add(keyOf(item)));
}
