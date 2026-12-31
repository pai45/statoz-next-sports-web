import type { Sport } from "@/domain/sports";

/** The handful of roles a fan filters by, whatever detail the source gives. */
export function roleGroup(sport: Sport, role?: string): string | undefined {
  if (!role) return undefined;
  if (sport === "football") {
    return /goalkeeper/i.test(role) ? "Goalkeeper" : /back|defender/i.test(role) && !/midfield/i.test(role) ? "Defender"
      : /midfield/i.test(role) ? "Midfielder" : /forward|striker|winger/i.test(role) ? "Forward" : undefined;
  }
  if (sport === "cricket") {
    return /keeper/i.test(role) ? "Wicketkeeper" : /all-?rounder/i.test(role) ? "All-rounder" : /bowler/i.test(role) ? "Bowler" : /batter/i.test(role) ? "Batter" : undefined;
  }
  return role;
}

type Stats = Record<string, string>;
const groups: Partial<Record<Sport, [title: string, keys: string[], shownWhen?: string[]][]>> = {
  football: [
    ["Goalkeeping", ["Saves", "Save %", "Clean sheets", "Conceded", "Big chance saves", "Crosses claimed", "Punches", "Shots faced"], ["Saves"]],
    ["Shooting", ["Goals", "Expected goals", "xG on target", "Shots", "On target", "Shots on target %", "Headed goals", "Penalty goals", "Big chances missed", "Offsides"]],
    ["Creating", ["Assists", "Chances created", "Big chances created", "Touches in box", "Crosses"]],
    ["Passing", ["Passes completed", "Pass %", "Long balls", "Long balls %"]],
    ["On the ball", ["Touches", "Progressive carries", "Duels won", "Duels won %", "Fouls won"]],
    ["Defending", ["Tackles", "Interceptions", "Clearances", "Recoveries"]],
    ["Discipline", ["Fouls", "Yellow cards", "Red cards"]],
    ["Playing time", ["Appearances", "Starts", "Sub ins", "Minutes"]],
  ],
  cricket: [
    ["Batting", ["Runs", "Batting average", "Strike rate", "Highest score", "Balls faced", "Fours", "Sixes", "50+ scores", "Hundreds", "Not outs"], ["Balls faced", "Runs"]],
    ["Bowling", ["Wickets", "Bowling average", "Economy", "Best bowling", "Five-wicket hauls", "Overs", "Balls bowled", "Dot balls", "Dot ball %", "Maidens", "Conceded"], ["Balls bowled", "Wickets"]],
    ["Fielding", ["Catches", "Stumpings"]],
    ["Played", ["Matches", "Innings"], ["Matches"]],
  ],
  basketball: [
    ["Scoring", ["Points / game", "Threes / game", "FG %", "3PT %", "FT %", "True shooting %"]],
    ["Creating", ["Assists / game", "Turnovers / game", "Assists per turnover"]],
    ["Rebounds and defence", ["Rebounds / game", "Offensive rebounds / game", "Steals / game", "Blocks / game"]],
    ["Impact", ["Plus / minus", "Double doubles", "Triple doubles"]],
    ["Playing time", ["Games", "Starts", "Minutes / game"]],
  ],
  motorsport: [
    ["Championship", ["Points", "Rank", "Races", "Best weekend"]],
    ["Race day", ["Wins", "Podiums", "Points finishes", "Average finish"]],
    ["Qualifying", ["Poles", "Average qualifying"]],
  ],
};

/** Season stats under headings, leaving out a discipline the player never took part in. */
export function statGroups(sport: Sport, stats: Stats): { title: string; stats: [string, string][] }[] {
  const plan = groups[sport];
  if (!plan) return Object.keys(stats).length ? [{ title: "Season", stats: Object.entries(stats) }] : [];
  return plan.flatMap(([title, keys, shownWhen]) => {
    if (shownWhen && !shownWhen.some(key => Number(stats[key]))) return [];
    // ESPN sends a constant zero for these two when it has no figure.
    const rows = keys.filter(key => stats[key] !== undefined && !(["Stumpings", "Shots faced", "Sub ins", "Punches"].includes(key) && stats[key] === "0")).map(key => [key, stats[key]] as [string, string]);
    return rows.some(([, value]) => Number(value)) ? [{ title, stats: rows }] : [];
  });
}

/** False for a batter's bowling or an outfielder's goalkeeping: those zeros are not figures. */
export function takesPart(sport: Sport, title: string, stats: Stats) {
  const shownWhen = groups[sport]?.find(group => group[0] === title)?.[2];
  return !shownWhen || shownWhen.some(key => Number(stats[key]) > 0);
}

const preferred: Partial<Record<Sport, (group?: string, whole?: boolean) => string[]>> = {
  football: group => group === "Goalkeeper" ? ["Clean sheets", "Saves", "Save %", "Conceded", "Appearances", "Minutes"]
    : group === "Defender" ? ["Appearances", "Goals", "Assists", "Minutes", "Clean sheets", "Tackles"]
    : ["Goals", "Assists", "Appearances", "Minutes", "Shots", "Chances created"],
  // An international or domestic record is judged on averages; an IPL season, which has no match count, on scoring speed.
  cricket: (group, whole) => whole ? group === "Bowler" ? ["Wickets", "Bowling average", "Economy", "Best bowling", "Five-wicket hauls", "Matches"]
    : group === "All-rounder" ? ["Runs", "Batting average", "Wickets", "Bowling average", "Highest score", "Best bowling"]
    : ["Runs", "Batting average", "Strike rate", "Highest score", "Hundreds", "50+ scores", "Matches"]
    : group === "Bowler" ? ["Wickets", "Economy", "Bowling average", "Best bowling", "Overs", "Dot ball %"]
    : group === "All-rounder" ? ["Runs", "Strike rate", "Wickets", "Economy", "Highest score", "Best bowling"]
    : ["Runs", "Strike rate", "Batting average", "Highest score", "50+ scores", "Sixes"],
  basketball: () => ["Points / game", "Rebounds / game", "Assists / game", "Minutes / game", "FG %", "3PT %"],
  motorsport: () => ["Points", "Wins", "Podiums", "Poles", "Points finishes", "Average finish"],
};

/** The three or six numbers that sum the season up for this kind of player. */
export function headlineStats(sport: Sport, role: string | undefined, stats: Stats): [string, string][] {
  const keys = preferred[sport]?.(roleGroup(sport, role), stats.Matches !== undefined) ?? Object.keys(stats);
  const known = keys.filter(key => stats[key] !== undefined);
  const lead = known.slice(0, 3), rest = known.slice(3).filter(key => sport === "motorsport" || Number(stats[key]) !== 0);
  return [...lead, ...(rest.length >= 3 ? rest.slice(0, 3) : [])].map(key => [key, stats[key]]);
}

const tileNames: Record<string, string> = { Appearances: "Matches", Starts: "Started", Races: "Races" };
/** What the season card shows: for a footballer goals to cards, for the rest the numbers they are judged on. */
export function seasonTiles(sport: Sport, role: string | undefined, stats: Stats): { stat: string; label: string; value: string }[] {
  const tile = ([stat, value]: [string, string]) => ({ stat, label: tileNames[stat] ?? stat, value });
  if (sport !== "football") return headlineStats(sport, role, stats).map(tile);
  const keys = roleGroup(sport, role) === "Goalkeeper" ? ["Clean sheets", "Saves", "Starts", "Appearances", "Minutes", "Save %", "Conceded", "Yellow cards", "Red cards"]
    : ["Goals", "Assists", "Starts", "Appearances", "Minutes", "Shots", "Yellow cards", "Red cards"];
  return keys.filter(key => stats[key] !== undefined).slice(0, 8).map(key => tile([key, stats[key]]));
}

/** The one number worth a list row. A zero says nothing, so it falls through to the next. */
export function headlineStat(sport: Sport, role: string | undefined, stats: Stats): [string, string] | undefined {
  const group = roleGroup(sport, role);
  const order = sport === "football" ? (group === "Goalkeeper" ? ["Saves", "Appearances"] : ["Goals", "Assists", "Appearances"])
    : sport === "cricket" ? (group === "Bowler" ? ["Wickets", "Runs", "Innings"] : ["Runs", "Wickets", "Innings"])
    : Object.keys(stats).slice(0, 1);
  const key = order.find(name => Number(stats[name]) > 0) ?? (sport === "tennis" || sport === "motorsport" ? order[0] : undefined);
  return key && stats[key] !== undefined ? [key, stats[key]] : undefined;
}

export const lowerIsBetter = new Set(["Conceded", "Shots faced", "Economy", "Bowling average", "Fouls", "Yellow cards", "Red cards", "Offsides", "Rank", "Big chances missed", "Turnovers / game", "Average finish", "Average qualifying"]);
/** Amounts of cricket or football played: more is not better, so nobody leads them. */
const neutral = new Set(["Appearances", "Starts", "Sub ins", "Minutes", "Games", "Minutes / game", "Matches", "Innings", "Races", "Balls faced", "Balls bowled", "Overs", "Not outs", "Shots faced"]);
/** Which side of a comparison leads: -1 left, 1 right, 0 level or not comparable. */
export function leadingSide(key: string, left?: string, right?: string): -1 | 0 | 1 {
  const [a, b] = [Number(left), Number(right)];
  if (left === undefined || right === undefined || Number.isNaN(a) || Number.isNaN(b) || a === b || neutral.has(key)) return 0;
  return (a > b) !== lowerIsBetter.has(key) ? -1 : 1;
}

export function ordinal(n: number) {
  const tail = n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th";
  return n + tail;
}

/** "1520" as "1,520". Shorter numbers, rates and years with a dash stay as they are. */
export const thousands = (value: string) => /^\d{4,}$/.test(value) ? Number(value).toLocaleString("en-US") : value;

/** Turns ESPN's feet, inches and pounds into the units most fans here use. */
export function metric(label: string, value: string) {
  const height = label === "Height" && value.match(/^(\d+)'\s*(\d+)?/);
  if (height) return `${Math.round((Number(height[1]) * 12 + Number(height[2] ?? 0)) * 2.54)} cm`;
  const weight = label === "Weight" && value.match(/^(\d+(?:\.\d+)?)\s*lbs/);
  return weight ? `${Math.round(Number(weight[1]) * .45359237)} kg` : value;
}

const givenNames = new Set(["Khan", "Azam", "Ali", "Ahmad", "Ahmed", "Singh", "Kumar", "Patel", "Ayub"]);
/** What fans call a player: usually the surname, though nobody says "Azam" for Babar Azam. */
export function callName(sport: Sport, name: string) {
  const [first, ...rest] = name.split(" ");
  return !rest.length || (sport === "cricket" && givenNames.has(rest.at(-1)!)) ? first : rest.join(" ");
}
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-05-31" as "31 May", with the year when asked for. */
export function shortDate(iso: string, year = false) {
  const [y, m, d] = iso.split("-").map(Number);
  return m ? `${d} ${months[m - 1]}${year ? " " + y : ""}` : iso;
}
/** "1 goal", "2 goals": the word that goes with a figure. */
export function counted(value: string, stat: string) {
  return value === "1" ? stat.replace(/^(\w+)s\b/, "$1") : stat;
}
export function ageOn(born: string | undefined, today: Date) {
  const [y, m, d] = (born ?? "").split("-").map(Number);
  if (!d) return undefined;
  return today.getFullYear() - y - (today.getMonth() + 1 < m || (today.getMonth() + 1 === m && today.getDate() < d) ? 1 : 0);
}
