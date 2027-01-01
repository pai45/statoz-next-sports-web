import { sportOrder } from "@/domain/sports";
import type { FantasySnapshot } from "@/features/fantasy/state/fantasy-store";
import { dayKeyFor } from "@/features/games/daily/day";
import { dailyDaysOf, type DailyRecords } from "@/features/games/daily/daily-status";
import { dailyXpOn } from "@/features/games/daily/daily-xp";
import { duelGains, type DuelRecord } from "@/features/duels/store";
import { quizTitle } from "@/features/games/hub/rows";
import { shortTeamName } from "@/features/matches/short-names";
import type { UserPrediction } from "@/domain/predictions";
import { matchById } from "@/mocks/matches";
import { dailyGamesFor, gameRegistry } from "@/mocks/games";

/*
 * Where every XP came from, read from the records that paid it. Nothing is
 * counted twice and nothing is made up: together they are the player's total.
 */

export type XpKind = "predictions" | "quizzes" | "fantasy" | "duels" | "cards";

export type XpGain = {
  id: string;
  name: string;
  /** What the name leaves unsaid: the sport of a quiz, or that it was fantasy. */
  note?: string;
  kind: XpKind;
  xp: number;
  /** The day it was earned, where its own record knows it. */
  day?: string;
  /** The day of the match, for what was earned before days were kept. */
  played?: string;
};

export type XpRecords = {
  daily: DailyRecords;
  /** Knowledge Arena keeps a total, not a day. */
  arenaXp: number;
  predictions: Record<string, UserPrediction>;
  fantasy: FantasySnapshot["entries"];
  duels: DuelRecord;
  cardsXp: number;
};

const sportName = (sport: string) => (sport === "motorsport" ? "F1" : sport[0].toUpperCase() + sport.slice(1));

function ofMatch(matchId: string): { name: string; played?: string } {
  const match = matchById(matchId);
  if (!match) return { name: "A match" };
  const name = match.sport === "motorsport" ? match.home.name.replace("Grand Prix", "GP") : `${shortTeamName(match.sport, match.home)} v ${shortTeamName(match.sport, match.away)}`;
  return { name, played: dayKeyFor(new Date(match.playedAt ?? match.kickoff)) };
}

export function xpGains({ daily, arenaXp, predictions, fantasy, duels, cardsXp }: XpRecords): XpGain[] {
  const quizzes = sportOrder.flatMap((sport) => dailyGamesFor(sport).flatMap((game) => dailyDaysOf(daily, game).map((day): XpGain => {
    // Connections, the Grid and Bingo are only played in football.
    const note = /connections|grid|bingo/.test(gameRegistry[game].format ?? "") ? undefined : sportName(sport);
    return { id: `${game}:${day}`, name: quizTitle(game), note, kind: "quizzes", xp: dailyXpOn(daily, game, day), day };
  })));
  const byMatch = new Map<string, number>();
  for (const { matchId, rewardEarned } of Object.values(predictions)) byMatch.set(matchId, (byMatch.get(matchId) ?? 0) + rewardEarned);
  return [
    ...[...byMatch].map(([id, xp]): XpGain => ({ id: `match:${id}`, ...ofMatch(id), kind: "predictions", xp })),
    ...quizzes,
    { id: "arena", name: "Knowledge Arena", kind: "quizzes" as const, xp: arenaXp },
    ...Object.entries(fantasy).map(([id, entry]): XpGain => ({ id: `fantasy:${id}`, ...ofMatch(id), note: "Fantasy", kind: "fantasy", xp: entry.result?.xp ?? 0 })),
    ...duelGains(duels).map(({ id, opponent, day, xp }): XpGain => ({ id, name: opponent, note: "Duel won", kind: "duels", xp, day })),
    { id: "cards", name: "Cards", kind: "cards" as const, xp: cardsXp },
  ].filter(({ xp }) => xp > 0);
}

/** What was earned for something, and when. A day is empty where nobody knows it any more. */
export type Paid = Record<string, [day: string, xp: number][]>;

/**
 * Puts the day on everything whose own record has none. What is already there
 * on the first look was earned before, so it goes on the day of its match.
 */
export function datePaid(paid: Paid, gains: readonly XpGain[], today: string, first: boolean): Paid {
  let next: Paid | null = null;
  for (const { id, xp, day, played } of gains) {
    if (day) continue;
    const before = paid[id] ?? [], sum = before.reduce((total, [, part]) => total + part, 0);
    if (sum === xp) continue;
    next ??= { ...paid };
    const when = first ? played ?? "" : today;
    next[id] = sum > xp ? [[when, xp]] : [...before.filter(([date]) => date !== when), [when, xp - sum + before.reduce((total, [date, part]) => total + (date === when ? part : 0), 0)]];
  }
  return next ?? paid;
}

/** What was earned on one day, the biggest first. */
export function xpOn(gains: readonly XpGain[], paid: Paid, day: string): XpGain[] {
  return gains.flatMap((gain) => {
    const xp = gain.day ? (gain.day === day ? gain.xp : 0) : (paid[gain.id] ?? []).reduce((sum, [date, part]) => sum + (date === day ? part : 0), 0);
    return xp > 0 ? [{ ...gain, xp }] : [];
  }).sort((a, b) => b.xp - a.xp);
}
