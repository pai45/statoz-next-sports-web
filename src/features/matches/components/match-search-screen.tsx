"use client";

import Link from "next/link";
import { useMemo, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { searchPlayers } from "@/domain/players";
import { PlayerSearchResults, usePeople } from "@/features/players";

import {
  AccentPanel,
  ArrowLeftIcon,
  BoltIcon,
  NoDataState,
  RadarIcon,
  SearchField,
  SearchIcon,
  SignalOffIcon,
  TrophyIcon,
} from "@statoz/design-system/web";
import { sportModuleFor } from "@/domain/sports";

import { groupsForQuery, type MatchSearchGroup } from "../match-search";
import { SportFixtureCard } from "./sport-fixture-card";
import { SportIcon } from "./sport-icon";

/** Preserve the search when returning from a player or fixture. */
export function MatchSearchScreen() {
  const query = useSearchParams().get("q") ?? "";
  function setQuery(value:string) {
    window.history.replaceState(null,"",window.location.pathname+(value?"?q="+encodeURIComponent(value):""));
  }
  const inputRef = useRef<HTMLInputElement>(null);
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const players = usePeople(normalizedQuery.length >= 2);
  const found = useMemo(() => normalizedQuery.length < 2 || !players ? [] : searchPlayers(players,normalizedQuery), [players,normalizedQuery]);
  const groups = useMemo(
    () => normalizedQuery.length < 2 ? [] : groupsForQuery(normalizedQuery),
    [normalizedQuery],
  );
  const fixtureCount = groups.reduce(
    (total, group) => total + group.fixtures.length,
    0,
  );

  return (
    <section className="flex min-h-0 flex-1 flex-col">
      <header className="shrink-0 border-b border-line-muted bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex min-h-16 w-full max-w-6xl items-center px-2 sm:px-4">
          <Link
            href="/"
            aria-label="Back to matches"
            title="Back to matches"
            className="grid size-11 shrink-0 place-items-center text-cyan transition-colors hover:brightness-125"
          >
            <ArrowLeftIcon size={22} />
          </Link>
          <span aria-hidden className="mr-2 font-display text-xl font-black text-cyan">/</span>
          <div className="min-w-0">
            <h1 className="truncate font-display text-lg font-black leading-none tracking-wide">
              SPORTS SEARCH
            </h1>
            <p className="mt-1 truncate font-display text-2xs font-extrabold tracking-ultra text-muted">
              {"// PLAYERS, TEAMS, LEAGUES + RACES"}
            </p>
          </div>
        </div>
      </header>

      <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col">
        <div className="shrink-0 px-4 pb-2 pt-4 sm:px-6">
          <SearchField
            ref={inputRef}
            label="Search players, teams, leagues, and race weekends"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onClear={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            autoFocus
            enterKeyHint="search"
            placeholder="Search player, team, league or race"
          />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-2 sm:px-6">
          <PlayerSearchResults found={found} query={query}/>
          {normalizedQuery.length === 0 ? (
            <NoDataState
              icon={RadarIcon}
              spark={SearchIcon}
              title="Find your sport"
              message="Search for a player, team, league, race weekend or circuit."
              className="min-h-56"
            />
          ) : normalizedQuery.length < 2 ? (
            <NoDataState
              icon={SearchIcon}
              spark={BoltIcon}
              title="Add one more signal"
              message="Enter at least two characters to start searching the fixture network."
              className="min-h-56"
            />
          ) : groups.length === 0 ? found.length || !players ? null : (
            <NoDataState
              icon={SignalOffIcon}
              spark={RadarIcon}
              title="No results"
              message={`No player or fixture matches “${query.trim()}”. Try a player, team, league or race.`}
              className="min-h-56"
            />
          ) : (
            <div aria-live="polite">
              <div className="mb-4 flex min-h-8 items-center gap-2.5">
                <h2 className="shrink-0 font-display text-2xs font-black tracking-max text-cyan">
                  FIXTURES
                </h2>
                <span aria-hidden className="h-px flex-1 bg-line-muted" />
                <span className="ds-tabular shrink-0 font-display text-2xs font-extrabold tracking-wide text-muted">
                  {groups.length} ENTITIES {"//"} {fixtureCount} FIXTURES
                </span>
              </div>

              <div className="flex flex-col gap-5">
                {groups.map((group) => (
                  <section key={`${group.kind}-${group.key}`}>
                    <SearchGroupHeader group={group} />
                    <ul className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                      {group.fixtures.map((match) => (
                        <li key={match.id}>
                          <SportFixtureCard match={match} />
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function SearchGroupHeader({ group }: { group: MatchSearchGroup }) {
  const sport = sportModuleFor(group.sport);
  return (
    <AccentPanel accent={group.accent}>
      <div className="flex min-h-15 items-center gap-2.5 px-3 py-2.5">
        <span className="shrink-0" style={{ color: group.accent }}>
          {group.kind === "league" ? (
            <TrophyIcon size={21} />
          ) : (
            <SportIcon sport={group.sport} size={21} />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-2xs font-extrabold tracking-wide text-muted">
            {group.kind.toUpperCase()} {"//"} {sport.label.toUpperCase()}
          </p>
          <h3 className="mt-1 truncate font-display text-md font-black tracking-label">
            {group.title.toUpperCase()}
          </h3>
        </div>
        <span
          className="ds-tabular shrink-0 font-display text-2xs font-black tracking-label"
          style={{ color: group.accent }}
        >
          {group.code.toUpperCase()} {"//"} {group.fixtures.length}
        </span>
      </div>
    </AccentPanel>
  );
}
