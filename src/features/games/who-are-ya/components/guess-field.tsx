"use client";

import { useMemo, type RefObject } from "react";

import { publicAsset } from "@/shared/config";

import { PlayerCombobox } from "../../shared/components/player-combobox";
import { poolFor, portraitPath, type WhoAreYaSport, type WhoAthlete } from "../engine/pool";
import { Chase } from "./stage";
import styles from "./who-are-ya.module.css";

/**
 * The main button of the game, which is the search itself: pressed, it turns
 * into the field where it stands, and the names open under it as letters are typed. The mystery card
 * and the clues stay in sight, so there is no second screen to come back from.
 */
export function GuessField({ sport, guesses, fieldRef, onPick, onSearching }: { sport: WhoAreYaSport; guesses: readonly WhoAthlete[]; fieldRef: RefObject<HTMLInputElement | null>; onPick: (athlete: WhoAthlete) => void; onSearching?: (searching: boolean) => void }) {
  const players = useMemo(
    () =>
      // Well-known players come first, so a few letters find the one most people mean.
      [...poolFor(sport)].sort((a, b) => Number(b.famous) - Number(a.famous)).map((athlete) => {
        const thumb = portraitPath(sport, athlete, "thumbs");
        return { ...athlete, meta: String(athlete.facts.team ?? ""), keywords: `${athlete.facts.team} ${athlete.facts.country ?? ""}`, thumb: thumb ? publicAsset(thumb) : null };
      }),
    [sport],
  );
  const guessed = new Set(guesses.map(({ id }) => id));

  return (
    <div className={styles.search}>
      <PlayerCombobox
        inline
        inputRef={fieldRef}
        players={players}
        excluded={guessed}
        excludedLabel="Guessed"
        limit={40}
        placeholder={guesses.length === 0 ? "Guess anyone" : "Next guess"}
        openPlaceholder={{ football: "Name, club or country", cricket: "Name, team or country", basketball: "Name or team" }[sport]}
        noMatchText="Not in this game. Try another player."
        label={guesses.length === 0 ? "Guess a player" : "Next guess, choose a player"}
        onPick={onPick}
        onOpenChange={onSearching}
      />
      <Chase />
    </div>
  );
}
