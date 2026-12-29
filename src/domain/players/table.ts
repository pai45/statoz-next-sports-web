import type { Sport } from "@/domain/sports";
import type { PlayerSummary } from "./index";
import { cricketScopes, longForm } from "./competitions";
import { lowerIsBetter, roleGroup } from "./stats";

const columns: Record<Sport, { all: string[]; [role: string]: string[] }> = {
  football: {
    all: ["Appearances", "Goals", "Assists", "Shots", "Chances created", "Pass %", "Tackles"],
    Goalkeeper: ["Appearances", "Clean sheets", "Saves", "Save %", "Conceded"],
    Defender: ["Appearances", "Goals", "Assists", "Clean sheets", "Tackles", "Interceptions", "Clearances"],
  },
  basketball: { all: ["Games", "Points / game", "Rebounds / game", "Assists / game", "Steals / game", "Blocks / game", "Threes / game", "FG %", "3PT %"] },
  cricket: {
    all: ["Runs", "Batting average", "Strike rate", "Sixes", "50+ scores", "Wickets", "Economy", "Catches"],
    long: ["Matches", "Runs", "Batting average", "Hundreds", "50+ scores", "Wickets", "Bowling average", "Catches"],
    Bowler: ["Wickets", "Bowling average", "Economy", "Dot ball %", "Runs", "Catches"],
  },
  motorsport: { all: ["Points", "Wins", "Podiums", "Poles", "Average finish"] },
  tennis: { all: ["Singles W–L", "Titles"] },
};
/** Columns of the player table. A role gets the numbers it is judged on. */
export function tableColumns(sport: Sport, role?: string, scope?: string): string[] {
  return columns[sport][role || (scope && longForm.has(scope) ? "long" : "all")] ?? columns[sport].all;
}
/** Every figure a table can show, in the order summaries store them. */
export const scoreKeys = Object.fromEntries(Object.entries(columns).map(([sport, sets]) => [sport, [...new Set(Object.values(sets).flat())]])) as Record<Sport, string[]>;

export function scoreOf(p: PlayerSummary, stat: string): string | undefined {
  return p.scores?.[scoreKeys[p.sport].indexOf(stat)] || undefined;
}
const isRate = (stat: string) => /\/ game|%|average|Strike rate|Economy/i.test(stat);
const bowlingRates = new Set(["Bowling average", "Economy", "Dot ball %"]);
/** Whether the player has played too little for this average to be ranked. */
export function tooThin(p: PlayerSummary, stat: string) {
  if (stat === "3PT %" && !(Number(scoreOf(p, "Threes / game")) >= 1)) return true;
  return isRate(stat) && Boolean((p.thin ?? 0) & (bowlingRates.has(stat) ? 2 : 1));
}
/** Best first, with small samples and missing numbers after everyone else. */
export function sortByStat(players: PlayerSummary[], stat: string): PlayerSummary[] {
  const sign = lowerIsBetter.has(stat) ? 1 : -1;
  const tier = (p: PlayerSummary) => scoreOf(p, stat) === undefined ? 2 : tooThin(p, stat) ? 1 : 0;
  return [...players].sort((a, b) => tier(a) - tier(b) || sign * ((parseFloat(scoreOf(a, stat) ?? "") || 0) - (parseFloat(scoreOf(b, stat) ?? "") || 0)));
}

export type Board = { sport: Sport; league: string; stat: string };
/** Boards that belong to one position. Outfield players share clean sheets, but keepers are judged on them. */
export const boardRole: Record<string, string> = { "Clean sheets": "Goalkeeper", Saves: "Goalkeeper" };
/** One board for each big league, for the page that shows every sport. */
export const mainBoards: Board[] = [
  { sport: "football", league: "epl", stat: "Goals" }, { sport: "basketball", league: "nba", stat: "Points / game" }, { sport: "cricket", league: "test", stat: "Runs" },
  { sport: "motorsport", league: "f1", stat: "Points" }, { sport: "football", league: "laliga", stat: "Goals" }, { sport: "cricket", league: "t20i", stat: "Wickets" },
];
const boardStats: Partial<Record<Sport, string[]>> = {
  football: ["Goals", "Assists", "Chances created", "Tackles", "Clean sheets", "Saves"],
  basketball: ["Points / game", "Rebounds / game", "Assists / game", "Steals / game", "Blocks / game", "Threes / game"],
  cricket: ["Runs", "Wickets", "Strike rate", "Economy", "Sixes", "Catches"],
  motorsport: ["Points", "Wins", "Podiums"],
};
/** Leagues covered in full, so a table of leaders is really the top of the league. */
export const boardLeagues: Partial<Record<Sport, string[]>> = { football: ["epl", "laliga"], basketball: ["nba"], cricket: cricketScopes, motorsport: ["f1"] };
const longBoards = ["Runs", "Wickets", "Batting average", "Bowling average", "Hundreds", "Catches"];
export function boardsFor(sport: Sport, league?: string): Board[] {
  const covered = boardLeagues[sport];
  const chosen = league || covered?.[0];
  return chosen && covered?.includes(chosen) ? (sport === "cricket" && (longForm.has(chosen) || chosen === "odi" || chosen === "cwc") ? longBoards : boardStats[sport] ?? []).map(stat => ({ sport, league: chosen, stat })) : [];
}
export function leaders(players: PlayerSummary[], { sport, league, stat }: Board, count = 5): PlayerSummary[] {
  return sortByStat(players.filter(p => p.sport === sport && p.teams[0].league === league && (!boardRole[stat] || roleGroup(p.sport, p.role) === boardRole[stat]) && scoreOf(p, stat) !== undefined && !tooThin(p, stat)), stat).slice(0, count);
}
