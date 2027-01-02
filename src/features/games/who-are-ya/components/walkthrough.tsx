"use client";

import { useEffect, useState } from "react";

import { usePrefersReducedMotion } from "@/shared/hooks";

import { Coach, type Spot } from "../../shared/stage/coach";
import { maxGuesses } from "../constants";
import { clueRulesOut, compareGuess } from "../engine/compare";
import { tourOf, type Lesson } from "../engine/lesson";
import type { WhoAreYaSport, WhoAthlete } from "../engine/pool";
import { Round, type RoundStatus } from "./round";
import { Cta } from "./stage";
import styles from "./who-are-ya.module.css";

/**
 * A practice round on the real board, with a coach over it. It names the first
 * player to type and goes through the tiles one by one. The second guess is the
 * player's own: a wrong one simply counts, and after two the coach says who it is.
 */
export function Walkthrough({ sport, lesson, dayKey, doneLabel, onLeave, onDone }: { sport: WhoAreYaSport; lesson: Lesson; dayKey: string; doneLabel: string; onLeave: () => void; onDone: () => void }) {
  const { target, guess } = lesson;
  const [guesses, setGuesses] = useState<WhoAthlete[]>([]);
  // How far through the first guess's tiles the coach is.
  const [step, setStep] = useState(0);
  const [searching, setSearching] = useState(false);
  // The coach waits while the tiles turn over and the photo clears.
  const [settled, setSettled] = useState(true);
  const reduced = usePrefersReducedMotion();
  useEffect(() => {
    if (settled) return;
    const id = window.setTimeout(() => setSettled(true), reduced ? 300 : 1250);
    return () => window.clearTimeout(id);
  }, [settled, reduced]);

  const statusOf = (played: readonly WhoAthlete[]): RoundStatus => (played.some(({ id }) => id === target.id) ? "won" : played.length >= maxGuesses ? "lost" : "playing");
  const status = statusOf(guesses);
  const last = guesses.at(-1);
  const told = guesses.length > 2;
  const tour = guesses.length === 1 ? tourOf(sport, compareGuess(sport, guesses[0], target, dayKey)) : [];

  const spotNow = (): Spot | null => {
    if (status !== "playing" || !settled) return null;
    const search = `.${styles.search}`;
    if (!last) return searching ? { target: search, text: `Type ${guess.name}`, way: "free" } : { target: search, text: "Guess a player to get clues", way: "press" };
    if (step < tour.length) return { target: `.${styles.guess} li:nth-child(${tour[step].tile + 1})`, text: tour[step].text, way: "next", tight: true };
    if (step === tour.length && guesses.length === 1) return { target: `.${styles.clues}`, text: "Your clues add up here", way: "next" };
    if (searching) return { target: `.${styles.clues}, ${search}`, text: told ? `Type ${target.name}` : "Who fits these clues?", way: "free" };
    const broken = guesses.length > 1 ? clueRulesOut(sport, last, target, guesses.slice(0, -1), dayKey) : null;
    return { target: search, text: guesses.length === 1 ? "Now guess again" : `Not ${last.name}. ${told ? `It’s ${target.name}` : broken ? `Check the ${broken.label.toLowerCase()}` : "Try another"}`, way: "press" };
  };
  const spot = spotNow();

  return (
    <Round
      sport={sport}
      dayKey={dayKey}
      mystery={target}
      guesses={guesses}
      status={status}
      practice
      note="Fewer guesses, more XP"
      after={() => <Cta title={doneLabel} onPress={onDone} />}
      over={status === "playing" ? <Coach spot={spot} onNext={() => setStep(step + 1)} /> : null}
      tool={
        status === "playing" ? (
          <button type="button" className={styles.tool} onClick={onDone}>
            Skip
          </button>
        ) : null
      }
      leaveLabel="Leave the practice"
      onLeave={onLeave}
      onGuess={(athlete) => {
        const played = [...guesses, athlete];
        setGuesses(played);
        setSettled(false);
        return statusOf(played);
      }}
      onSearching={setSearching}
    />
  );
}
