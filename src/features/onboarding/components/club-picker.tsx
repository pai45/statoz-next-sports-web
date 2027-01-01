"use client";

import { useState } from "react";

import { CheckIcon, SearchIcon } from "@statoz/design-system/web";
import type { Sport } from "@/domain/sports";
import { clubByKey, clubs, clubSports } from "@/mocks/onboarding/followable-leagues";

import { ClubCrest } from "./club-crest";
import styles from "./club-picker.module.css";

const plain = (text: string) => text.normalize("NFD").replace(/[^a-z0-9]/gi, "").toLowerCase();

/**
 * Pick any number of clubs, from any sport. The best known ones are laid out;
 * the rest answer to the search. Signing up and the profile use the same one.
 */
export function ClubPicker({ value, sport = "football", onChange }: { value: readonly string[]; /** The one to open on. */ sport?: Sport; onChange: (clubs: string[]) => void }) {
  const [tab, setTab] = useState<Sport>(() => (clubSports.some((entry) => entry.sport === sport) ? sport : "football"));
  const [query, setQuery] = useState("");
  // Once picked it has a place among the known ones, so letting go of it does not make it vanish.
  const [met, setMet] = useState<readonly string[]>(value);

  const wanted = plain(query);
  const open = clubSports.find((entry) => entry.sport === tab)!;
  const shown = wanted
    ? clubs.filter((club) => club.sport !== "tennis" && [club.name, club.fullName ?? "", club.shortName].some((name) => plain(name).includes(wanted))).slice(0, 12)
    : [...new Set([...open.popular, ...met])].flatMap((key) => clubByKey(key) ?? []).filter((club) => club.sport === tab);

  function toggle(key: string) {
    if (!met.includes(key)) setMet([...met, key]);
    onChange(value.includes(key) ? value.filter((entry) => entry !== key) : [...value, key]);
  }

  return (
    <div className={styles.picker}>
      <label className={styles.find}>
        <SearchIcon size={20} aria-hidden />
        <input type="search" aria-label="Find a club" placeholder="Find a club" autoComplete="off" spellCheck={false} enterKeyHint="search" value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      <div className={styles.sports} role="group" aria-label="Sport">
        {clubSports.map((entry) => (
          <button key={entry.sport} type="button" aria-pressed={!wanted && entry.sport === tab} onClick={() => { setTab(entry.sport); setQuery(""); }}>{entry.label}</button>
        ))}
      </div>
      {shown.length > 0 ? (
        <div className={styles.grid} role="group" aria-label="Clubs">
          {shown.map((club) => (
            <button key={club.key} type="button" aria-pressed={value.includes(club.key)} aria-label={club.fullName ?? club.name} onClick={() => toggle(club.key)}>
              <span className={styles.crest}><ClubCrest club={club} size={54} /></span>
              <i aria-hidden><CheckIcon size={14} /></i>
              <span>{club.name}</span>
            </button>
          ))}
        </div>
      ) : <p className={styles.none}>No club with that name.</p>}
    </div>
  );
}
