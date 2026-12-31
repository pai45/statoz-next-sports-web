import type { Sport } from "@/domain/sports";
import { competitionNames, cricketScopes, longForm } from "./competitions";
import type { Player } from "./index";
import { lowerIsBetter, roleGroup } from "./stats";

/** Where one figure sits among a player's peers, 0 when there is nothing to place. `share` is the percentage of them it beats. */
export type Standing = { place: number; of: number; share: number };
export type PlayerStandings = {
  /** "Premier League forwards" */
  peers: string;
  total: Record<string, Standing>;
  /** The same figures per 90 minutes, football only. */
  rate?: Record<string, Standing>;
  /** The six figures that describe this kind of player. */
  shape: { stat: string; share: number }[];
};

/** Counts that grow with time on the pitch, so they can be read per 90 minutes. */
const perNinety = new Set([
  "Goals", "Expected goals", "xG on target", "Shots", "On target", "Headed goals", "Penalty goals", "Big chances missed", "Offsides", "Assists", "Chances created", "Big chances created", "Touches in box", "Crosses",
  "Passes completed", "Long balls", "Touches", "Progressive carries", "Duels won", "Fouls won", "Tackles", "Interceptions", "Clearances", "Recoveries", "Fouls", "Saves", "Conceded",
  "Big chance saves", "Crosses claimed", "Punches",
]);
/** A season count per 90 minutes, or undefined for stats that are already a rate. */
export function ratePer90(stat: string, stats: Record<string, string>): number | undefined {
  const minutes = Number(stats.Minutes);
  return perNinety.has(stat) && minutes ? Number(stats[stat]) * 90 / minutes : undefined;
}

const shapes: Record<string, string[]> = {
  "football/Goalkeeper": ["Save %", "Clean sheets", "Conceded", "Crosses claimed", "Pass %", "Long balls %"],
  "football/Defender": ["Clearances", "Interceptions", "Tackles", "Duels won %", "Pass %", "Progressive carries"],
  "football/Midfielder": ["Goals", "Chances created", "Passes completed", "Progressive carries", "Recoveries", "Duels won"],
  "football/Forward": ["Goals", "Shots", "Touches in box", "Chances created", "Progressive carries", "Duels won"],
  "cricket/bat": ["Runs", "Batting average", "Strike rate", "Sixes", "Fours", "50+ scores"],
  "cricket/long/bat": ["Runs", "Batting average", "Hundreds", "50+ scores", "Strike rate", "Fours"],
  "cricket/long/bowl": ["Wickets", "Bowling average", "Economy", "Overs", "Maidens", "Dot ball %"],
  "cricket/long/All-rounder": ["Runs", "Batting average", "50+ scores", "Wickets", "Bowling average", "Economy"],
  "cricket/bowl": ["Wickets", "Economy", "Bowling average", "Dot ball %", "Overs", "Catches"],
  "cricket/All-rounder": ["Runs", "Strike rate", "Sixes", "Wickets", "Economy", "Dot ball %"],
  basketball: ["Points / game", "Assists / game", "Rebounds / game", "Steals / game", "Blocks / game", "True shooting %"],
  motorsport: ["Points", "Wins", "Podiums", "Points finishes", "Average finish", "Average qualifying"],
};
const batting = new Set(["Runs", "Batting average", "Strike rate", "Highest score", "Balls faced", "Fours", "Sixes", "50+ scores", "Hundreds", "Not outs"]);
const bowling = new Set(["Wickets", "Bowling average", "Economy", "Best bowling", "Overs", "Balls bowled", "Dot balls", "Dot ball %", "Maidens", "Conceded", "Five-wicket hauls"]);
const unranked = new Set(["Highest score", "Best bowling", "Shots faced", "Rank", "Best weekend", "Sub ins", "Balls faced", "Balls bowled", "Not outs", "Stumpings", "Races", "Matches", "Innings", "Appearances", "Starts", "Minutes", "Games", "Minutes / game", "Fouls", "Offsides", "Yellow cards", "Red cards"]);
const leaguePeers: Record<string, string> = Object.fromEntries(["epl", "laliga", "mls", "nba", "f1", ...cricketScopes].map(key => [key, competitionNames[key]]));

type Pool = { peers: string; members: Player[] };
/** Balls faced and balls bowled before a cricketer's averages count. */
export type Enough = [faced: number, bowled: number];
/** Enough of a season to be compared: a quarter of the longest one for football, half the games for the NBA. */
function qualified(sport: Sport, list: Player[], discipline: "bat" | "bowl" | undefined, [faced, bowled]: Enough) {
  const most = (key: string) => Math.max(0, ...list.map(p => Number(p.stats[key]) || 0));
  if (sport === "football") return list.filter(p => Number(p.stats.Minutes) >= most("Minutes") / 4);
  if (sport === "basketball") return list.filter(p => Number(p.stats.Games) >= most("Games") / 2);
  if (sport === "cricket") return list.filter(p => discipline === "bat" ? Number(p.stats["Balls faced"]) >= faced : discipline === "bowl" ? Number(p.stats["Balls bowled"]) >= bowled : true);
  return list.filter(p => Number(p.stats.Races));
}
function rank(stat: string, value: number, values: number[]): Standing {
  const better = lowerIsBetter.has(stat) ? (v: number) => v < value : (v: number) => v > value;
  const place = values.filter(better).length + 1;
  const beaten = values.filter(lowerIsBetter.has(stat) ? v => v > value : v => v < value).length;
  return { place, of: values.length, share: values.length < 2 ? 100 : Math.round(100 * beaten / (values.length - 1)) };
}

/** Compares players of one league with each other. Lists are kept, so a whole league costs one pass. */
export function createStandings(players: Player[], enough: Enough = [80, 96]) {
  const pools = new Map<string, Pool>();
  function pool(p: Player, discipline?: "bat" | "bowl"): Pool | undefined {
    const league = p.teams[0].league, name = leaguePeers[league];
    if (!name || !p.season) return undefined;
    const group = p.sport === "football" || p.sport === "basketball" ? roleGroup(p.sport, p.role) : undefined;
    const key = [league, group, discipline].join("/");
    let found = pools.get(key);
    if (!found) {
      const all = players.filter(o => o.sport === p.sport && o.teams[0].league === league && o.season === p.season);
      const members = qualified(p.sport, all, discipline, enough).filter(o => !group || roleGroup(o.sport, o.role) === group);
      const kind = p.sport === "motorsport" ? "drivers" : discipline === "bat" ? "batters" : discipline === "bowl" ? "bowlers" : group ? group.toLowerCase() + "s" : "players";
      found = { peers: `${name} ${kind}`, members };
      pools.set(key, found);
    }
    return found;
  }
  function poolFor(p: Player, stat: string) {
    return p.sport !== "cricket" ? pool(p) : pool(p, batting.has(stat) ? "bat" : bowling.has(stat) ? "bowl" : undefined);
  }
  function shapeKeys(p: Player) {
    const group = roleGroup(p.sport, p.role);
    if (p.sport === "football") return shapes["football/" + group];
    if (p.sport === "cricket") return shapes["cricket/" + (longForm.has(p.teams[0].league) ? "long/" : "") + (group === "All-rounder" ? group : group === "Bowler" ? "bowl" : "bat")];
    return shapes[p.sport];
  }

  function standings(p: Player): PlayerStandings | undefined {
    const total: Record<string, Standing> = {}, rate: Record<string, Standing> = {};
    for (const [stat, value] of Object.entries(p.stats)) {
      if (unranked.has(stat) || Number.isNaN(Number(value))) continue;
      // Being level with everyone else who has none is not a place.
      const none = !Number(value) && !lowerIsBetter.has(stat);
      const peers = poolFor(p, stat)?.members;
      if (!peers?.includes(p) || peers.length < 10) continue;
      // A centre who hits his only three is not the best shooter in the league.
      const shoots = (o: Player) => stat !== "3PT %" || Number(o.stats["Threes / game"]) >= 1;
      if (!shoots(p)) continue;
      const known = peers.filter(o => shoots(o) && o.stats[stat] !== undefined && !Number.isNaN(Number(o.stats[stat])));
      total[stat] = { ...rank(stat, Number(value), known.map(o => Number(o.stats[stat]))), ...(none ? { place: 0 } : {}) };
      const own = p.sport === "football" ? ratePer90(stat, p.stats) : undefined;
      if (own !== undefined) rate[stat] = { ...rank(stat, own, known.map(o => ratePer90(stat, o.stats)!)), ...(none ? { place: 0 } : {}) };
    }
    if (!Object.keys(total).length) return undefined;
    const keys = shapeKeys(p) ?? [];
    const shape = keys.flatMap(stat => {
      const standing = rate[stat] ?? total[stat];
      return standing ? [{ stat, share: standing.share }] : [];
    });
    return { peers: poolFor(p, keys[0] ?? "")?.peers ?? "", total, ...(p.sport === "football" ? { rate } : {}), shape: shape.length >= 5 ? shape : [] };
  }

  const cache = new Map<Player, PlayerStandings | undefined>();
  const of = (p: Player) => {
    if (!cache.has(p)) cache.set(p, standings(p));
    return cache.get(p);
  };
  /** The players whose six figures sit closest to this one's. */
  function similar(p: Player, count = 4): Player[] {
    const own = of(p)?.shape;
    if (!own?.length) return [];
    const group = roleGroup(p.sport, p.role);
    return (poolFor(p, own[0].stat)?.members ?? []).filter(o => o !== p && roleGroup(o.sport, o.role) === group).flatMap(o => {
      const theirs = of(o)?.shape;
      if (theirs?.length !== own.length) return [];
      return [{ o, gap: own.reduce((sum, axis, i) => sum + (axis.share - theirs[i].share) ** 2, 0) }];
    }).sort((a, b) => a.gap - b.gap).slice(0, count).map(({ o }) => o);
  }
  return { of, similar };
}
