import type { Sport } from "@/domain/sports";
import type { PlayerMatch } from "./index";
import { roleGroup } from "./stats";

export type MatchColumn = { stat: string; short: string };
const col = (stat: string, short: string): MatchColumn => ({ stat, short });

/** The figures worth a column in a match list, most telling first. */
export function matchColumns(sport: Sport, role?: string): MatchColumn[] {
  const group = roleGroup(sport, role);
  if (sport === "football") return group === "Goalkeeper"
    ? [col("Saves", "SV"), col("Conceded", "GA"), col("Clean sheets", "CS"), col("Yellow cards", "YC"), col("Red cards", "RC")]
    : [col("Goals", "G"), col("Assists", "A"), col("Shots", "SH"), col("On target", "SOT"), col("Fouls won", "FW"), col("Fouls", "F"), col("Yellow cards", "YC"), col("Red cards", "RC")];
  if (sport === "basketball") return [col("Points", "PTS"), col("Rebounds", "REB"), col("Assists", "AST"), col("Minutes", "MIN"), col("Steals", "STL"), col("Blocks", "BLK"), col("Turnovers", "TO"), col("FG", "FG"), col("3PT", "3PT"), col("FT", "FT")];
  if (sport === "cricket") {
    const bat = [col("Runs", "R"), col("Balls", "B")], bowl = [col("Wickets", "W"), col("Conceded", "RC")];
    return group === "Bowler" ? [...bowl, ...bat] : [...bat, ...bowl];
  }
  if (sport === "motorsport") return [col("Finish", "FIN"), col("Qualifying", "QUAL"), col("Points", "PTS")];
  return [];
}
/** What a match row shows for a stat. Cricket leaves a blank where the player did not bat or bowl. */
export function matchFigure(sport: Sport, match: PlayerMatch, stat: string): string {
  if (match.innings && match.innings.length > 1) {
    const each = match.innings.map(line => matchFigure(sport, { ...match, innings: undefined, line }, stat)).filter(v => v !== "–");
    return each.join(" & ") || "–";
  }
  const value = match.line?.[stat];
  if (stat === "Runs" && match.line?.["Not out"]) return value + "*";
  if (value !== undefined) return String(value);
  if (!match.line && match.partial) return "–";
  return sport === "cricket" || (stat === "Finish" || stat === "Qualifying") ? "–" : /^(FG|3PT|FT)$/.test(stat) ? "0-0" : "0";
}

const formStats: Partial<Record<Sport, (group?: string) => string[]>> = {
  football: group => group === "Goalkeeper" ? ["Saves", "Conceded"] : ["Goals", "Assists", "Shots"],
  basketball: () => ["Points", "Rebounds", "Assists"],
  cricket: group => group === "Bowler" ? ["Wickets", "Conceded", "Runs"] : group === "All-rounder" ? ["Runs", "Wickets"] : ["Runs", "Balls"],
  motorsport: () => ["Finish", "Qualifying"],
};
export type FormPoint = { match: PlayerMatch; value?: number };
export type FormSeries = { stat: string; points: FormPoint[]; average: number };
/** The last matches, or innings where a match has two, as chart series: oldest first, leaving out a stat that never happened. */
export function formSeries(sport: Sport, role: string | undefined, matches: PlayerMatch[], count = 10): FormSeries[] {
  const played = matches.flatMap(m => m.innings && m.innings.length > 1 ? m.innings.map((line, i) => ({ ...m, id: m.id + "/" + i, innings: undefined, line })).reverse() : m);
  const recent = played.filter(m => m.line || (sport === "football" && !m.partial)).slice(0, count).reverse();
  if (recent.length < 3) return [];
  return (formStats[sport]?.(roleGroup(sport, role)) ?? []).flatMap(stat => {
    const points = recent.map(match => {
      const value = match.line?.[stat];
      return { match, value: value !== undefined ? Number(value) : sport === "football" || sport === "basketball" ? 0 : undefined };
    });
    const known = points.flatMap(p => p.value ?? []);
    if (!known.some(Boolean)) return [];
    return [{ stat, points, average: known.reduce((a, b) => a + b, 0) / known.length }];
  });
}
