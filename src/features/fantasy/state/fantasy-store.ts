"use client";

import { useMemo, useSyncExternalStore } from "react";

import {
  emptyTeam, fantasyEntryFee, formations, indexPlayers, rankEntrants, teamProblem, teamSize,
  type FantasyContest, type FantasyTeam, type RankedEntrant,
} from "@/domain/fantasy";
import type { SportMatch } from "@/domain/matches";
import { readEconomy, settleCoinReward, spendCoins } from "@/features/economy";
import { recordStreakActivity } from "@/features/streaks/activity";

/**
 * The player's fantasy teams, kept in this browser.
 *
 * A match holds two teams: `draft`, saved on every change, and `team`, the one
 * that was paid for. Changing a draft never touches an entered team until it is
 * saved, so leaving halfway through an edit costs nothing.
 */
const storageKey = "statoz.next.sports-web.fantasy.v1";

export type FantasyResult = { points: number; rank: number; prizeOz: number; xp: number };
export type FantasyEntry = { draft: FantasyTeam; team?: FantasyTeam; result?: FantasyResult };
export type FantasySnapshot = { hydrated: boolean; entries: Record<string, FantasyEntry> };

const serverSnapshot: FantasySnapshot = Object.freeze({ hydrated: false, entries: Object.freeze({}) });
const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cached: FantasySnapshot = serverSnapshot;
/** Stands in when the browser refuses storage. */
let memory: string | null = null;

function coerceTeam(value: unknown): FantasyTeam | undefined {
  const team = value as Partial<FantasyTeam> | null;
  if (!team || typeof team !== "object" || typeof team.formation !== "string" || !formations[team.formation]) return undefined;
  if (!Array.isArray(team.picks) || team.picks.length !== teamSize) return undefined;
  const id = (entry: unknown) => (typeof entry === "string" ? entry : null);
  return { formation: team.formation, picks: team.picks.map(id), captainId: id(team.captainId), viceId: id(team.viceId) };
}

function coerceResult(value: unknown): FantasyResult | undefined {
  const result = value as Partial<FantasyResult> | null;
  if (!result || typeof result !== "object") return undefined;
  const { points, rank, prizeOz, xp } = result;
  return [points, rank, prizeOz, xp].every(Number.isFinite) ? { points, rank, prizeOz, xp } as FantasyResult : undefined;
}

function parse(raw: string | null): FantasySnapshot {
  const entries: Record<string, FantasyEntry> = {};
  try {
    const stored = raw ? (JSON.parse(raw) as { entries?: Record<string, FantasyEntry> }).entries : undefined;
    for (const [matchId, entry] of Object.entries(stored ?? {})) {
      const team = coerceTeam(entry?.team);
      const draft = coerceTeam(entry?.draft) ?? team;
      if (draft) entries[matchId] = { draft, team, result: team && coerceResult(entry.result) };
    }
  } catch {
    // An unreadable record starts again rather than breaking the page.
  }
  return { hydrated: true, entries };
}

function getSnapshot(): FantasySnapshot {
  let raw = memory;
  try { raw = window.localStorage.getItem(storageKey) ?? memory; } catch { /* Keep the in-memory copy. */ }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parse(raw);
  }
  return cached;
}

function notify(): void {
  for (const listener of listeners) listener();
}

function write(matchId: string, entry: FantasyEntry): void {
  const raw = JSON.stringify({ version: 1, entries: { ...getSnapshot().entries, [matchId]: entry } });
  try {
    window.localStorage.setItem(storageKey, raw);
    memory = null;
  } catch {
    memory = raw;
  }
  notify();
}

function onStorage(event: StorageEvent): void {
  if (event.key === storageKey || event.key === null) notify();
}

function subscribe(listener: () => void): () => void {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

export function useFantasy(): FantasySnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, () => serverSnapshot);
}

export const sameTeam = (a: FantasyTeam, b: FantasyTeam) => JSON.stringify(a) === JSON.stringify(b);

export function saveDraft(matchId: string, draft: FantasyTeam): void {
  const entry = getSnapshot().entries[matchId];
  if (entry?.result) return;
  write(matchId, { ...entry, draft });
}

/** Throws away unsaved changes to a team that is already entered. */
export function discardDraft(matchId: string): void {
  const entry = getSnapshot().entries[matchId];
  if (entry?.team) write(matchId, { ...entry, draft: entry.team });
}

/** Pays once per match; saving a changed team afterwards is free. */
export function submitTeam(match: SportMatch, contest: FantasyContest): "ok" | "closed" | "unfinished" | "coins" {
  const entry = getSnapshot().entries[match.id] ?? { draft: emptyTeam() };
  if (match.status !== "scheduled" || entry.result) return "closed";
  if (teamProblem(entry.draft, indexPlayers(contest.players))) return "unfinished";
  if (!entry.team) {
    if (readEconomy().coins < fantasyEntryFee) return "coins";
    const paid = spendCoins({ id: `fantasy-entry-${match.id}`, coins: fantasyEntryFee, title: "FANTASY ENTRY", subtitle: `${match.home.shortName} vs ${match.away.shortName}` });
    if (!paid.ok) return "coins";
    recordStreakActivity("predict");
  }
  write(match.id, { ...entry, team: entry.draft });
  return "ok";
}

/** The final table for a match, with the player in it once they have entered. */
export function finalTable(contest: FantasyContest, team: FantasyTeam | undefined, userName: string): RankedEntrant[] {
  return rankEntrants([...contest.rivals, ...(team ? [{ name: userName, team, isUser: true }] : [])], indexPlayers(contest.players));
}

/** Scores the entered team, pays its prize and XP, and keeps the verdict. Safe to call twice. */
export function settleTeam(match: SportMatch, contest: FantasyContest, userName: string): FantasyResult | undefined {
  const entry = getSnapshot().entries[match.id];
  if (!entry?.team || entry.result) return entry?.result;
  const own = finalTable(contest, entry.team, userName).find((entrant) => entrant.isUser)!;
  const result: FantasyResult = { points: own.points, rank: own.rank, prizeOz: own.prize, xp: Math.max(0, own.points) };
  write(match.id, { draft: entry.team, team: entry.team, result });
  if (result.prizeOz > 0) {
    settleCoinReward({ id: `fantasy-prize-${match.id}`, coins: result.prizeOz, title: "FANTASY PRIZE", subtitle: `Finished #${result.rank}` });
  }
  return result;
}

export function fantasyXp(snapshot: FantasySnapshot): number {
  return Object.values(snapshot.entries).reduce((sum, entry) => sum + (entry.result?.xp ?? 0), 0);
}

/** Points per settled match, for the season boards. */
export function useFantasyScores(): Record<string, number> {
  const { entries } = useFantasy();
  return useMemo(() => Object.fromEntries(Object.entries(entries).flatMap(([matchId, entry]) => (entry.result ? [[matchId, entry.result.points]] : []))), [entries]);
}
