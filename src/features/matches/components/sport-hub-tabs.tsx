"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";

import { accentVar, MoreIcon, SearchIcon, TrendingUpIcon } from "@statoz/design-system/web";
import { sportModuleFor, matchSportOrder, type Sport } from "@/domain/sports";
import { HubSearch, keepSearch, prepareSearch, SearchScrim } from "./hub-search";
import { SportIcon } from "./sport-icon";
import styles from "./sport-hub-tabs.module.css";

/** null shows the editorial feed; a sport narrows the fixtures. */
export type SportHubSelection = Sport | null;
export type SportHubTabsProps = {
  selected: SportHubSelection;
  onSelect: (selection: SportHubSelection) => void;
  onMore?: () => void;
  /** Adds the search. The bar opens as one when the page came with a query. */
  searchQuery?: string;
  sports?: Sport[];
};
export const labelFor = (sport: Sport) => sport === "basketball" ? "Basketball" : sportModuleFor(sport).label;

/** The dashboard's outlined sport chips, with every Sports destination available. */
export function SportHubTabs({ selected, onSelect, onMore, searchQuery, sports = matchSportOrder }: SportHubTabsProps) {
  const options = [null, ...sports];
  const selectedIndex = options.indexOf(selected);
  const accent = accentVar(selected ? sportModuleFor(selected).accent : "cyan");

  const [searching, setSearching] = useState(Boolean(searchQuery));
  const searchInput = useRef<HTMLInputElement>(null);
  const searchButton = useRef<HTMLButtonElement>(null);

  function openSearch() {
    // Focus has to follow within the tap, or phones keep the keyboard closed.
    flushSync(() => setSearching(true));
    searchInput.current?.focus({ preventScroll: true });
  }
  function closeSearch(refocus: boolean) {
    flushSync(() => setSearching(false));
    keepSearch("");
    if (refocus) searchButton.current?.focus({ preventScroll: true });
  }

  function moveSelection(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const lastIndex = options.length - 1;
    let nextIndex: number;

    switch (event.key) {
      case "ArrowRight": nextIndex = (index + 1) % options.length; break;
      case "ArrowLeft": nextIndex = (index + lastIndex) % options.length; break;
      case "Home": nextIndex = 0; break;
      case "End": nextIndex = lastIndex; break;
      default: return;
    }

    event.preventDefault();
    const tabs = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    tabs?.[nextIndex]?.focus();
    onSelect(options[nextIndex]);
  }

  return (
    <>
    {searchQuery !== undefined && <SearchScrim open={searching} onClose={() => closeSearch(false)} />}
    <div className={styles.bar} data-search={searchQuery === undefined ? undefined : searching ? "open" : "closed"}>
      <div className={styles.inner} inert={searching}>
        <div role="tablist" aria-label="Browse by sport" className={styles.chips}>
          {options.map((sport, index) => {
            const label = sport ? labelFor(sport) : "Trending";
            const active = index === selectedIndex;

            return (
              <button
                key={sport ?? "trending"}
                type="button"
                role="tab"
                aria-label={label}
                title={label}
                aria-selected={active}
                tabIndex={index === Math.max(selectedIndex, 0) ? 0 : -1}
                onClick={() => onSelect(sport)}
                onKeyDown={(event) => moveSelection(event, index)}
                className={styles.chip}
                data-active={active || undefined}
                style={{ "--filter-chip-accent": accent, "--i": index } as CSSProperties}
              >
                {sport ? <SportIcon sport={sport} size={21} aria-hidden /> : <TrendingUpIcon size={21} aria-hidden />}
              </button>
            );
          })}
        </div>
        <div className={styles.tools}>
          {onMore && <button type="button" onClick={onMore} aria-label="Explore all sports" title="Explore all sports"><MoreIcon size={21} /></button>}
          {searchQuery !== undefined && <button ref={searchButton} type="button" onClick={openSearch} onPointerEnter={prepareSearch} onFocus={prepareSearch} aria-expanded={searching} aria-controls="hub-search" aria-label="Search players, teams and leagues" title="Search players, teams and leagues"><SearchIcon size={21} /></button>}
        </div>
      </div>
      {searchQuery !== undefined && <HubSearch open={searching} initialQuery={searchQuery} input={searchInput} onClose={closeSearch} />}
    </div>
    </>
  );
}
