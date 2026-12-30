"use client";

import { useEffect, useId, useMemo, useRef, useState, type RefObject } from "react";

import { CloseIcon, Monogram, SearchIcon } from "@statoz/design-system/web";

import { normalizeGuessPlayerSearch } from "../../guess-player/engine/normalize";
import styles from "./player-combobox.module.css";

/**
 * A player search for the daily games where picking a name is the guess.
 *
 * It is a combobox, not a free-text field: only the names offered are valid,
 * so the list is the input. Arrow keys move through it, Enter picks the
 * highlighted name, Escape closes it; a screen reader hears the options and
 * which one is active. Picking clears the field for the next guess.
 *
 * A game can show portraits beside the names, match on more than the name
 * (`keywords`), and keep used names in the list with a word on why they cannot
 * be picked again.
 *
 * Accents are folded the way Guess the Player folds them, so "mbappe" finds
 * Mbappé in every game.
 */

export type ComboboxPlayer = {
  id: string;
  name: string;
  meta?: string;
  /** Portrait address; null shows initials. Leave it out for a list of names only. */
  thumb?: string | null;
  /** Other words that find this player from their first letters, e.g. a club. */
  keywords?: string;
};

export function PlayerCombobox<T extends ComboboxPlayer>({
  players,
  excluded,
  onPick,
  label = "Search for a player",
  placeholder = "Type a player’s name",
  openPlaceholder = placeholder,
  disabled = false,
  limit = 8,
  autoFocus = false,
  excludedLabel,
  noMatchText = "No player matches that name.",
  inline = false,
  inputRef,
  onOpenChange,
}: {
  players: readonly T[];
  /** Ids that can no longer be picked, e.g. earlier guesses. */
  excluded?: ReadonlySet<string>;
  onPick: (player: T) => void;
  label?: string;
  placeholder?: string;
  /** The placeholder once the field is being used, when that should say something else. */
  openPlaceholder?: string;
  disabled?: boolean;
  limit?: number;
  autoFocus?: boolean;
  /** Keeps excluded names in the list, greyed out with this word: "Guessed". */
  excludedLabel?: string;
  noMatchText?: string;
  /** The list opens in the page under the field instead of floating over it, and a pick by hand leaves the field, which puts a phone's keyboard away. */
  inline?: boolean;
  /** The field itself, for a screen with another way to open the search. */
  inputRef?: RefObject<HTMLInputElement | null>;
  /** Told when the list opens and closes. */
  onOpenChange?: (open: boolean) => void;
}) {
  const listId = useId();
  const ownRef = useRef<HTMLInputElement>(null);
  const field = inputRef ?? ownRef;
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  useEffect(() => onOpenChange?.(open), [open, onOpenChange]);

  const needle = normalizeGuessPlayerSearch(query);
  const results = useMemo(() => {
    if (needle.length === 0) return [];
    // Names that start with the query first, then names with it inside, then other words.
    const ranked: T[][] = [[], [], []];
    for (const player of players) {
      if (!excludedLabel && excluded?.has(player.id)) continue;
      const name = normalizeGuessPlayerSearch(player.name);
      if (name.startsWith(needle)) ranked[0].push(player);
      else if (name.includes(needle)) ranked[1].push(player);
      else if (player.keywords && ` ${normalizeGuessPlayerSearch(player.keywords)}`.includes(` ${needle}`)) ranked[2].push(player);
    }
    return ranked.flat().slice(0, limit);
  }, [players, excluded, excludedLabel, needle, limit]);
  const showList = open && !disabled && results.length > 0;
  const noMatch = !disabled && needle.length > 0 && results.length === 0;

  const pick = (player: T, byHand: boolean) => {
    if (excluded?.has(player.id)) return;
    onPick(player);
    setQuery("");
    setActive(0);
    setOpen(false);
    if (inline && (byHand || window.matchMedia("(pointer: coarse)").matches)) field.current?.blur();
    else field.current?.focus();
  };

  /** Moves the highlight and keeps it in sight. */
  const move = (step: number) => {
    const next = (active + step + results.length) % results.length;
    setOpen(true);
    setActive(next);
    document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: "nearest" });
  };

  return (
    <div className={styles.combobox} data-inline={inline || undefined} data-open={open || undefined}>
      <div className={styles.field} data-disabled={disabled || undefined}>
        <SearchIcon size={18} aria-hidden className={styles.icon} />
        <input
          ref={field}
          type="text"
          role="combobox"
          aria-label={label}
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList ? `${listId}-${active}` : undefined}
          placeholder={open ? openPlaceholder : placeholder}
          autoComplete="off"
          spellCheck={false}
          // Only where the field is the whole screen's purpose.
          autoFocus={autoFocus}
          disabled={disabled}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              if (showList) event.preventDefault();
              setOpen(false);
              return;
            }
            if (event.key === "Enter") {
              event.preventDefault();
              if (showList && results[active]) pick(results[active], false);
              return;
            }
            if (!results.length) return;
            if (event.key === "ArrowDown") {
              event.preventDefault();
              move(1);
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              move(-1);
            }
          }}
        />
        {query || (inline && open) ? (
          <button
            type="button"
            className={styles.clear}
            aria-label={query ? "Clear search" : "Close search"}
            // The field keeps focus on the way down, or the list would close under the press.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              if (!query) return field.current?.blur();
              setQuery("");
              field.current?.focus();
            }}
          >
            <CloseIcon size={18} aria-hidden />
          </button>
        ) : null}
      </div>
      <ul id={listId} role="listbox" aria-label="Matching players" className={styles.list} hidden={!showList} onMouseDown={(event) => event.preventDefault()}>
        {results.map((player, index) => (
          <li
            key={player.id}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={index === active}
            aria-disabled={excluded?.has(player.id) || undefined}
            data-active={index === active || undefined}
            // Picked on pointer-down so the field never loses focus first.
            onMouseDown={(event) => {
              event.preventDefault();
              pick(player, true);
            }}
            onMouseEnter={() => setActive(index)}
          >
            {player.thumb === undefined ? null : player.thumb ? (
              // eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized webp portraits
              <img className={styles.thumb} src={player.thumb} alt="" width={36} height={36} loading="lazy" />
            ) : (
              <Monogram name={player.name} accent="var(--arena-accent)" size={36} />
            )}
            <span className={styles.name}>{player.name}</span>
            {excluded?.has(player.id) ? <span className={styles.meta}>{excludedLabel}</span> : player.meta ? <span className={styles.meta}>{player.meta}</span> : null}
          </li>
        ))}
      </ul>
      <p className={styles.empty} role="status">
        {noMatch ? noMatchText : ""}
      </p>
    </div>
  );
}
