"use client";

import { useId } from "react";

import type { Sport } from "@/domain/sports";
import { useAuthSession } from "@/features/auth";
import { usePredictions } from "@/features/predictions/state/prediction-store";
import { matchById, quizForMatch } from "@/mocks/matches";
import { selectPersonalPredictions } from "../editorial-personal-predictions";
import { EditorialRevealCard } from "./editorial-reveal-card";
import { PredictionCarousel } from "./prediction-carousel";
import styles from "./editorial-discovery.module.css";

export function SportPredictionReveals({ sport }: { sport: Sport }) {
  const headingId = useId();
  const { predictions } = usePredictions();
  const { isAuthenticated } = useAuthSession();
  if (!isAuthenticated) return null;

  const reveals = selectPersonalPredictions(
    Object.values(predictions),
    matchById,
    quizForMatch,
    (match) => match.sport === sport,
  ).filter((entry) => entry.reveal);
  if (reveals.length === 0) return null;

  return (
    <section className={styles.personalHistory} aria-labelledby={headingId} data-testid="personal-predictions">
      <h2 id={headingId} className={styles.sectionTitle}>Reveal results</h2>
      <PredictionCarousel id={`personal-reveal-${sport}`} label="Results ready to reveal">
        {reveals.map(({ key, match, quiz }) => <EditorialRevealCard key={key} match={match} quiz={quiz} />)}
      </PredictionCarousel>
    </section>
  );
}
