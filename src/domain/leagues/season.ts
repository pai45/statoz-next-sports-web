import type { Sport } from "../sports";

/** One match of a season, by the ids of its two sides. */
export type LeagueGame = {
  id: string;
  /** When it starts, as an ISO time. */
  at: string;
  home: string;
  away: string;
  /** Goals, points or runs, home first. Nothing yet for a match still to come. */
  score?: [number, number];
  /** How a score is written when it is more than a number, such as 203/4. */
  written?: [string, string];
  /** The balls it took, home first, in cricket. */
  balls?: [number, number];
  /** What the match was, when it did not count for the table. */
  stage?: string;
  /** Who went through or got the win, when the score alone does not say. */
  winner?: "home" | "away" | "none";
};
export type GameResult = "W" | "D" | "L";
export type Tally = { team: string; played: number; won: number; drawn: number; lost: number; scored: number; conceded: number; points: number; rate: number };

export const sideOf = (game: LeagueGame, team: string): "home" | "away" | undefined => (game.home === team ? "home" : game.away === team ? "away" : undefined);

/** How a match ended for one side. A shoot-out counts as a draw in a table, and as a win for who came through it here. */
export function resultOf(game: LeagueGame, team: string): GameResult | undefined {
  const side = sideOf(game, team);
  if (!side || !game.score) return undefined;
  if (game.winner) return game.winner === "none" ? "D" : game.winner === side ? "W" : "L";
  const [own, their] = side === "home" ? game.score : [game.score[1], game.score[0]];
  return own > their ? "W" : own < their ? "L" : "D";
}

/** The matches that are over and that one side played in, in the order they were played. */
export const gamesOf = (games: readonly LeagueGame[], team: string) => games.filter((game) => game.score && sideOf(game, team));
export const formOf = (games: readonly LeagueGame[], team: string, count = 5): GameResult[] => gamesOf(games, team).slice(-count).flatMap((game) => resultOf(game, team) ?? []);

/** The run of results a side is on, such as W4. */
export function streakOf(form: readonly GameResult[]): string {
  const last = form.at(-1);
  if (!last) return "";
  const broken = [...form].reverse().findIndex((result) => result !== last);
  return last + (broken < 0 ? form.length : broken);
}

const win = { football: 3, cricket: 2, basketball: 1, tennis: 1, motorsport: 1 } satisfies Record<Sport, number>;

/** What each side has from the matches that count. `where` keeps to the ones played there. */
export function tally(sport: Sport, teams: readonly string[], games: readonly LeagueGame[], where?: "home" | "away"): Tally[] {
  const rows = new Map(teams.map((team) => [team, { team, played: 0, won: 0, drawn: 0, lost: 0, scored: 0, conceded: 0, points: 0, rate: 0, own: 0, faced: 0 }]));
  for (const game of games) {
    if (!game.score || game.stage) continue;
    for (const side of where ? [where] : (["home", "away"] as const)) {
      const row = rows.get(game[side]);
      if (!row) continue;
      const result = resultOf(game, row.team)!, at = side === "home" ? 0 : 1;
      row.played += 1;
      row[result === "W" ? "won" : result === "L" ? "lost" : "drawn"] += 1;
      row.points += result === "W" ? win[sport] : result === "D" ? 1 : 0;
      if (game.winner === "none") continue;
      row.scored += game.score[at];
      row.conceded += game.score[1 - at];
      row.own += game.balls?.[at] ?? 0;
      row.faced += game.balls?.[1 - at] ?? 0;
    }
  }
  return [...rows.values()].map(({ own, faced, ...row }) => ({ ...row, rate: own && faced ? (row.scored * 6) / own - (row.conceded * 6) / faced : row.scored - row.conceded }));
}

const share = (row: Tally) => (row.played ? row.won / row.played : 0);

/** Best first. Basketball goes by the share of games won, the others by points; a level pair goes by the official order, or else by the margin. */
export function inTableOrder(sport: Sport, rows: readonly Tally[], official: readonly string[] = []): Tally[] {
  const worth = sport === "basketball" ? share : (row: Tally) => row.points;
  return [...rows].sort((a, b) => worth(b) - worth(a) || official.indexOf(a.team) - official.indexOf(b.team) || b.rate - a.rate || b.scored - a.scored);
}

/** Where a side stood at the end of the day of each match it has played in the league. */
export function placesOf(sport: Sport, team: string, teams: readonly string[], games: readonly LeagueGame[]): { game: string; place: number }[] {
  const counted = games.filter((game) => game.score && !game.stage);
  return gamesOf(counted, team).map((own) => {
    const day = own.at.slice(0, 10);
    const table = inTableOrder(sport, tally(sport, teams, counted.filter((game) => game.at.slice(0, 10) <= day)));
    return { game: own.id, place: table.findIndex((row) => row.team === team) + 1 };
  });
}

/** Places won since the round before: where a side stands now against the table without everybody's latest match. */
export function movesOf(sport: Sport, teams: readonly string[], games: readonly LeagueGame[], now: readonly string[]): Map<string, number> {
  const counted = games.filter((game) => game.score && !game.stage), latest = new Set(teams.map((team) => gamesOf(counted, team).at(-1)?.id));
  const before = inTableOrder(sport, tally(sport, teams, counted.filter((game) => !latest.has(game.id))), sport === "football" ? [] : now).map((row) => row.team);
  return new Map(now.map((team, index) => [team, before.indexOf(team) - index]));
}
