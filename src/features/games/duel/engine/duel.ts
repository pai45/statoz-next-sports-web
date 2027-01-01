import { sportOrder, type Sport } from "@/domain/sports";
import { rivalDossier } from "@/features/profile/data/rival-dossier";
import { rivalRoster } from "@/mocks/leaderboard";

import { dailyQuizLength, dailyQuizMix, secondsPerQuestion } from "../../daily-quiz/constants";
import { seededPermutation, seededRandom } from "../../daily/seeded";
import type { QuizMode, TriviaQuestion } from "../../quiz/types";

/**
 * Five Questions: two players, the same five. More right answers win,
 * and when that is level the faster player does.
 *
 * There is no server, so everything both players need comes out of a short
 * seed. A friend from the list answers as their profile says they would; a
 * friend on a link brings the answers they really gave.
 */

/** One answer as the other player sees it. */
export type DuelMark = { correct: boolean; seconds: number };
export type DuelResult = "won" | "lost" | "draw";

export const duelLength = dailyQuizLength;
const seedLength = 6;

export function newSeed(random: () => number = Math.random): string {
  return Array.from({ length: seedLength }, () => Math.floor(random() * 36).toString(36)).join("");
}

export const isSeed = (seed: string | null | undefined): seed is string => /^[0-9a-z]{6}$/.test(seed ?? "");

/** The seed's five questions, easy to hard, in the Daily Quiz's own mix. */
export function duelQuestions(sport: Sport, seed: string, pools: Partial<Record<QuizMode, TriviaQuestion[]>>): TriviaQuestion[] {
  return dailyQuizMix.flatMap(({ mode, count }) => {
    const pool = pools[mode] ?? [];
    return seededPermutation(pool.length, `duel:v1:${sport}:${mode}:${seed}`).slice(0, count).map((index) => pool[index]);
  });
}

/** What a harder question takes off a friend's usual accuracy, and how long it holds them up. */
const strain: Record<QuizMode, { off: number; slow: number }> = { easy: { off: -14, slow: 0 }, medium: { off: 0, slow: 2 }, hard: { off: 18, slow: 4 }, global: { off: 0, slow: 2 } };

/** How a friend from the list answers this seed: always the same way, and as well as their profile says. */
export function friendMarks(name: string, seed: string): DuelMark[] {
  const rival = rivalRoster.find((one) => one.name === name);
  const { predictionAccuracy } = rivalDossier({ name, xp: rival?.base ?? 2500 });
  const random = seededRandom(`duel:v1:${name}:${seed}`);
  return dailyQuizMix.flatMap(({ mode, count }) => Array.from({ length: count }, () => {
    const correct = random() * 100 < Math.min(95, Math.max(15, predictionAccuracy - strain[mode].off));
    return { correct, seconds: Math.min(secondsPerQuestion, 3 + strain[mode].slow + Math.floor(random() * 7)) };
  }));
}

export const rightIn = (marks: readonly DuelMark[]) => marks.filter((mark) => mark.correct).length;
export const secondsIn = (marks: readonly DuelMark[]) => marks.reduce((sum, mark) => sum + mark.seconds, 0);

export function resultOf(mine: readonly DuelMark[], theirs: readonly DuelMark[]): DuelResult {
  const ahead = rightIn(mine) - rightIn(theirs) || secondsIn(theirs) - secondsIn(mine);
  return ahead > 0 ? "won" : ahead < 0 ? "lost" : "draw";
}

/* ---- The link ---------------------------------------------------------------- */

export type Challenge = { sport: Sport; seed: string; name: string; marks: DuelMark[] };

const maxName = 20;
/** Who sent a link that carries no name: a guest has not chosen one. */
export const nameless = "A friend";
/** The name comes from an address anybody can write, so it is kept to what a name needs. */
const cleanName = (name: string) => name.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, "").replace(/\s+/g, " ").trim().slice(0, maxName).trim();

/** `football.k3f9az.4r9w3rcr7w.Priya`: the sport, the seed, each answer's seconds and whether it was right, the name. */
export function writeChallenge({ sport, seed, name, marks }: Challenge): string {
  return [sport, seed, marks.map((mark) => `${mark.seconds.toString(16)}${mark.correct ? "r" : "w"}`).join(""), cleanName(name)].join(".");
}

export function readChallenge(code: string): Challenge | null {
  const [sport, seed, marks, ...name] = code.split(".");
  if (!sportOrder.includes(sport as Sport) || !isSeed(seed) || !/^(?:[0-9a-f][rw]){5}$/.test(marks ?? "")) return null;
  return {
    sport: sport as Sport,
    seed,
    name: cleanName(name.join(".")) || nameless,
    marks: marks.match(/../g)!.map((mark) => ({ seconds: parseInt(mark[0], 16), correct: mark[1] === "r" })),
  };
}
