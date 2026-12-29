"use client";

import { useRef, useState, type KeyboardEvent, type MouseEvent, type RefObject } from "react";
import { CloseIcon, SearchIcon } from "@statoz/design-system/web";
import { loadPlayerData } from "@/features/players/state/player-data";
import { HubSearchResults } from "./hub-search-results";
import styles from "./hub-search.module.css";

/** Fetches the lists while the pointer is still on its way. */
export function prepareSearch() {
  loadPlayerData("people");
  loadPlayerData("teams");
}
/** Keeps the search in the address, so coming back from a result reopens it. */
export function keepSearch(query: string) {
  const params = new URLSearchParams(window.location.search);
  if ((params.get("q") ?? "") === query) return;
  if (query) params.set("q", query); else params.delete("q");
  window.history.replaceState(null, "", window.location.pathname + (params.size ? "?" + params : ""));
}

/** The search the sport bar turns into: the field fills the bar and the results drop from it. */
export function HubSearch({ open, initialQuery, input, onClose }: { open: boolean; initialQuery: string; input: RefObject<HTMLInputElement | null>; onClose: (refocus: boolean) => void }) {
  const [query, setQuery] = useState(initialQuery);
  // The panel folds away with its content, then forgets it.
  const [shown, setShown] = useState(open);
  if (open && !shown) setShown(true);
  const root = useRef<HTMLDivElement>(null);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") { event.preventDefault(); onClose(true); return; }
    const links = [...root.current!.querySelectorAll<HTMLElement>("[data-results] :is(a, button)")];
    const at = links.indexOf(document.activeElement as HTMLElement);
    if (event.key === "Enter" && event.target === input.current) { event.preventDefault(); if (query.trim().length > 1) root.current!.querySelector<HTMLElement>("[data-results] [data-hit]")?.click(); }
    else if (event.key === "ArrowDown") { event.preventDefault(); links[Math.min(at + 1, links.length - 1)]?.focus(); }
    else if (event.key === "ArrowUp" && at >= 0) { event.preventDefault(); (at ? links[at - 1] : input.current)?.focus(); }
  }
  function onClickCapture(event: MouseEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest("a[href]")) keepSearch(query.trim());
  }

  return <div ref={root} id="hub-search" role="search" className={styles.search} data-open={open || undefined} inert={!open} onKeyDown={onKeyDown}
      onBlur={event => { if (open && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) onClose(false); }}
      onTransitionEnd={event => { if (!open && event.target === event.currentTarget) { setShown(false); setQuery(""); } }}>
      <div className={styles.track}>
        <SearchIcon size={21} className={styles.glass} aria-hidden />
        <input ref={input} type="search" className={styles.input} value={query} onChange={event => setQuery(event.target.value)} aria-label="Search players, teams and leagues"
          placeholder="Players, teams, leagues" enterKeyHint="search" autoComplete="off" autoCapitalize="none" spellCheck={false} />
        {query && <button type="button" className={styles.clear} onClick={() => { setQuery(""); input.current?.focus(); }}>Clear</button>}
        <button type="button" className={styles.close} onClick={() => onClose(true)} aria-label="Close search"><CloseIcon size={21} aria-hidden /></button>
      </div>
      <span className={styles.line} aria-hidden />
      <div className={styles.panel} data-results onClickCapture={onClickCapture}>{shown && <HubSearchResults query={query} />}</div>
    </div>;
}

/** Dims the page behind an open search. It sits beside the bar, not in it, so the bar stays bright. */
export function SearchScrim({ open, onClose }: { open: boolean; onClose: () => void }) {
  return <div className={styles.scrim} data-open={open || undefined} onClick={onClose} aria-hidden />;
}
