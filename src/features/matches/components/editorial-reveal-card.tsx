"use client";

import Link from "next/link";
import type { CSSProperties } from "react";

import type { SportMatch, SportTeam } from "@/domain/matches";
import type { PredictionQuiz } from "@/domain/predictions";
import { useEditorialEntrance } from "../editorial-entrance";
import { TeamBadge } from "./team-badge";
import styles from "./editorial-reveal-card.module.css";

export function EditorialRevealCard({ match, quiz, onOpen }: {
  match: SportMatch;
  quiz: PredictionQuiz;
  onOpen?: () => void;
}) {
  const entrance = useEditorialEntrance(`reveal:${match.id}:${quiz.id}`);
  const isRace = match.sport === "motorsport";
  const identity = isRace ? match.home.name : `${match.home.name} vs ${match.away.name}`;
  const content = isRace ? <strong className={styles.raceName}>{identity}</strong> : (
    <>
      <RevealTeam team={match.home} />
      <span className={styles.versus}><span>VS</span></span>
      <RevealTeam team={match.away} />
    </>
  );
  const cardProps = {
    ref: entrance,
    className: styles.card,
    "aria-label": `Reveal ${quiz.title} for ${identity}`,
    "data-kind": "reveal",
    "data-race": isRace || undefined,
    style: {
      "--reveal-home": match.home.color,
      "--reveal-away": isRace ? match.home.color : match.away.color,
    } as CSSProperties,
  };

  return onOpen ? (
    <button type="button" onClick={onOpen} {...cardProps}>{content}</button>
  ) : (
    <Link href={`/matches/${match.id}/predict/${quiz.id}`} {...cardProps}>{content}</Link>
  );
}

function RevealTeam({ team }: { team: SportTeam }) {
  return (
    <span className={styles.team}>
      <span className={styles.crest} aria-hidden="true"><TeamBadge team={team} size={44} /></span>
      <strong>{team.name}</strong>
    </span>
  );
}
