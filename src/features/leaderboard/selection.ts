import { sportModuleFor, sportOrder, type Sport } from "@/domain/sports";
import { gameRegistry, sportGameDecks } from "@/mocks/games";
import { fantasyLeagues } from "./fantasy-board";
import { leaderboardLeagues, type LeaderboardLeague } from "./leagues";
import { leaderboardTypeOrder, tournamentScopeOrder } from "./scoring";
import type { GameMode, LeaderboardType, MatchesBoard, TournamentScope } from "./types";

/**
 * Which board is on screen, as the URL spells it.
 *
 * A MATCHES board is a sport's league, a FANTASY board one of football's
 * competitions, and a QUIZ board one of the sport's games. Each remembers the other half (`league` / `mode`) so switching type
 * lands where the player last was.
 */
export type LeaderboardSelection = {
  type: LeaderboardType;
  sport: Sport;
  league: string;
  mode: GameMode;
  board: MatchesBoard;
  scope: TournamentScope;
};

function leaguesFor({ type, sport }: Pick<LeaderboardSelection, "type" | "sport">): LeaderboardLeague[] {
  return type === "fantasy" ? fantasyLeagues : leaderboardLeagues[sport];
}

/** Keeps `league`, `mode` and `scope` valid. Fantasy is football only, and a season is as far back as it goes. */
export function normalizeSelection(selection: LeaderboardSelection): LeaderboardSelection {
  const fantasy = selection.type === "fantasy";
  const sport = fantasy ? "football" : selection.sport;
  const leagues = leaguesFor({ type: selection.type, sport });
  const deck = sportGameDecks[sport];
  return {
    ...selection,
    sport,
    scope: fantasy && selection.scope === "allTime" ? "season" : selection.scope,
    league: leagues.some((league) => league.id === selection.league) ? selection.league : leagues[0].id,
    mode: deck.includes(selection.mode) ? selection.mode : deck[0],
  };
}

export function parseLeaderboardSelection(params: Pick<URLSearchParams, "get">): LeaderboardSelection {
  const scope = params.get("scope");
  return normalizeSelection({
    type: leaderboardTypeOrder.find((type) => type === params.get("type")) ?? "matches",
    sport: sportOrder.find((sport) => sport === params.get("sport")) ?? "football",
    league: params.get("league") ?? "",
    mode: (params.get("mode") ?? "") as GameMode,
    board: params.get("board") === "teams" ? "teams" : "players",
    scope: tournamentScopeOrder.find((entry) => entry === scope) ?? "weekly",
  });
}

export function leaderboardHref(selection: LeaderboardSelection, search = false): string {
  const { type, sport, league, mode, board, scope } = selection;
  const params = new URLSearchParams({ type, sport, league, mode, board, scope });
  return `/leaderboard${search ? "/search" : ""}?${params}`;
}

/**
 * The search page's selection. Older links carried the board inside a
 * `returnTo` URL; that is read only when it points back at the leaderboard.
 */
export function searchBoardSelection(params: URLSearchParams): LeaderboardSelection {
  const returnTo = params.get("returnTo");
  if (!params.has("type") && returnTo) {
    try {
      const url = new URL(returnTo, "https://leaderboard.local");
      if (url.origin === "https://leaderboard.local" && /^\/leaderboard\/?$/.test(url.pathname)) {
        return parseLeaderboardSelection(url.searchParams);
      }
    } catch { /* A malformed legacy return URL is just the default board. */ }
  }
  return parseLeaderboardSelection(params);
}

/** The board's own name: the league, or the quiz game. */
export function boardTitle(selection: LeaderboardSelection): string {
  if (selection.type === "games") return gameRegistry[selection.mode].title;
  return leaguesFor(selection).find((league) => league.id === selection.league)?.label ?? "LEADERBOARD";
}

const typeNames: Record<LeaderboardType, string> = { matches: "MATCHES", fantasy: "FANTASY", games: "QUIZ" };

/** `FOOTBALL · MATCHES`, `CRICKET · QUIZ` and so on. */
export function boardContext(selection: LeaderboardSelection): string {
  const sport = sportModuleFor(selection.sport).label.toUpperCase();
  return `${sport} · ${typeNames[selection.type]}`;
}
