import type { SportMatch } from "@/domain/matches";
import type { PickMarket, PickMarketStatus, PickOutcome } from "@/domain/predictions";
import { matchById } from "@/mocks/matches";

import { drawColor, noColor, yesColor } from "./outcome-colors";

/**
 * Coin picks for the matches around the demo's today, yesterday to tomorrow:
 * who wins, and one question that is quick to answer. The chances are made up
 * for the demo and never a live odds feed. A finished match is settled from its
 * own score, so a pick cannot disagree with the result above it.
 */
type MarketInput = Omit<PickMarket, "resolved" | "priceHistory"> & Required<Pick<PickMarket, "type" | "leagueId" | "volumeOz" | "closesAt">>;

type Question = {
  key: string;
  text: string;
  outcomes: (match: SportMatch, names: [string, string]) => PickOutcome[];
  /** The outcome that came in, read off a finished match. */
  winner?: (match: SportMatch) => string;
};

type Row = {
  match: string;
  /** Home, draw, away; or home, away. Left out where the catalog already has the market. */
  win?: number[];
  /** What the two sides are called on a button. */
  names: [string, string];
  also?: Question;
};

const goals = (match: SportMatch): [number, number] => [Number(match.homeScore), Number(match.awayScore)];
/** Runs of the side that batted first: the one with no target beside its score. */
const firstInnings = (match: SportMatch) => Number.parseInt(String([match.homeScore, match.awayScore].find((score) => !/target/.test(String(score)))), 10);

const pair = (yes: [string, string], no: [string, string], chance: number): PickOutcome[] => [
  { id: yes[0], label: yes[1], probabilityPercent: chance, color: yesColor },
  { id: no[0], label: no[1], probabilityPercent: 100 - chance, color: noColor },
];
const yesNo = (key: string, text: string, chance: number, came?: (match: SportMatch) => boolean): Question => ({
  key, text, outcomes: () => pair(["yes", "Yes"], ["no", "No"], chance), winner: came && ((match) => (came(match) ? "yes" : "no")),
});
const over = (text: string, line: number, chance: number, total?: (match: SportMatch) => number): Question => ({
  key: "total", text, outcomes: () => pair(["over", "Over"], ["under", "Under"], chance), winner: total && ((match) => (total(match) > line ? "over" : "under")),
});

const bothScore = (chance: number) => yesNo("both_score", "Both teams score?", chance, (match) => goals(match).every((count) => count > 0));
const totalOver = (line: number, unit: string, chance: number) => over(`Over ${line} ${unit}?`, line, chance, (match) => goals(match)[0] + goals(match)[1]);
const firstInningsOver = (line: number, chance: number) => over(`First innings over ${line}?`, line, chance, firstInnings);
const nextGoal = (home: number): Question => ({ key: "next_goal", text: "Which side scores the next goal?", outcomes: (match, names) => sides(match, names, [home, 100 - home]) });

const idOf = (shortName: string) => shortName.toLowerCase();

function sides(match: SportMatch, names: [string, string], chances: number[]): PickOutcome[] {
  const [home, away] = [chances[0], chances[chances.length - 1]];
  return [
    { id: idOf(match.home.shortName), label: names[0], probabilityPercent: home, color: match.home.color },
    ...(chances.length === 3 ? [{ id: "draw", label: "Draw", probabilityPercent: chances[1], color: drawColor }] : []),
    { id: idOf(match.away.shortName), label: names[1], probabilityPercent: away, color: match.away.color },
  ];
}

const rows: Row[] = [
  // Football
  { match: "mls_phi_rbny", names: ["Philadelphia", "Red Bull NY"], also: totalOver(2.5, "goals", 54) },
  { match: "mls_ne_tor", names: ["New England", "Toronto"], also: bothScore(55) },
  { match: "mls_mia_chi", names: ["Miami", "Chicago"], also: totalOver(2.5, "goals", 63) },
  { match: "mls_clb_nyc", names: ["Columbus", "NYCFC"], also: bothScore(58) },
  { match: "401879213", win: [34, 26, 40], names: ["Chelsea", "Liverpool"], also: bothScore(61) },
  { match: "fifa_fra_eng_result", win: [45, 27, 28], names: ["France", "England"], also: totalOver(2.5, "goals", 52) },
  { match: "401879318", win: [24, 25, 51], names: ["Fulham", "Chelsea"], also: bothScore(56) },
  { match: "401878753", win: [11, 23, 66], names: ["Arsenal", "Man City"], also: nextGoal(52) },
  { match: "epl_mu_ars_today", win: [18, 25, 57], names: ["Man United", "Arsenal"], also: bothScore(49) },
  { match: "401879209", win: [21, 26, 53], names: ["Tottenham", "Arsenal"], also: totalOver(2.5, "goals", 51) },
  { match: "epl_tot_avl", win: [35, 28, 37], names: ["Tottenham", "Aston Villa"], also: bothScore(57) },
  { match: "epl_liv_mci", names: ["Liverpool", "Man City"], also: bothScore(62) },
  { match: "epl_mu_ars", win: [19, 26, 55], names: ["Man United", "Arsenal"], also: totalOver(2.5, "goals", 48) },
  // Basketball
  { match: "401909452", win: [41, 59], names: ["Pistons", "Celtics"], also: totalOver(215.5, "points", 50) },
  { match: "wnba_phx_dal_result", win: [47, 53], names: ["Mercury", "Wings"], also: totalOver(170.5, "points", 51) },
  { match: "401909453", win: [27, 73], names: ["Blazers", "Grizzlies"], also: totalOver(181.5, "points", 46) },
  { match: "wnba_nyl_lva", names: ["Liberty", "Aces"], also: totalOver(160.5, "points", 47) },
  { match: "nba_lal_gsw", names: ["Lakers", "Warriors"], also: totalOver(228.5, "points", 49) },
  { match: "401937101", win: [56, 44], names: ["Thunder", "Lakers"], also: totalOver(226.5, "points", 47) },
  { match: "wnba_demo_dal_phx", win: [52, 48], names: ["Wings", "Mercury"], also: totalOver(168.5, "points", 53) },
  // Cricket
  { match: "t20i_ind_pak", win: [64, 36], names: ["India", "Pakistan"] },
  { match: "1557461", win: [52, 48], names: ["Abu Dhabi", "Gulf Giants"], also: firstInningsOver(170.5, 49) },
  { match: "1557460", win: [28, 72], names: ["Sharjah", "Vipers"], also: yesNo("raza_fifty", "Raza to make fifty?", 38) },
  { match: "1496576", win: [24, 76], names: ["Mumbai", "Chennai"] },
  { match: "1557462", win: [63, 37], names: ["MI Emirates", "Sharjah"], also: firstInningsOver(162.5, 52) },
  { match: "ipl_rcb_rr", win: [56, 44], names: ["Bengaluru", "Rajasthan"], also: firstInningsOver(178.5, 51) },
  // Tennis
  { match: "atp_alc_djo_result", win: [66, 34], names: ["Alcaraz", "Djokovic"], also: totalOver(3.5, "sets", 57) },
  { match: "atp_alc_sin", names: ["Alcaraz", "Sinner"], also: totalOver(3.5, "sets", 64) },
  { match: "wta_swi_gau", names: ["Swiatek", "Gauff"], also: yesNo("tie_break", "Tie-break in the last set?", 18) },
  { match: "atp_sin_djo", win: [53, 47], names: ["Alcaraz", "Sinner"], also: totalOver(3.5, "sets", 61) },
];

/** A race has a field, not two sides. */
const grids: Array<{ match: string; key: string; text: string; drivers: Array<[string, string, number, string]>; also: Question }> = [
  { match: "f1_dutch_practice", key: "fastest", text: "Who tops practice?", drivers: [["antonelli", "Antonelli", 41, "#27f4d2"], ["norris", "Norris", 26, "#ff8000"], ["russell", "Russell", 20, "#27f4d2"], ["hamilton", "Hamilton", 13, "#e8002d"]], also: yesNo("red_flag", "A red flag today?", 24) },
  { match: "600057451", key: "winner", text: "Who wins in Abu Dhabi?", drivers: [["antonelli", "Antonelli", 35, "#27f4d2"], ["verstappen", "Verstappen", 29, "#3671c6"], ["norris", "Norris", 20, "#ff8000"], ["russell", "Russell", 16, "#27f4d2"]], also: yesNo("safety_car", "A safety car?", 58) },
];

const statusOf: Record<SportMatch["status"], PickMarketStatus> = { scheduled: "upcoming", live: "live", finished: "settled" };

function hash(text: string): number {
  let value = 7;
  for (const letter of text) value = (value * 31 + letter.charCodeAt(0)) % 9973;
  return value;
}

/** How far the price has moved, the same on every render: what one side gains the other gives up. */
function moved(id: string, outcomes: PickOutcome[]): PickOutcome[] {
  // In fours, so the price history adds up to 100 at every point.
  const step = (hash(id) % 3 ? 4 : 8) * (hash(id) % 2 ? 1 : -1);
  return outcomes.map((outcome, index) => ({ ...outcome, delta: index === 0 ? step : index === outcomes.length - 1 ? -step : 0 }));
}

function market(match: SportMatch, key: string, question: string, type: "match" | "event", outcomes: PickOutcome[], names: [string, string] | null, winner?: string): MarketInput {
  const id = `${match.id}_${key}`, status = statusOf[match.status], live = status === "live";
  const kickoff = Date.parse(match.kickoff);
  // A match market names both sides in its question; the others carry the score beside theirs once there is one.
  const score = (value: SportMatch["homeScore"]) => (value == null || match.sport === "motorsport" ? undefined : String(value).split(" ")[0]);
  const beside = type === "event" && names && match.homeScore != null ? { homeLabel: match.home.shortName, awayLabel: match.away.shortName, homeScore: score(match.homeScore), awayScore: score(match.awayScore) } : {};
  return {
    id, sport: match.sport, leagueId: match.leagueId, leagueLabel: match.leagueLabel, question, type, status, outcomes: moved(id, outcomes),
    volumeOz: Math.round((match.volumeOz * (type === "match" ? 0.5 : 0.2)) / 100) * 100,
    closesAt: new Date(kickoff + (live ? 2 * 3_600_000 : 0)).toISOString(),
    matchId: match.id, contextTitle: names ? names.join(" vs ") : match.home.name, ...beside,
    liveLabel: live ? (match.sport === "football" && match.liveMinute ? `${match.liveMinute}'` : "LIVE") : undefined,
    ...(status === "settled" ? { resolvedOutcomeId: winner, resultNote: match.resultLine } : {}),
  };
}

function required(id: string): SportMatch {
  const match = matchById(id);
  if (!match) throw new Error(`Picks for a match that is not in the catalog: ${id}`);
  return match;
}

/** In every sport here the higher score won, a finished chase included. */
function winnerOf(match: SportMatch): string {
  const [home, away] = [match.homeScore, match.awayScore].map((score) => Number.parseInt(String(score), 10));
  return home === away ? "draw" : idOf((home > away ? match.home : match.away).shortName);
}

export const matchDayMarkets: MarketInput[] = [
  ...rows.flatMap(({ match: id, win, names, also }) => {
    const match = required(id);
    return [
      ...(win ? [market(match, "result", `${names[0]} vs ${names[1]} result`, "match", sides(match, names, win), names, winnerOf(match))] : []),
      ...(also ? [market(match, also.key, also.text, "event", also.outcomes(match, names), names, match.status === "finished" ? also.winner?.(match) : undefined)] : []),
    ];
  }),
  ...grids.flatMap(({ match: id, key, text, drivers, also }) => {
    const match = required(id);
    return [
      market(match, key, text, "match", drivers.map(([driver, label, probabilityPercent, color]) => ({ id: driver, label, probabilityPercent, color })), null),
      market(match, also.key, also.text, "event", also.outcomes(match, ["", ""]), null),
    ];
  }),
];
