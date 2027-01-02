"use client";

import Link from "next/link";

import type { SportMatch } from "@/domain/matches";
import { coverStyles as c } from "@/features/matches/match-page/covers";

import { useScoreCalls } from "../state/use-scoreline";
import { Ground } from "./score-card";
import s from "./scoreline.module.css";

/** The way in from a day of football: every score of that day on one page. A day with nothing to call and nothing of yours has none. */
export function ScoreStrip({ matches, day }: { matches: readonly SportMatch[]; /** Left out for the day the page opens on. */ day?: string | null }) {
  const calls = useScoreCalls(matches);
  const count = (wanted: string) => calls.filter(({ state }) => state === wanted).length;
  const toReveal = count("ready"), toCall = count("open"), yours = calls.some(({ called }) => called != null);
  if (!toCall && !yours) return null;
  const word = toReveal ? `${toReveal} to reveal` : toCall ? `${toCall} to call` : count("in") || count("playing") ? "You’re in" : "Results";
  return (
    <section className={s.way}>
      <Link href={`/scoreline${day ? `?day=${day}` : ""}`} className={`${c.cover} ${s.strip}`} data-tone="gold" aria-label={`Scoreline, every match: ${word}`}>
        <Ground />
        <h3>Scoreline</h3>
        <span className={c.tag}>{word}</span>
        <i className={s.go} aria-hidden="true" />
      </Link>
    </section>
  );
}
