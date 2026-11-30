"use client";

import type { CSSProperties, KeyboardEvent } from "react";

import { accentVar, MoreIcon, SearchIcon, TrendingUpIcon } from "@statoz/design-system/web";
import { sportModuleFor, matchSportOrder, type Sport } from "@/domain/sports";
import { SportIcon } from "./sport-icon";
import styles from "./sport-hub-tabs.module.css";

/** null shows the editorial feed; a sport narrows the fixtures. */
export type SportHubSelection = Sport | null;
export type SportHubTabsProps = {
  selected: SportHubSelection;
  onSelect: (selection: SportHubSelection) => void;
  onMore?: () => void;
  onSearch?: () => void;
  sports?: Sport[];
};
const labelFor = (sport: Sport) => sport === "basketball" ? "Basketball" : sportModuleFor(sport).label;

/** The dashboard's outlined sport chips, with every Sports destination available. */
export function SportHubTabs({ selected, onSelect, onMore, onSearch, sports = matchSportOrder }: SportHubTabsProps) {
  const options = [null, ...sports];
  const selectedIndex = options.indexOf(selected);
  const accent = accentVar(selected ? sportModuleFor(selected).accent : "cyan");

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
    <div className={styles.bar}>
      <div className={styles.inner}>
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
                style={{ "--filter-chip-accent": accent } as CSSProperties}
              >
                {sport ? <SportIcon sport={sport} size={21} aria-hidden /> : <TrendingUpIcon size={21} aria-hidden />}
              </button>
            );
          })}
        </div>
        <div className={styles.tools}>
          {onMore && <button type="button" onClick={onMore} aria-label="Explore all sports" title="Explore all sports"><MoreIcon size={21} /></button>}
          {onSearch && <button type="button" onClick={onSearch} aria-label="Search teams and leagues" title="Search teams and leagues"><SearchIcon size={21} /></button>}
        </div>
      </div>
    </div>
  );
}
