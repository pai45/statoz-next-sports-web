import type { SportMatch, SportTeam } from "@/domain/matches";
import type { PickMarket } from "@/domain/predictions";
import { matchById } from "@/mocks/matches/catalog";

import { hasMarketOutcomeMark } from "./components/market-outcome-mark";
import { raceName, shortLeagueName, shortTeamName } from "./short-names";

/**
 * A pick asked short enough for a cover. Its match, race or season stands beside it, so it needs no naming again.
 * Most picks are on who wins; two sides with their chances already say that, so those have no title.
 */
export function pickTitle({ type, question }: PickMarket): string | null {
  if (type === "match") return /practice/i.test(question) ? "Who’s fastest?" : null;
  if (type === "future" && /^who (?:wins|lifts)|champion|title/i.test(question)) return null;
  if (/next goal/i.test(question)) return "Next goal?";
  if (/fastest lap/i.test(question)) return "Fastest lap?";
  return question.replace(/ — .*\?$/, "?").replace(/ (?:today|tonight)\?$/, "?");
}

/** What a cover is about, where covers of several matches stand together: crests in place of the words where there are two sides. */
export type About = { text: string; teams?: readonly [SportTeam, SportTeam]; /** When it starts, while that is still to come. */ starts?: string };

/** Labels that are a name in capitals, not letters. */
const written: Record<string, string> = { "WORLD CUP": "World Cup", "SERIE A": "Serie A", LALIGA: "LaLiga" };

/** The race or the season, the two sides when the answers do not name them, or else the league. */
export function pickAbout(market: PickMarket): About {
  const match = market.matchId ? matchById(market.matchId) : undefined;
  const starts = market.status === "upcoming" && market.type !== "future" ? (match?.status === "scheduled" ? match.kickoff : market.closesAt) : undefined;
  return { ...whose(market, match), starts };
}

function whose(market: PickMarket, match?: SportMatch): About {
  const label = market.leagueLabel.split(" · ")[0], code = written[label] ?? label;
  if (market.type === "future") return { text: [code, /\b20\d\d(?:\/\d\d)?\b/.exec(market.question)?.[0], "winner"].filter(Boolean).join(" ") };
  if (market.sport === "motorsport") return { text: raceName(match?.home.name ?? market.contextTitle ?? code) };
  if (match && !market.outcomes.some((outcome) => hasMarketOutcomeMark(market, outcome))) {
    return { text: `${shortTeamName(match.sport, match.home)} v ${shortTeamName(match.sport, match.away)}`, teams: [match.home, match.away] };
  }
  return { text: shortLeagueName(match?.leagueId ?? code.toLowerCase(), code) };
}

/** Sample championships say so wherever they are shown. */
export const isDemoPick = (market: PickMarket) => /\bdemo\b/i.test(market.leagueLabel);
