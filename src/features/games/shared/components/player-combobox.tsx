"use client";

import { useId, useMemo, useRef, useState } from "react";

import { CloseIcon, SearchIcon } from "@statoz/design-system/web";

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
 * Accents are folded the way Guess the Player folds them, so "mbappe" finds
 * Mbappé in every game.
 */

export type ComboboxPlayer = { id: string; name: string; meta?: string };

export function PlayerCombobox<T extends ComboboxPlayer>({
  players,
  excluded,
  onPick,
  label = "Search for a player",
  placeholder = "Type a player’s name",
  disabled = false,
  limit = 8,
  autoFocus = false,
}: {
  players: readonly T[];
  /** Ids that can no longer be picked, e.g. earlier guesses. */
  excluded?: ReadonlySet<string>;
  onPick: (player: T) => void;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  limit?: number;
  autoFocus?: boolean;
}) {
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);

  const needle = normalizeGuessPlayerSearch(query);
  const results = useMemo(() => {
    if (needle.length === 0) return [];
    const matches = players.filter((player) => !excluded?.has(player.id) && normalizeGuessPlayerSearch(player.name).includes(needle));
    // Names that start with the query first, then the rest in their order.
    const starts = matches.filter((player) => normalizeGuessPlayerSearch(player.name).startsWith(needle));
    const rest = matches.filter((player) => !normalizeGuessPlayerSearch(player.name).startsWith(needle));
    return [...starts, ...rest].slice(0, limit);
  }, [players, excluded, needle, limit]);
  const showList = open && !disabled && results.length > 0;
  const noMatch = !disabled && needle.length > 0 && results.length === 0;

  const pick = (player: T) => {
    onPick(player);
    setQuery("");
    setActive(0);
    setOpen(false);
    inputRef.current?.focus();
  };

  return (
    <div className={styles.combobox}>
      <div className={styles.field} data-disabled={disabled || undefined}>
        <SearchIcon size={18} aria-hidden className={styles.icon} />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label={label}
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList ? `${listId}-${active}` : undefined}
          placeholder={placeholder}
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
          onBlur={() => setOpen(false)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              if (showList) event.preventDefault();
              setOpen(false);
              return;
            }
            if (event.key === "Enter") {
              event.preventDefault();
              if (showList && results[active]) pick(results[active]);
              return;
            }
            if (!results.length) return;
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setOpen(true);
              setActive((index) => (index + 1) % results.length);
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setOpen(true);
              setActive((index) => (index - 1 + results.length) % results.length);
            }
          }}
        />
        {query ? (
          <button
            type="button"
            className={styles.clear}
            aria-label="Clear search"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
          >
            <CloseIcon size={18} aria-hidden />
          </button>
        ) : null}
      </div>
      <ul id={listId} role="listbox" aria-label="Matching players" className={styles.list} hidden={!showList}>
        {results.map((player, index) => (
          <li
            key={player.id}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={index === active}
            data-active={index === active || undefined}
            // Picked on pointer-down so the field never loses focus first.
            onMouseDown={(event) => {
              event.preventDefault();
              pick(player);
            }}
            onMouseEnter={() => setActive(index)}
          >
            <span className={styles.name}>{player.name}</span>
            {player.meta ? <span className={styles.meta}>{player.meta}</span> : null}
          </li>
        ))}
      </ul>
      <p className={styles.empty} role="status">
        {noMatch ? "No player matches that name." : ""}
      </p>
    </div>
  );
}
