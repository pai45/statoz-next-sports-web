"use client";

import { useEffect, useState } from "react";

import type { SportMatch } from "@/domain/matches";
import {
  ScoreAnswer,
  applyMultiplier,
  predictionStorageKey,
  type PredictionMultiplierId,
  type PredictionQuiz,
  type PredictionVoteBreakdown,
  type UserPrediction,
} from "@/domain/predictions";
import { useAuthSession } from "@/features/auth";
import { matchDemoAnchor } from "@/mocks/matches";
import { useDemoNow } from "@/shared/hooks";

import { moveBoost, suggestBoosts, type BoostPlaces } from "../boosts";
import { lockPrediction, saveDraft } from "./prediction-store";

/**
 * One sitting at a quiz: the answers, the boosts, and whether they can still
 * change. An entered card is edited straight in the store. Before that, the
 * answers wait here, so leaving halfway and coming back carries on.
 */

type Unentered = {
  answers: Record<string, number>;
  /** Null until the player moves a boost; the app places them meanwhile. */
  boosts: BoostPlaces | null;
};

const unentered = new Map<string, Unentered>();

export type QuizSession = ReturnType<typeof useQuizSession>;

export function useQuizSession(
  match: SportMatch,
  quiz: PredictionQuiz,
  prediction: UserPrediction | undefined,
  votes: Record<string, PredictionVoteBreakdown | undefined>,
) {
  const { questions } = quiz;
  const { email } = useAuthSession();
  const key = `${email ?? ""}|${predictionStorageKey(match.id, quiz.id)}`;
  const [draft, setDraft] = useState<Unentered>(() => unentered.get(key) ?? { answers: {}, boosts: null });

  /** Null until the client hydrates, which keeps the server render stable. */
  const now = useDemoNow(matchDemoAnchor);
  const kickoff = Date.parse(match.kickoff);
  const beforeDeadline = match.status === "scheduled" && (now == null || kickoff > now);
  const editable = beforeDeadline && (prediction == null || prediction.status === "open");

  const answers = prediction?.answers ?? draft.answers;
  const boosts: BoostPlaces =
    prediction?.multipliersByQuestion ?? draft.boosts ?? suggestBoosts(questions, draft.answers, votes);

  const change = (next: Unentered) => {
    if (!editable) return;
    if (prediction) {
      saveDraft({ match, quizId: quiz.id, answers: next.answers, multipliersByQuestion: next.boosts ?? boosts });
      return;
    }
    unentered.set(key, next);
    setDraft(next);
  };

  /** Kickoff seals an open card where it stands, by the clock or by the match being under way. */
  useEffect(() => {
    if (now == null || beforeDeadline || prediction?.status !== "open") return;
    lockPrediction({
      match,
      quizId: quiz.id,
      answers: prediction.answers,
      multipliersByQuestion: prediction.multipliersByQuestion,
    });
  }, [now, beforeDeadline, prediction, match, quiz.id]);

  return {
    answers,
    boosts,
    editable,
    beforeDeadline,
    allAnswered: questions.every((question) => answers[question.id] != null),
    potentialXp: questions.reduce((sum, question) => sum + applyMultiplier(question.reward, boosts[question.id]), 0),
    scoreFor: (questionId: string) => ScoreAnswer.decode(answers[questionId] ?? 0),
    /** The next question without an answer after this one, wrapping round; null when there is none. */
    nextOpen: (after: number): number | null => {
      for (let step = 1; step <= questions.length; step += 1) {
        const at = (after + step) % questions.length;
        if (answers[questions[at].id] == null) return at;
      }
      return null;
    },
    answer: (questionId: string, value: number) =>
      change({ answers: { ...answers, [questionId]: value }, boosts: prediction ? boosts : draft.boosts }),
    placeBoost: (id: PredictionMultiplierId, questionId: string) =>
      change({ answers, boosts: moveBoost(boosts, id, questionId) }),
    /** Enters the card. From here it can change until kickoff. */
    enter: (): boolean => {
      const saved = saveDraft({ match, quizId: quiz.id, answers, multipliersByQuestion: boosts });
      if (saved) unentered.delete(key);
      return saved;
    },
  };
}
