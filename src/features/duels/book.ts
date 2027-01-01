"use client";

import { useEffect, useMemo, useState } from "react";

import type { SportMatch } from "@/domain/matches";
import { isQuizSettleable, predictionStorageKey } from "@/domain/predictions";
import type { Sport } from "@/domain/sports";
import { useFantasy } from "@/features/fantasy/state/fantasy-store";
import { useFriends } from "@/features/friends/state/friends-store";
import { todayKey } from "@/features/games/daily/day";
import { useDailyRecords } from "@/features/games/daily/daily-status";
import { hashSeed } from "@/features/games/daily/seeded";
import { friendMarks, rightIn, type DuelMark, type DuelResult } from "@/features/games/duel/engine/duel";
import { duelId, duelResult, isDuelDone } from "@/features/games/duel/state/duel-store";
import { quizTitle } from "@/features/games/hub/rows";
import { usePredictions } from "@/features/predictions/state/prediction-store";
import { useProfileIdentity } from "@/features/profile/state/profile-identity";
import { gameRegistry } from "@/mocks/games";
import { matchById, quizForMatch, quizMarkerFor } from "@/mocks/matches";

import { friendPlayedAt, friendScore, matchSides, quizShort, resultOfScores, yourScore } from "./play";
import { duelIdFor, endDuel, useDuelRecord, type DuelEnd, type DuelOn, type FriendDuel } from "./store";

/**
 * yours: you are to play · theirs: they are · sealed: both are in, the match is
 * still to come · live: it is on · reveal: both are in and it can be opened ·
 * over: you have seen how it ended.
 */
export type DuelState = "yours" | "theirs" | "sealed" | "live" | "reveal" | "over";

export type DuelView = {
  id: string;
  friend: string;
  /** Scoreline, Five Questions, Fantasy. */
  name: string;
  state: DuelState;
  /** As they stand. Without one, nobody but its owner knows it yet. */
  mine?: string;
  theirs?: string;
  /** What the friend did in Five Questions, a light for each. */
  marks?: readonly DuelMark[];
  result?: DuelResult;
  at: number;
  href: string;
  match?: SportMatch;
  /** Opens it where it stands, for one that has no page of its own. */
  reveal?: () => void;
};

/** The time, often enough to notice that a friend has played. */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 10_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

export const fiveHref = (friend: string, sport: Sport, seed?: string) => `/challenge?${new URLSearchParams({ friend, sport, ...(seed && { seed }), go: "1" })}`;
export const matchDuelHref = (friend: string, matchId: string, quizId: string) => `/matches/${matchId}/duel?${new URLSearchParams({ with: friend, quiz: quizId })}`;

/** Every duel of yours, the ones that wait for you first. Ones that are over are at the end, the latest first. */
export function useDuelBook(): DuelView[] {
  const record = useDuelRecord();
  const { friends } = useFriends();
  const daily = useDailyRecords();
  const { predictions } = usePredictions();
  const { entries: teams } = useFantasy();
  const { primarySport } = useProfileIdentity();
  const now = useNow();

  return useMemo(() => {
    const today = todayKey(new Date(now));
    const views: DuelView[] = [];

    for (const duel of record.five) {
      if (!duel.opponent || duel.kind === "sent") continue;
      const over = isDuelDone(duel);
      views.push({
        id: duel.id, friend: duel.opponent, name: "Five Questions", state: over ? "over" : "yours", at: duel.startedAt, marks: duel.theirs, result: duelResult(duel) ?? undefined,
        mine: over ? String(rightIn(duel.mine)) : undefined, theirs: over ? String(rightIn(duel.theirs)) : undefined,
        href: over ? `/challenge?duel=${encodeURIComponent(duel.id)}` : fiveHref(duel.opponent, duel.sport),
      });
    }
    // Every day one friend asks for five questions.
    const asking = friends.length ? friends[hashSeed(`asks:${today}`) % friends.length] : undefined;
    if (asking) {
      const seed = hashSeed(`${asking}:${today}`).toString(36).padStart(6, "0").slice(-6), id = duelId("friend", seed);
      if (!record.five.some((one) => one.id === id)) views.push({ id, friend: asking, name: "Five Questions", state: "yours", at: now, marks: friendMarks(asking, seed), href: fiveHref(asking, primarySport ?? "football", seed) });
    }

    const show = (duel: FriendDuel): DuelView | null => {
      const { id, friend, on, end, startedAt } = duel, base = { id, friend, at: end?.at ?? startedAt };
      const ended = end && { state: "over" as const, mine: end.mine, theirs: end.theirs, result: end.result };
      if (on.kind === "daily") {
        const name = quizTitle(on.game), href = gameRegistry[on.game].href;
        if (ended) return { ...base, ...ended, name, href };
        const mine = yourScore(daily, on.game, on.day);
        // A quiz of another day that was never played is nobody's duel any more.
        if (!mine) return on.day === today ? { ...base, name, href, state: "yours" } : null;
        if (now < friendPlayedAt(duel)) return { ...base, name, href, state: "theirs", mine: mine.said };
        const theirs = friendScore(friend, on.game, on.day);
        return { ...base, name, href, state: "reveal", mine: mine.said, reveal: () => endDuel(duel, { at: Date.now(), mine: mine.said, theirs: theirs.said, result: resultOfScores(mine, theirs) }) };
      }
      const match = matchById(on.matchId);
      if (!match) return ended ? { ...base, ...ended, name: on.kind === "fantasy" ? "Fantasy" : "A match", href: "/friends" } : null;
      const quizId = on.kind === "fantasy" ? "fantasy" : on.quizId, href = matchDuelHref(friend, match.id, quizId);
      if (on.kind === "fantasy") {
        const view = { ...base, name: "Fantasy", match, href };
        if (ended) return { ...view, ...ended };
        if (!teams[match.id]?.team) return match.status === "scheduled" ? { ...view, state: "yours", href: `/matches/${match.id}/fantasy` } : null;
        return { ...view, state: match.status === "scheduled" ? "sealed" : match.status === "live" ? "live" : "reveal" };
      }
      const quiz = quizForMatch(match, quizId);
      if (!quiz) return null;
      const view = { ...base, name: quizShort(quiz), match, href };
      if (ended) return { ...view, ...ended };
      const entry = predictions[predictionStorageKey(match.id, quiz.id)];
      if (match.status === "scheduled") return quiz.questions.every(({ id: ask }) => entry?.answers[ask] != null) ? { ...view, state: "sealed" } : { ...view, state: "yours", href: `/matches/${match.id}/predict/${quiz.id}` };
      if (!entry) return null;
      if (match.status === "live") { const { mine, theirs } = matchSides(friend, match, quiz, entry, quizMarkerFor(match)); return { ...view, state: "live", mine: String(mine), theirs: String(theirs) }; }
      return { ...view, state: isQuizSettleable(quiz) ? "reveal" : "live" };
    };
    for (const duel of record.others) { const view = show(duel); if (view) views.push(view); }

    // A friend may also have asked for a match you answered: the last one that is on, and the last one you have not opened.
    if (friends.length) {
      const yours = Object.values(predictions).flatMap((entry) => { const match = matchById(entry.matchId); return match && match.sport !== "tennis" && entry.status !== "settled" && match.status !== "scheduled" ? [{ entry, match }] : []; })
        .sort((a, b) => Date.parse(b.match.playedAt ?? b.match.kickoff) - Date.parse(a.match.playedAt ?? a.match.kickoff));
      for (const status of ["live", "finished"] as const) {
        const last = yours.find(({ match }) => match.status === status);
        if (!last || record.others.some(({ on }) => on.kind === "match" && on.matchId === last.match.id)) continue;
        const on: DuelOn = { kind: "match", matchId: last.match.id, quizId: last.entry.quizId }, friend = friends[hashSeed(`asks:${last.match.id}`) % friends.length];
        const view = show({ id: duelIdFor(friend, on), friend, on, startedAt: Date.parse(last.entry.submittedAt) || now });
        if (view) views.push(view);
      }
    }
    return views.sort((a, b) => turn.indexOf(a.state) - turn.indexOf(b.state) || b.at - a.at);
  }, [record, friends, daily, predictions, teams, primarySport, now]);
}

const turn: DuelState[] = ["reveal", "yours", "live", "sealed", "theirs", "over"];

/** Saves how a duel on a match ended, whether or not it was you who asked for it. */
export function endMatchDuel(friend: string, on: DuelOn, end: Omit<DuelEnd, "at">): void {
  endDuel({ id: duelIdFor(friend, on), friend, on, startedAt: Date.now() }, { ...end, at: Date.now() });
}
