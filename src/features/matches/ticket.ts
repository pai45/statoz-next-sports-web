import type { MatchDetailScoreboard, SportMatch } from "@/domain/matches";
import { gameClock, marketCanBuy, pickCardResult, quizMaxReward, scorelineContestPrizes, type PickMarket, type PickPosition, type PredictionQuiz } from "@/domain/predictions";
import { motorsportWeekendFor } from "@/mocks/matches/motorsport";

import type { Tone } from "./match-page/covers";
import type { YourMatch } from "./match-page/your-match";
import { pickTitle } from "./pick-titles";

/** todo: still to play · in: you are in · live: open while the match is on · off: over, and you were not in it. */
export type TicketGame = { glyph: "score" | "basics" | "events" | "race" | "bonus" | "picks"; name: string; tone: Tone; state: "todo" | "in" | "live" | "off" };

/** What stands beside the coins. A stub has room for one thing, so it is the one that matters most right now. */
export type TicketWord =
  | { kind: "right"; good: number; total: number }
  | { kind: "coins"; coins: number; won: boolean }
  | { kind: "in" }
  | { kind: "prize"; coins?: number; xp?: number }
  | { kind: "call"; text: string };

/** Which of them stands for a quiz. */
export const glyphOf = (match: SportMatch, quiz: PredictionQuiz): TicketGame["glyph"] =>
  quiz.entryFee > 0 ? "score" : quiz.id === "events" || quiz.id === "bonus" ? quiz.id : match.sport === "motorsport" ? "race" : "basics";

/** The games on a match, and how you stand in them. */
export function ticketStub({ match, yours, markets, positions }: { match: SportMatch; yours: YourMatch; markets: PickMarket[]; positions: PickPosition[] }): { games: TicketGame[]; word: TicketWord | null } {
  const over = match.status === "finished";
  const games = yours.quizzes
    // A quiz you missed is locked while the match is on; once it is over its answers are there to read.
    .filter(({ state }) => state !== "missed" || over)
    .map(({ quiz, state }): TicketGame => ({ glyph: glyphOf(match, quiz), name: quiz.title, tone: quiz.entryFee > 0 ? "gold" : "violet", state: state === "missed" ? "off" : state === "open" ? "todo" : "in" }));
  // A finished match can carry a pick on the next meeting of the same sides; that is not a call on this one.
  const calls = over ? [] : markets.filter(marketCanBuy);
  if (positions.length || calls.length || (over && markets.length)) {
    games.push({ glyph: "picks", name: "Picks", tone: "cyan", state: positions.length ? "in" : !calls.length ? "off" : match.status === "live" ? "live" : "todo" });
  }
  return { games, word: wordOf(yours, markets, positions, calls) };
}

/** `calls` are the picks still open; one on who wins needs no words. */
function wordOf(yours: YourMatch, markets: PickMarket[], positions: PickPosition[], calls: PickMarket[]): TicketWord | null {
  const results = positions.flatMap((position) => { const market = markets.find((entry) => entry.id === position.marketId); return market ? [{ position, ...pickCardResult(market, position) }] : []; });
  const waiting = results.filter(({ position }) => position.status === "settleable").reduce((sum, { payout }) => sum + payout, 0);
  if (waiting > 0) return { kind: "coins", coins: waiting, won: true };
  if (yours.total > 0) return { kind: "right", good: yours.good, total: yours.total };
  const staked = results.filter(({ resolved }) => !resolved).reduce((sum, { stake }) => sum + stake, 0);
  if (staked > 0) return { kind: "coins", coins: staked, won: false };
  const toPlay = yours.quizzes.filter(({ state }) => state === "open" || state === "started");
  if (toPlay.length) return toPlay.some(({ quiz, state }) => quiz.entryFee > 0 && state === "open") ? { kind: "prize", coins: scorelineContestPrizes[0] } : { kind: "prize", xp: toPlay.reduce((sum, { quiz }) => sum + quizMaxReward(quiz), 0) };
  if (yours.quizzes.some(({ state }) => state !== "missed")) return { kind: "in" };
  const call = calls.map(pickTitle).find(Boolean);
  return call ? { kind: "call", text: call } : null;
}

/** How far a live match has got, in its own words and as a share of the whole. */
export function ticketClock(match: SportMatch, { worm, flow }: MatchDetailScoreboard): { text: string; done?: number } {
  const innings = worm?.innings.at(-1);
  if (worm && innings) {
    const balls = innings.runs.length;
    return { text: `${Math.floor(balls / 6)}${balls % 6 ? `.${balls % 6}` : ""} ov`, done: ((worm.innings.length - 1) * worm.maxBalls + balls) / (worm.maxBalls * 2) };
  }
  const second = flow?.t.at(-1);
  if (flow && second) return { text: gameClock(flow, second), done: Math.min(1, second / flow.regulation) };
  if (match.liveMinute == null || match.sport === "basketball" || match.sport === "cricket") return { text: "Live" };
  return { text: `${match.liveMinute}′`, done: match.sport === "football" ? Math.min(1, match.liveMinute / 90) : undefined };
}

/** Which part of the weekend this is, and who won it. */
export function ticketSession(match: SportMatch): { label: string; winner?: string } {
  const session = motorsportWeekendFor(match)?.sessions.find((entry) => entry.fixtureId === match.id);
  const first = /[·:]\s*(.+)$/.exec(session?.result?.headline ?? match.resultLine ?? "")?.[1];
  return { label: session?.label ?? "Race", winner: match.status === "finished" && first ? first.split(" ").slice(1).join(" ") || first : undefined };
}
