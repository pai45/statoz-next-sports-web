import { colors, liftForContrast } from "@statoz/design-system/web";
import type { SportMatch } from "@/domain/matches";
import { leadingOutcome, pickCardResult, type PickMarket, type PickOutcome, type PickPosition, type PickPricePoint } from "@/domain/predictions";
import { readableOnDark } from "@/features/matches/components/football-momentum-chart";
import { clock24, type ClockFormat } from "@/features/matches/clock-format";
import { hasMarketOutcomeMark } from "@/features/matches/components/market-outcome-mark";
import { editorialPercentageInk } from "@/features/matches/editorial-accent";
import { isDrawOutcome, teamForMarketOutcome } from "@/features/matches/market-team";
import { apart, farEnough, kitColors, sideColors, type Kit } from "@/features/matches/match-page/colors";
import type { PageColors } from "@/features/matches/match-page/match-page";
import { pickAbout, pickTitle } from "@/features/matches/pick-titles";
import { shortTeamName } from "@/features/matches/short-names";
import { matchById } from "@/mocks/matches/catalog";
import { drawColor, noColor, yesColor } from "@/mocks/picks/outcome-colors";

/** Home, draw, away: the way the score reads. */
export function answersInOrder(market: PickMarket): PickOutcome[] {
  const draw = market.outcomes.filter((outcome) => isDrawOutcome(market, outcome));
  const sides = market.outcomes.filter((outcome) => !draw.includes(outcome));
  return draw.length && sides.length === 2 ? [sides[0], ...draw, sides[1]] : market.outcomes;
}

const plainWords = (text: string) => ` ${text.toLowerCase().replaceAll("ø", "o").normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, " ").trim()}`;

/** Everybody whose name or letters have a word that starts so: "gsw", "golden st" and "warriors" all find one team, "perez" finds Pérez. Failing that, one with it inside: "wolves". */
export function findAnswers(market: PickMarket, query: string): PickOutcome[] {
  const asked = plainWords(query);
  const named = market.outcomes.map((outcome) => ({ outcome, words: plainWords([outcome.label, answerName(market, outcome), teamForMarketOutcome(market, outcome)?.shortName ?? outcome.id].join(" ")) }));
  const starts = asked.trim() ? named.filter(({ words }) => words.includes(asked)) : [];
  return (starts.length || asked.length < 4 ? starts : named.filter(({ words }) => words.includes(asked.trim()))).map(({ outcome }) => outcome);
}

/** The one you backed, or else the favourite. */
export function initialOutcome(market: PickMarket, positions: PickPosition[]): PickOutcome {
  return market.outcomes.find((outcome) => outcome.id === positions[0]?.outcomeId) ?? leadingOutcome(market);
}

/** What a pick that is over pays back, claimed or not. */
export const paidBack = (market: PickMarket, position: PickPosition): number => pickCardResult(market, position).payout;

/** An answer by the name it is known by: Man City, Max Verstappen, Over. */
export function answerName(market: PickMarket, outcome: PickOutcome): string {
  const team = teamForMarketOutcome(market, outcome);
  return team ? [shortTeamName(market.sport, team), outcome.label].sort((a, b) => a.length - b.length)[0] : outcome.label;
}

/** What is asked, as its card puts it: in words, or else the race or the season. Two crests and their chances already ask who wins, so there it is nothing. */
export function pickHeading(market: PickMarket): string | null {
  const crests = market.type !== "future" && market.outcomes.some((outcome) => hasMarketOutcomeMark(market, outcome));
  return pickTitle(market) ?? (crests ? null : pickAbout(market).text);
}

/** What it is on, for where no crests stand beside it: Liverpool v Man City, or else its race, season or league. */
export function pickSubject(market: PickMarket): string {
  const sides = market.type === "future" ? [] : market.outcomes.filter((outcome) => teamForMarketOutcome(market, outcome));
  return sides.length === 2 ? sides.map((outcome) => answerName(market, outcome)).join(" v ") : pickAbout(market).text;
}

/** The match a pick rides on. A pick still open on a match that is over is about their next one. */
export function matchOf(market: PickMarket): SportMatch | undefined {
  const match = market.matchId ? matchById(market.matchId) : undefined;
  return match && !(market.status === "upcoming" && match.status === "finished") ? match : undefined;
}

/** The score it rides on, once there is one. "159/7 (20 ov)" is 159/7. */
export function scoreOf(market: PickMarket, match = matchOf(market)): [string, string] | null {
  if (market.type === "future" || market.sport === "motorsport" || market.status === "upcoming" || match?.status === "scheduled") return null;
  const home = match?.homeScore ?? market.homeScore, away = match?.awayScore ?? market.awayScore;
  if (home == null || away == null || home === "" || away === "") return null;
  const short = (score: string | number) => String(score).replace(/\s*\(.*$/, "");
  return [short(home), short(away)];
}

/** An answer's own colour, bright enough to stand on the dark. */
export const outcomeFill = (outcome: PickOutcome) => liftForContrast(outcome.color ?? colors.accent.cyan, { against: colors.fixture.base });
/** The figures on it are large and heavy, so white still reads on a bright red. */
export const outcomeInk = (fill: string) => editorialPercentageInk(fill, 0.25);

const statoz: PageColors = { home: "#2878ff", away: "#9254ff", homeKit: "#2878ff", awayKit: "#9254ff" };
const noSide = [yesColor, noColor, drawColor];

/** The page wears the two sides' colours, as their match does. A yes or a no has none, so there it wears StatOz's own. */
export function pickPageColors(market: PickMarket, match = matchOf(market)): PageColors {
  if (match && match.sport !== "motorsport") return sideColors({ match });
  const kits: Kit[] = answersInOrder(market).filter(({ color }) => color && !noSide.includes(color)).map((outcome) => teamForMarketOutcome(market, outcome) ?? { color: outcome.color! });
  return kits.length > 1 ? sideColors({ match: { home: kits[0], away: kits[1] } }) : statoz;
}

/** For an answer whose own colours are taken: two drivers of one team, two reds. */
const spare = ["#c4ced4", "#ffb14a", "#b78bff", "#5ddfff"];
/** For the answer that backs neither side. */
const plain = ["#8c99ae", "#f4f7fb"];

/** A line for every side, no two alike, and for the draw the plain colour that is furthest from them. */
export function lineColors(market: PickMarket, answers = answersInOrder(market)): Record<string, string> {
  const taken: Record<string, string> = {};
  const room = (color: string) => Math.min(...Object.values(taken).map((other) => apart(color, other)));
  for (const outcome of answers.filter(({ color }) => color !== drawColor)) {
    const choices = [...kitColors({ color: outcome.color ?? "", secondaryColor: teamForMarketOutcome(market, outcome)?.secondaryColor }), ...spare].map(readableOnDark);
    taken[outcome.id] = choices.find((color) => room(color) >= farEnough) ?? choices[0];
  }
  const draw = plain.toSorted((a, b) => room(b) - room(a))[0];
  return Object.fromEntries(answers.map(({ id }) => [id, taken[id] ?? draw]));
}

export type HistoryRange = "All" | "Week" | "Day";

export function historyForRange(history: PickPricePoint[], range: HistoryRange): PickPricePoint[] {
  const ordered = history.filter((point) => Number.isFinite(Date.parse(point.at))).toSorted((a, b) => Date.parse(a.at) - Date.parse(b.at));
  if (range === "All" || ordered.length === 0) return ordered;
  const cutoff = Date.parse(ordered[ordered.length - 1].at) - (range === "Week" ? 7 : 1) * 86_400_000;
  return ordered.filter((point) => Date.parse(point.at) >= cutoff);
}

/** Only the ranges that change the picture. */
export function historyRanges(history: PickPricePoint[]): HistoryRange[] {
  const lengths = new Set<number>();
  const kept = (["Day", "Week", "All"] as const).filter((range) => {
    const { length } = historyForRange(history, range);
    return length > 1 && !lengths.has(length) && lengths.add(length);
  });
  return kept.reverse();
}

/** Close around the lines, so they use the height there is, but never so close that a small move looks like a leap. */
export function chartScale(values: number[]): { min: number; max: number } {
  const low = Math.min(...values), high = Math.max(...values), room = Math.max(4, (24 - (high - low)) / 2);
  return { min: Math.max(0, low - room), max: Math.min(100, high + room) };
}

/** Moves labels that would sit on each other apart, keeping their order and staying within 0 to 100. */
export function spaceLabels(places: number[], gap: number): number[] {
  const order = places.map((place, index) => ({ place, index })).sort((a, b) => a.place - b.place);
  // Balance the two directions so tied outcomes straddle their shared point.
  const result = new Array<number>(places.length);
  let lower = 0;
  for (const { index, place } of order) {
    result[index] = Math.max(lower, place);
    lower = result[index] + gap;
  }
  let upper = 100;
  for (let i = order.length - 1; i >= 0; i--) {
    const { index, place } = order[i];
    const above = Math.min(upper, place);
    const centered = (result[index] + above) / 2;
    result[index] = Math.max(i * gap, Math.min(centered, 100 - (order.length - 1 - i) * gap));
    upper = above - gap;
  }
  return result;
}

/** Explicit timezone keeps exported HTML and hydration identical. */
export function marketTimestamp(value: string | undefined, compact = false, timeZone = "Asia/Kolkata", clock: ClockFormat = clock24): string {
  if (!value || !Number.isFinite(Date.parse(value))) return "Not available";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone, day: "numeric", month: "short",
    ...(compact ? {} : { year: "numeric" as const }),
    ...clock,
    ...(compact ? {} : { timeZoneName: "short" as const }),
  }).format(new Date(value));
}
