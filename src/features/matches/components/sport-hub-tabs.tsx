"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { flushSync } from "react-dom";

import { MoreIcon, SearchIcon, TrendingUpIcon } from "@statoz/design-system/web";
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
  /** Off where there is nothing for every sport at once. */
  trending?: boolean;
  /** Stands at the end of the bar, where the tools are. */
  aside?: ReactNode;
  /** Adds the search. The bar opens as one when the page came with a query. */
  searchQuery?: string;
  sports?: Sport[];
  /** Sports with a match on right now. */
  live?: Sport[];
};
export const labelFor = (sport: Sport) => sport === "basketball" ? "Basketball" : sportModuleFor(sport).label;

/** At rest the page's light comes through the bar. Once cards pass behind it, it needs a ground of its own. */
export function useStuck(bar: RefObject<HTMLElement | null>) {
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const node = bar.current;
    if (!node || getComputedStyle(node).position !== "sticky") return;
    let watch: IntersectionObserver | undefined, line = 0;
    // The header is not as high on every width, so the line is taken again when a window or a turned tablet changes it.
    const sizes = new ResizeObserver(() => {
      const now = Math.ceil(parseFloat(getComputedStyle(node).top)) + 1;
      // Leaving the page takes the bar away, and that reports one last size, with no place to read.
      if (Number.isNaN(now) || now === line) return;
      line = now;
      watch?.disconnect();
      watch = new IntersectionObserver(([entry]) => setStuck(entry.intersectionRatio < 1), { rootMargin: `-${line}px 0px 0px`, threshold: 1 });
      watch.observe(node);
    });
    sizes.observe(node);
    return () => { sizes.disconnect(); watch?.disconnect(); };
  }, [bar]);
  return stuck;
}

/** Every sport by name, as tabs. A phone has room for one name, so there the chosen sport shows it. */
export function SportHubTabs({ selected, onSelect, onMore, trending = true, aside, searchQuery, sports = matchSportOrder, live = [] }: SportHubTabsProps) {
  const options = trending ? [null, ...sports] : sports;
  const selectedIndex = options.indexOf(selected);

  const [searching, setSearching] = useState(Boolean(searchQuery));
  const searchInput = useRef<HTMLInputElement>(null);
  const searchButton = useRef<HTMLButtonElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const stuck = useStuck(bar);

  useEffect(() => {
    // The narrowest phones scroll the tabs. The chosen one stays whole, also once its font has loaded.
    const list = tabs.current, tab = list?.querySelector<HTMLElement>("[aria-selected=true]");
    if (!list || !tab) return;
    const watch = new ResizeObserver(() => { list.scrollLeft = tab.offsetLeft - (list.clientWidth - tab.clientWidth) / 2; });
    watch.observe(tab);
    watch.observe(list);
    return () => watch.disconnect();
  }, [selectedIndex]);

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
    tabs.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[nextIndex]?.focus();
    onSelect(options[nextIndex]);
  }

  return (
    <>
    {searchQuery !== undefined && <SearchScrim open={searching} onClose={() => closeSearch(false)} />}
    <div ref={bar} className={styles.bar} data-sport-bar data-stuck={stuck || undefined} data-aside={aside ? true : undefined} data-search={searchQuery === undefined ? undefined : searching ? "open" : "closed"}>
      <div className={styles.inner} inert={searching}>
        <div ref={tabs} role="tablist" aria-label="Browse by sport" className={styles.tabs}>
          {options.map((sport, index) => {
            const label = sport ? labelFor(sport) : "Trending";
            const isLive = sport !== null && live.includes(sport);

            return (
              <button
                key={sport ?? "trending"}
                type="button"
                role="tab"
                aria-label={isLive ? `${label}, live now` : label}
                aria-selected={index === selectedIndex}
                tabIndex={index === Math.max(selectedIndex, 0) ? 0 : -1}
                onClick={() => onSelect(sport)}
                onKeyDown={(event) => moveSelection(event, index)}
                style={{ "--i": index } as CSSProperties}
              >
                <span className={styles.icon} data-live={isLive || undefined}>{sport ? <SportIcon sport={sport} size={21} aria-hidden /> : <TrendingUpIcon size={21} aria-hidden />}</span>
                <span className={styles.name}>{label}</span>
              </button>
            );
          })}
        </div>
        <div className={styles.tools}>
          {aside}
          {onMore && <button type="button" onClick={onMore} aria-label="Explore all sports" title="Explore all sports"><MoreIcon size={21} /></button>}
          {searchQuery !== undefined && <button ref={searchButton} type="button" onClick={openSearch} onPointerEnter={prepareSearch} onFocus={prepareSearch} aria-expanded={searching} aria-controls="hub-search" aria-label="Search players, teams and leagues" title="Search players, teams and leagues"><SearchIcon size={21} /></button>}
        </div>
      </div>
      {searchQuery !== undefined && <HubSearch open={searching} initialQuery={searchQuery} input={searchInput} onClose={closeSearch} />}
    </div>
    </>
  );
}
