import type { SportMatch } from "@/domain/matches";
import { isQuizSettleable, outcomeFor, positionIsFinal, quizMaxReward, type PickMarket, type PickPosition, type UserPrediction } from "@/domain/predictions";
import { sportOrder, type Sport } from "@/domain/sports";
import { isDrawOutcome, teamForMarketOutcome } from "@/features/matches/market-team";
import { yourMatch, yourQuiz, type CoinMark, type YourMatch, type YourQuiz } from "@/features/matches/match-page/your-match";
import { pickTitle } from "@/features/matches/pick-titles";
import { shortTeamName } from "@/features/matches/short-names";
import { answerName, matchOf, pickSubject, scoreOf } from "@/features/picks/market-detail-presentation";
import { matchById, quizMarkerFor, quizzesForMatch } from "@/mocks/matches";
import { pickMarketById } from "@/mocks/picks";

/*
 * What a player has predicted and picked, read from what they really played.
 * The history, its graph and the three counts on the profile all come from here.
 */

/** A match you predicted, whichever of its quizzes you entered. */
export type PlayedMatch = YourMatch & { match: SportMatch; /** Finished, and its answers are in. */ sealed: YourQuiz[]; /** The most it can pay. */ upTo: number; /** Coins won in its contest. */ prize: number };

const startedAt = ({ playedAt, kickoff }: SportMatch) => Date.parse(playedAt ?? kickoff);

/** Every match with an entry of yours on it, the latest first. */
export function playedMatches(predictions: Record<string, UserPrediction>): PlayedMatch[] {
  const entries = Object.values(predictions);
  return [...new Set(entries.map(({ matchId }) => matchId))].flatMap((id): PlayedMatch[] => {
    const match = matchById(id);
    if (!match || match.sport === "tennis") return [];
    const marker = quizMarkerFor(match);
    const quizzes = quizzesForMatch(match).flatMap((quiz) => {
      const entry = entries.find((one) => one.matchId === id && one.quizId === quiz.id);
      return entry ? [yourQuiz(match, quiz, entry, marker)] : [];
    });
    if (!quizzes.length) return [];
    return [{
      match, ...yourMatch(quizzes),
      sealed: quizzes.filter(({ state, quiz }) => state === "ready" && isQuizSettleable(quiz)),
      upTo: quizzes.reduce((sum, { quiz }) => sum + quizMaxReward(quiz), 0),
      prize: entries.filter((one) => one.matchId === id).reduce((sum, { contestPrizeOz }) => sum + contestPrizeOz, 0),
    }];
  }).sort((a, b) => startedAt(b.match) - startedAt(a.match));
}

/** Its result is known to you. */
export const isRevealed = ({ state }: PlayedMatch) => state === "settled";
export const marksOf = ({ quizzes }: PlayedMatch): CoinMark[] => quizzes.flatMap(({ answers }) => answers.map(({ mark }) => mark));
/** The day a match belongs to. */
export const dayOf = (match: SportMatch) => match.playedAt ?? match.kickoff;

/** One step of a line: where it stood after this, and what this was. */
export type Step = { id: string; value: number; label: string; result: string; tone?: "hit" | "miss"; at: string };

/** How many of your answers were right, in percent, after each match you have opened. */
export function answersRun(played: PlayedMatch[]): { steps: Step[]; right: number; of: number } {
  let right = 0, of = 0;
  const steps = played.filter((one) => isRevealed(one) && one.total > 0).reverse().map(({ match, good, total }): Step => {
    right += good;
    of += total;
    return { id: match.id, value: (100 * right) / of, label: matchName(match), result: `${good} of ${total}`, at: dayOf(match) };
  });
  return { steps, right, of };
}

/** The sports they have predicted, in the site's order, and how many of their answers were right in each. Null before the first result. */
export function rightBySport(played: PlayedMatch[]): { sport: Sport; percent: number | null }[] {
  return sportOrder.filter((sport) => played.some(({ match }) => match.sport === sport)).map((sport) => {
    const { right, of } = answersRun(played.filter(({ match }) => match.sport === sport));
    return { sport, percent: of ? Math.round((100 * right) / of) : null };
  });
}

export const matchName = (match: SportMatch) => (match.sport === "motorsport" ? match.home.name.replace("Grand Prix", "GP") : `${shortTeamName(match.sport, match.home)} v ${shortTeamName(match.sport, match.away)}`);

/* ---- Picks ----------------------------------------------------------------------------- */

export type PlacedPick = { position: PickPosition; market: PickMarket; name: string; /** What it was about, and how that went. */ about: string };

const settledAt = ({ resolvedAt, submittedAt }: PickPosition) => Date.parse(resolvedAt ?? submittedAt);

/** Every pick of yours whose question is still known, the latest first. */
export function placedPicks(positions: PickPosition[]): PlacedPick[] {
  return positions.flatMap((position): PlacedPick[] => {
    const market = pickMarketById(position.marketId);
    return market && market.sport !== "tennis" ? [{ position, market, ...sayPick(market, position) }] : [];
  }).sort((a, b) => settledAt(b.position) - settledAt(a.position));
}

/** Your side by name, and the rest in a few words: "v Man City", "beat New York 3–1", "Over 2.5 goals?". */
export function sayPick(market: PickMarket, position: PickPosition): { name: string; about: string } {
  const outcome = outcomeFor(market, position.outcomeId);
  const name = outcome ? answerName(market, outcome) : position.outcomeLabel;
  const over = positionIsFinal(position);
  if (over && market.status === "voided") return { name, about: market.voidReason ?? "Called off" };
  const title = pickTitle(market);
  if (title) return { name, about: title };
  const other = market.type === "match" && outcome && teamForMarketOutcome(market, outcome) ? market.outcomes.find((one) => one !== outcome && !isDrawOutcome(market, one)) : undefined;
  if (!other) return { name, about: pickSubject(market) };
  const against = answerName(market, other);
  if (!over) return { name, about: `v ${against}` };
  const ended = market.resolvedOutcomeId === outcome!.id ? "beat" : market.resolvedOutcomeId === other.id ? "lost to" : "drew with";
  const score = scoreOf(market), home = matchOf(market)?.home.id === teamForMarketOutcome(market, outcome!)?.id;
  return { name, about: [ended, against, score && (home ? score : score.toReversed()).join("–")].filter(Boolean).join(" ") };
}

export const profitOf = ({ payoutOz, stakeOz }: PickPosition) => payoutOz - stakeOz;
export const signed = (value: number) => `${value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(value).toLocaleString("en-GB")}`;

/** What you are up or down in all after each pick that is over. A refund leaves the line where it was. */
export function coinsRun(placed: PlacedPick[]): { steps: Step[]; won: number; of: number } {
  const over = placed.filter(({ position }) => positionIsFinal(position)).reverse();
  let sum = 0;
  const steps = over.map(({ position, name }): Step => {
    const profit = profitOf(position);
    sum += profit;
    return { id: position.id, value: sum, label: name, result: position.status === "voided" ? "Refunded" : signed(profit), tone: profit > 0 ? "hit" : profit < 0 ? "miss" : undefined, at: position.resolvedAt ?? position.submittedAt };
  });
  const counted = over.filter(({ position }) => position.status !== "voided");
  return { steps, won: counted.filter(({ position }) => position.status === "won").length, of: counted.length };
}

/* ---- The scale of a graph ----------------------------------------------------------------- */

/** Round steps of one, two and a half or five, about four of them, with a little room past both ends. */
export function niceScale(values: number[], least: number): { min: number; max: number; ticks: number[] } {
  const low = Math.min(...values), high = Math.max(...values), span = Math.max(least, high - low);
  const middle = (low + high) / 2, from = high - low < least ? middle - span / 2 : low, to = from + span;
  const rough = span / 3.5, ten = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2.5, 5, 10].map((one) => one * ten).find((one) => one >= rough - 1e-9 && Number.isInteger(one)) ?? Math.ceil(rough);
  const room = span * 0.12, min = from - room, max = to + room;
  const ticks: number[] = [];
  for (let tick = Math.ceil(min / step) * step; tick <= max; tick += step) ticks.push(Math.round(tick) || 0);
  return { min, max, ticks };
}

/* ---- The counts on the profile --------------------------------------------------------------- */

const share = (part: number, whole: number) => (whole ? Math.round((100 * part) / whole) : 0);

export function predictionCounts(predictions: Record<string, UserPrediction>) {
  const played = playedMatches(predictions), { right, of } = answersRun(played);
  return { played: played.length, accuracy: share(right, of), right };
}

export function pickCounts(positions: PickPosition[]) {
  const placed = placedPicks(positions), { won, of } = coinsRun(placed);
  return { placed: placed.length, winRate: share(won, of), active: placed.filter(({ position }) => !positionIsFinal(position) && position.status !== "settleable").length };
}
