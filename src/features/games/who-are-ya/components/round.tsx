"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { BoltIcon } from "@statoz/design-system/web";
import { usePrefersReducedMotion } from "@/shared/hooks";

import { whoAreYaXp } from "../constants";
import { compareGuess, factsOf, knownSoFar, sentenceFor } from "../engine/compare";
import type { WhoAreYaSport, WhoAthlete } from "../engine/pool";
import { GuessField } from "./guess-field";
import { Clues, ColourKey, Confetti, GuessLine, GuessTrail, MysteryCard, Say, Screen, type GuessRow, type Phase } from "./stage";
import styles from "./who-are-ya.module.css";

export type RoundStatus = "playing" | "won" | "lost";

/**
 * One round on the board: the card, the clues, the search and the trail. The
 * day's game and the practice round are both this component, so what is learnt
 * in practice is exactly what is played.
 */
export function Round({
  sport,
  dayKey,
  mystery,
  guesses,
  status,
  practice = false,
  intro,
  note,
  after,
  over,
  tool,
  leaveLabel,
  onLeave,
  onGuess,
  onSearching,
}: {
  sport: WhoAreYaSport;
  dayKey: string;
  mystery: WhoAthlete;
  guesses: readonly WhoAthlete[];
  status: RoundStatus;
  /** Named as practice, and earns nothing. */
  practice?: boolean;
  /** The way in, shown in place of the board. */
  intro?: ReactNode;
  /** Under the answer. */
  note?: ReactNode;
  /** The way on once the round is over. */
  after: (rows: readonly GuessRow[]) => ReactNode;
  /** Laid over the whole screen: the practice round's coach. */
  over?: ReactNode;
  tool?: ReactNode;
  leaveLabel: string;
  onLeave: () => void;
  /** Plays a guess and says how the round then stands. */
  onGuess: (athlete: WhoAthlete) => RoundStatus;
  onSearching?: (searching: boolean) => void;
}) {
  const field = useRef<HTMLInputElement>(null);
  // An earlier guess being looked back at; otherwise the newest one shows.
  const [lookBack, setLookBack] = useState<number | null>(null);
  // The last guess of the game stays up a moment, so the card clears before the result.
  const [lingering, setLingering] = useState(false);
  const [wonHere, setWonHere] = useState(false);
  const reduced = usePrefersReducedMotion();
  useEffect(() => {
    if (!lingering) return;
    const id = window.setTimeout(() => setLingering(false), reduced ? 900 : 1900);
    return () => window.clearTimeout(id);
  }, [lingering, reduced]);

  const rows: GuessRow[] = guesses.map((guess) => ({ guess, tiles: compareGuess(sport, guess, mystery, dayKey) }));
  const done = status !== "playing";
  const phase: Phase = intro ? "intro" : status === "playing" ? "play" : status;
  const known = done ? factsOf(sport, mystery, dayKey) : knownSoFar(sport, guesses, mystery, dayKey);
  const result = done && !lingering;
  const shown = lookBack ?? (result ? null : rows.length - 1);
  const guess = (athlete: WhoAthlete) => {
    setLookBack(null);
    const next = onGuess(athlete);
    if (next !== "playing") setLingering(true);
    if (next === "won") setWonHere(true);
  };

  return (
    <Screen sport={sport} phase={phase} onLeave={onLeave} leaveLabel={leaveLabel} tool={tool} card={<MysteryCard sport={sport} athlete={mystery} used={rows.length} revealed={done} />} over={over}>
      {intro ?? (
        <>
          <div className={styles.board}>
            <Say
              display={done}
              // While playing, the trail says which guess it is.
              eyebrow={status === "won" ? `Solved in ${rows.length}` : status === "lost" ? "Out of guesses" : practice ? "Practice" : null}
              aside={status === "won" && !practice ? <Xp amount={whoAreYaXp(true, rows.length)} /> : null}
              title={done ? mystery.name : rows.length === 0 ? "Who is this?" : sentenceFor(sport, rows[shown ?? rows.length - 1].tiles, known)}
              note={result ? note : undefined}
            />
            <section className={styles.panel}>
              <Clues known={known} label={done ? `About ${mystery.name}` : undefined} />
              {shown !== null && rows[shown] ? <GuessLine sport={sport} row={rows[shown]} aside={rows.length === 1 && !done ? <ColourKey /> : null} /> : null}
              {result ? after(rows) : done ? null : <GuessField sport={sport} guesses={guesses} fieldRef={field} onPick={guess} onSearching={onSearching} />}
            </section>
          </div>
          <GuessTrail sport={sport} rows={rows} mysteryId={mystery.id} over={done} shown={shown} onShow={(index) => setLookBack(index === shown && result ? null : index)} onNext={() => field.current?.focus()} />
        </>
      )}
      {wonHere && done ? <Confetti /> : null}
    </Screen>
  );
}

/** What the answer earned; every guess used makes it less. */
function Xp({ amount }: { amount: number }) {
  return (
    <b className={styles.xp}>
      <BoltIcon size={14} aria-hidden />
      <span className="sr-only">Earned </span>+{amount} XP
    </b>
  );
}
