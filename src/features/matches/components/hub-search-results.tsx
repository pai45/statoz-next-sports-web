"use client";

import Link from "next/link";
import { useDeferredValue, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { ChevronRightIcon, PersonSearchIcon, SwapHorizIcon } from "@statoz/design-system/web";
import type { SportMatch } from "@/domain/matches";
import { callName, playerPath, searchPlayers, thousands, type PlayerSummary } from "@/domain/players";
import { sportModuleFor, type Sport } from "@/domain/sports";
import { Portrait } from "@/features/players/components/identity";
import { usePlayerData } from "@/features/players/state/player-data";
import { usePlayerLists } from "@/features/players/state/player-list-store";
import { motorsportWeekendFor } from "@/mocks/matches";
import { kickoffClock } from "../editorial-format";
import { leaguesForQuery, matchesForQuery, teamsForQuery, type SearchDirectory } from "../match-search";
import { useBrowserTimeZone, useClockFormat } from "../use-browser-time-zone";
import { SportIcon } from "./sport-icon";
import { TeamBadge } from "./team-badge";
import styles from "./hub-search-results.module.css";

const tint = (sport: Sport, i = 0) => ({ "--sport": `var(--ds-color-accent-${sportModuleFor(sport).accent})`, "--i": Math.min(i, 8) }) as CSSProperties;

/** What the bar's search finds, or a few ways in before anything is typed. */
export function HubSearchResults({ query }: { query: string }) {
  const asked = useDeferredValue(query.trim().toLocaleLowerCase());
  const { data: [people, directory], failed, retry } = usePlayerData<[PlayerSummary[], SearchDirectory]>("people", "teams");
  const found = useMemo(() => asked.length < 2 ? undefined : {
    players: people ? searchPlayers(people, asked) : [], matches: matchesForQuery(asked),
    teams: directory ? teamsForQuery(asked, directory).slice(0, 3) : [], leagues: directory ? leaguesForQuery(asked, directory).slice(0, 2) : [],
  }, [asked, people, directory]);
  if (!found) return <div className={styles.results}><WaysIn people={people} directory={directory} /></div>;

  const { players, matches, teams, leagues } = found;
  const waiting = !failed && (!people || !directory), places = teams.length + leagues.length, side = places + players.length > 0 || waiting;
  const leagueRows = leagues.map((league, i) => <li key={league.id} style={tint(league.sport, i)}><Link data-hit prefetch={false} className={styles.row} href={`/leagues/${league.id}`}>
      <span className={styles.mark}><SportIcon sport={league.sport} size={24} aria-hidden /></span><Text title={league.name} note={sportModuleFor(league.sport).label} /><ChevronRightIcon size={15} aria-hidden /></Link></li>);
  const teamRows = teams.map(({ league, sport, team }, i) => <li key={league + team.id} style={tint(sport, i)}><Link data-hit prefetch={false} className={styles.row} href={`/leagues/${league}/teams/${team.id}`}>
      <span className={styles.mark} aria-hidden><TeamBadge team={team} size={36} /></span><Text title={team.name} note={directory?.leagues.find(l => l.id === league)?.name} /><ChevronRightIcon size={15} aria-hidden /></Link></li>);
  return <div className={styles.results}>
    <p className="sr-only" role="status">{waiting ? "Searching" : `${players.length} players, ${places} teams and leagues, ${matches.length} matches`}</p>
    <div className={styles.columns} data-split={side && matches.length > 0 || undefined}>
      {side && <div>
        {waiting && <div className={styles.wait} aria-hidden><i /><i /><i /></div>}
        {places > 0 && <section><Head title={teams.length ? leagues.length ? "Teams and leagues" : "Teams" : "Leagues"} />
          <ul className={styles.rows}>
            {teams[0]?.rank === 0 ? [teamRows, leagueRows] : [leagueRows, teamRows]}
          </ul></section>}
        {players.length > 0 && <section><Head title="Players">{players.length > 5 && <Link prefetch={false} href={"/players?q=" + encodeURIComponent(query.trim())}>All {players.length}<ChevronRightIcon size={15} aria-hidden /></Link>}</Head>
          <ul className={styles.rows}>{players.slice(0, 5).map((p, i) => <li key={p.sport + p.id} style={tint(p.sport, places + i)}><Link data-hit prefetch={false} className={styles.row} href={playerPath(p.sport, p.id)}>
            <span className={styles.face}><Portrait p={p} /></span><Text title={p.name} note={[p.teams[0]?.team || p.country, p.role].filter(Boolean).join(" · ")} />
            {p.metric && p.value !== undefined && <span className={styles.stat}><b>{thousands(p.value)}</b><small>{p.metric}</small></span>}</Link></li>)}</ul></section>}
      </div>}
      {matches.length > 0 && <Matches key={asked} matches={matches} from={places + Math.min(players.length, 5) > 3 ? 1 : 0} />}
    </div>
    {failed ? <p className={styles.note} role="alert">Players didn’t load.<button type="button" onClick={retry}>Try again</button></p>
      : !waiting && !matches.length && !side && <p className={styles.note}>No results for “{query.trim()}”<Link prefetch={false} href="/players">All players</Link></p>}
  </div>;
}

function Head({ title, children }: { title: string; children?: ReactNode }) {
  return <div className={styles.head}><h2>{title}</h2>{children}</div>;
}
function Text({ title, note }: { title: string; note?: string }) {
  return <span className={styles.text}><strong>{title}</strong>{note && <small>{note}</small>}</span>;
}

function Matches({ matches, from }: { matches: SportMatch[]; from: number }) {
  const [all, setAll] = useState(false);
  const zone = useBrowserTimeZone(), clock = useClockFormat();
  const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: zone });
  return <div><section><Head title="Matches">{matches.length > 6 && !all && <button type="button" onClick={() => setAll(true)}>Show all {matches.length}</button>}</Head>
    <ul className={styles.rows}>{(all ? matches : matches.slice(0, 6)).map((match, i) => {
      const weekend = motorsportWeekendFor(match), live = match.status === "live", next = match.status === "scheduled";
      return <li key={match.id} style={tint(match.sport, from + i)}><Link data-hit prefetch={false} className={`${styles.row} ${styles.match}`} href={`/matches/${match.id}`}>
        <span className={styles.when} data-live={live || undefined}><b>{live ? match.sport === "football" && match.liveMinute != null ? `${match.liveMinute}′` : "Live" : next ? kickoffClock(match.kickoff, zone, clock) : match.leagueLabel}</b>
          <small>{live ? match.leagueLabel : day(match.kickoff)}</small></span>
        {weekend ? <Text title={weekend.title} note={weekend.circuit} /> : <span className={styles.sides}>{([[match.home, match.homeScore], [match.away, match.awayScore]] as const).map(([team, score]) =>
          <span key={team.id}><span aria-hidden><TeamBadge team={team} size={24} /></span><em>{team.name}</em>{!next && score != null && <b>{String(score).replace(/\s*\(.*/, "")}</b>}</span>)}</span>}
      </Link></li>;
    })}</ul></section></div>;
}

function WaysIn({ people, directory }: { people?: PlayerSummary[]; directory?: SearchDirectory }) {
  const { followed, recent } = usePlayerLists();
  const known = useMemo(() => new Map(people?.map(p => [p.sport + "/" + p.id, p])), [people]);
  const faces = [...new Set([...recent, ...followed])].flatMap(key => known.get(key) ?? []).slice(0, 12);
  return <>
    {faces.length > 0 && <><Head title={recent.length ? "Recent" : "Following"} /><ul className={styles.faces}>{faces.map((p, i) => <li key={p.sport + p.id} style={tint(p.sport, i)}><Link prefetch={false} href={playerPath(p.sport, p.id)}>
      <span className={styles.face}><Portrait p={p} /></span><span>{callName(p.sport, p.name)}</span></Link></li>)}</ul></>}
    <ul className={styles.links}>
      <li><Link prefetch={false} href="/players"><PersonSearchIcon size={18} aria-hidden />All players</Link></li>
      <li><Link prefetch={false} href="/players/compare"><SwapHorizIcon size={18} aria-hidden />Compare</Link></li>
      {directory?.leagues.slice(0, 8).map(league => <li key={league.id} style={tint(league.sport)}><Link prefetch={false} href={`/leagues/${league.id}`}>
        <SportIcon sport={league.sport} size={18} aria-hidden />{league.name.length > 14 ? league.shortCode : league.name}</Link></li>)}
    </ul>
  </>;
}
