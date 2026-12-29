import {
  isScoreQuestion,
  predictionMultipliers,
  voteShare,
  type PredictionMultiplierId,
  type PredictionVoteBreakdown,
  type QuizQuestion,
} from "@/domain/predictions";

export type BoostPlaces = Record<string, PredictionMultiplierId>;

/**
 * Where the boosts go when the player has not moved them: the biggest on the
 * answer worth the most, weighing its XP by how many players also chose it. A
 * boost never costs anything, so a placed one always beats a forgotten one.
 */
export function suggestBoosts(
  questions: QuizQuestion[],
  answers: Record<string, number>,
  votes: Record<string, PredictionVoteBreakdown | undefined>,
): BoostPlaces {
  const worth = (question: QuizQuestion) => question.reward * voteShare(votes[question.id], answers[question.id]);
  const best = questions
    .filter((question) => answers[question.id] != null)
    .sort((a, b) => worth(b) - worth(a) || Number(isScoreQuestion(a)) - Number(isScoreQuestion(b)));
  const places: BoostPlaces = {};
  [...predictionMultipliers]
    .sort((a, b) => b.factor - a.factor)
    .forEach((multiplier, rank) => {
      if (best[rank]) places[best[rank].id] = multiplier.id;
    });
  return places;
}

/** Moves a boost to a question. If another boost is there, the two swap. */
export function moveBoost(places: BoostPlaces, id: PredictionMultiplierId, to: string): BoostPlaces {
  const from = Object.keys(places).find((questionId) => places[questionId] === id);
  if (from === to) return places;
  const next = { ...places, [to]: id };
  if (from != null) {
    if (places[to]) next[from] = places[to];
    else delete next[from];
  }
  return next;
}
