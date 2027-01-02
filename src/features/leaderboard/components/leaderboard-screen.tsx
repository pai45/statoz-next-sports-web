"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { flushSync } from "react-dom";

import { accentVar, CloseIcon, SearchIcon, TimerIcon } from "@statoz/design-system/web";
import type { FantasyRound } from "@/domain/fantasy";
import { sportModuleFor, sportOrder, type Sport } from "@/domain/sports";
import { AdSlot } from "@/features/ads";
import { useAuthSession, useRequireAuth } from "@/features/auth";
import { SportHubTabs } from "@/features/matches/components/sport-hub-tabs";
import { usePlayerStanding, type PlayerStanding } from "@/features/profile/state/player-standing";
import { gameRegistry } from "@/mocks/games";
import { rivalSeedByName } from "@/mocks/leaderboard";
import { publicAsset } from "@/shared/config";

import { boardIn, neighbours, openBoard } from "../boards";
import { leaderboardCountdown, leaderboardWindow, shortCountdown, type LeaderboardWindow } from "../periods";
import { addsUpMatches, amountIn, searchEntries } from "../scoring";
import { leaderboardHref, normalizeSelection, parseLeaderboardSelection, searchBoardSelection, type LeaderboardSelection } from "../selection";
import { useBoardEntries } from "../state/use-board-entries";
import { useDemoMinute, useLeaderboardClock } from "../state/use-leaderboard-clock";
import type { LeaderboardEntry, MatchesBoard, TournamentScope } from "../types";

import { BoardPicker, Switch } from "./board-picker";
import { LeaderboardDetails } from "./leaderboard-details";
import { PodiumStage } from "./podium-stage";
import { Standings } from "./standings";
import { YourStanding } from "./your-standing";
import styles from "./board.module.css";

/** A whole screen of its own, so it comes when somebody is pressed. */
const RivalDossierOverlay = dynamic(() => import("@/features/profile/components/rival-dossier").then((file) => file.RivalDossierOverlay));

const ranked: readonly (readonly [MatchesBoard, string])[] = [["players", "Players"], ["teams", "Teams"]];
const among: readonly (readonly [MatchesBoard, string])[] = [["players", "All"], ["friends", "Friends"]];
const scopes: readonly (readonly [TournamentScope, string])[] = [["weekly", "Week"], ["season", "Season"], ["allTime", "All time"]];

type Props = { fantasyRounds: readonly FantasyRound[]; searching?: boolean };

/** The ground every state of the page stands on: the sport's arena, lit blue and violet. */
function Hall({ sport }: { sport: Sport }) {
  return <div className={styles.hall} style={{ "--world": `url("${publicAsset(`/assets/backgrounds/hub/${sport}-wide.svg`)}")` } as CSSProperties} aria-hidden />;
}

/** The page before the browser has said which board to open: the podium, still empty. */
export function LeaderboardDoor() {
  return (
    <div className={styles.page}>
      <Hall sport="football" />
      <h1 className="sr-only">Leaderboard</h1>
      <div className={styles.doorBar} />
      <div className={styles.width}><div className={styles.head} /><PodiumStage entries={[]} meta={{ unit: "XP" }} own={{ sport: "football" }} /></div>
    </div>
  );
}

/**
 * LEADERBOARD: where you stand. The sport bar on top, the board's name in
 * lights, the first three on a podium and everyone else on a ladder under it.
 * Your own place stays at the foot of the screen with what it takes to move up.
 */
export function LeaderboardScreen(props: Props) {
  const session = useAuthSession();
  return session.status === "authenticated" ? <PersonalizedLeaderboard {...props} /> : <Leaderboard {...props} />;
}

function PersonalizedLeaderboard(props: Props) {
  return <Leaderboard {...props} player={usePlayerStanding()} authenticated />;
}

function Leaderboard({ player = null, authenticated = false, fantasyRounds, searching = false }: Props & { player?: PlayerStanding | null; authenticated?: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const requireAuth = useRequireAuth();
  const realNow = useLeaderboardClock();
  const demoNow = useDemoMinute();
  const [selection, setSelection] = useState<LeaderboardSelection>(() => (searching ? searchBoardSelection(new URLSearchParams(params.toString())) : parseLeaderboardSelection(params)));
  /** What is being looked for, or null while nobody is looking. */
  const [query, setQuery] = useState<string | null>(searching ? "" : null);
  const [rules, setRules] = useState(false);
  const [rival, setRival] = useState<LeaderboardEntry | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const glass = useRef<HTMLButtonElement>(null);
  const rulesButton = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  // The address says which board is open, so it can be shared and survives a reload.
  const href = leaderboardHref(selection);
  useEffect(() => {
    if (window.location.search !== `?${href.split("?")[1]}`) window.history.replaceState(null, "", `${window.location.pathname}?${href.split("?")[1]}`);
  }, [href, params]);

  // Scoreline and fantasy add up the demo's fixtures, so their weeks run on the demo's calendar.
  const now = addsUpMatches(selection.type) ? demoNow : realNow;
  const { entries, meta, user, isTeamBoard } = useBoardEntries({
    type: selection.type, board: selection.board, scope: selection.scope, mode: selection.mode, leagueId: selection.league, player, fantasyRounds, now,
  });
  const own = useMemo(() => ({ avatarSrc: player?.avatarSrc, frameColor: player?.frameColor, sport: selection.sport }), [player?.avatarSrc, player?.frameColor, selection.sport]);
  const { current } = neighbours(selection);
  const period = now === null ? null : leaderboardWindow(selection.scope, now);
  const looking = query !== null;
  const found = looking && query.trim().length > 1 ? searchEntries(entries, query) : entries;
  const first = useMemo(() => entries.slice(0, 3), [entries]);
  const rest = useMemo(() => entries.slice(3), [entries]);
  const boardKey = `${selection.type}-${current.id}-${selection.board}-${selection.scope}`;

  const update = (next: Partial<LeaderboardSelection>) => setSelection((before) => normalizeSelection({ ...before, ...next }));

  /** Your own place is your profile; a rival's opens theirs. */
  const open = useCallback((entry: LeaderboardEntry) => {
    if (!authenticated) {
      requireAuth({ intent: "compare players", returnTo: href });
      return;
    }
    if (entry.isUser) {
      router.push("/profile");
      return;
    }
    if (!rivalSeedByName(entry.name)) return;
    opener.current = document.activeElement as HTMLElement | null;
    setRival(entry);
  }, [authenticated, href, requireAuth, router]);
  const onOpen = isTeamBoard ? undefined : open;

  function look() {
    // Focus has to follow within the tap, or phones keep the keyboard closed.
    flushSync(() => setQuery(""));
    field.current?.focus();
  }
  function stopLooking() {
    flushSync(() => setQuery(null));
    glass.current?.focus({ preventScroll: true });
  }

  /** Brings your own place into view and lights it up. */
  function showMyPlace() {
    if (looking) flushSync(() => setQuery(null));
    const place = document.querySelector<HTMLElement>("[data-leaderboard-workspace] [data-self]");
    if (!place) return;
    place.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    place.removeAttribute("data-flash");
    void place.offsetWidth;
    place.setAttribute("data-flash", "");
    window.setTimeout(() => place.removeAttribute("data-flash"), 1500);
  }

  const play = selection.type === "games" ? { label: "Play", href: gameRegistry[selection.mode].href } : selection.type === "scoreline" ? { label: "Play", href: "/scoreline" } : { label: selection.type === "fantasy" ? "Play" : "Predict", href: `/?sport=${selection.sport}` };

  return (
    <div className={styles.page} style={{ "--tone": accentVar(sportModuleFor(selection.sport).accent) } as CSSProperties} data-leaderboard-workspace>
      <Hall sport={selection.sport} />
      <h1 className="sr-only">Leaderboard</h1>
      <SportHubTabs trending={false} sports={sportOrder} selected={selection.sport} onSelect={(sport) => sport && update({ sport, ...openBoard(boardIn(sport, current)) })}
        aside={<>
          <Clock period={period} now={now} />
          <button ref={glass} type="button" onClick={looking ? stopLooking : look} aria-expanded={looking} aria-label={isTeamBoard ? "Find a team" : "Find a player"}><SearchIcon size={21} /></button>
        </>} />

      <div className={styles.width}>
        <div className={styles.head}>
          {looking ? (
            <div className={styles.find} role="search">
              <SearchIcon size={20} aria-hidden />
              <input ref={field} type="text" value={query} autoFocus={searching} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Escape") stopLooking(); }}
                aria-label={`Find a ${isTeamBoard ? "team" : "player"} on ${current.name}`} placeholder={isTeamBoard ? "Team" : "Player"} enterKeyHint="search" autoComplete="off" autoCapitalize="none" spellCheck={false} />
              <button type="button" onClick={stopLooking} aria-label="Close the search"><CloseIcon size={20} /></button>
            </div>
          ) : (
            <>
              <BoardPicker selection={selection} onOpen={(board) => update(openBoard(board))} />
              <div className={styles.switches}>
                {selection.type === "matches" ? <Switch label="Ranked" options={ranked} value={selection.board} onChange={(board) => update({ board })} /> : null}
                {selection.type === "scoreline" && authenticated ? <Switch label="Players" options={among} value={selection.board} onChange={(board) => update({ board })} /> : null}
                <Switch label="Time" options={addsUpMatches(selection.type) ? scopes.slice(0, 2) : scopes} value={selection.scope} onChange={(scope) => update({ scope })} />
              </div>
            </>
          )}
        </div>

        <section key={boardKey} aria-label={`${current.name} board`}>
          {looking ? (
            <>
              <p className="sr-only" role="status">{found.length} found</p>
              {found.length ? <Standings entries={found} meta={meta} own={own} onOpen={onOpen} /> : <p className={styles.none}>Nobody called “{query.trim()}” on this board</p>}
            </>
          ) : (
            <>
              <PodiumStage entries={first} meta={meta} own={own} onOpen={onOpen} />
              {rest.length ? <Standings entries={rest} meta={meta} own={own} onOpen={onOpen} /> : null}
              {entries.length === 0 && now !== null ? (
                <div className={styles.empty}>
                  <p>Nobody is on this board yet</p>
                  <Link className={styles.key} href={play.href}>{selection.type === "games" ? play.label : "Find a match"}</Link>
                </div>
              ) : null}
              {selection.board === "friends" && entries.length === 1 ? <div className={styles.empty}><Link className={styles.key} href="/friends">Add friends</Link></div> : null}
            </>
          )}
        </section>

        {user && !looking ? <YourStanding entry={user} entries={entries} meta={meta} own={own} board={boardKey} play={isTeamBoard ? undefined : play} onShow={showMyPlace} /> : null}
        <button ref={rulesButton} type="button" className={styles.quiet} onClick={() => setRules(true)} aria-haspopup="dialog">How ranking works</button>
        {entries.length ? <AdSlot placement="leaderboard-feed" /> : null}
      </div>

      {rules ? <LeaderboardDetails selection={selection} name={current.name} period={period} comparison={meta.comparison} anchor={rulesButton} onClose={() => setRules(false)} /> : null}
      {rival && authenticated ? <RivalDossierOverlay name={rival.name} rank={rival.rank} board={current.name} score={meta.unit === "XP" ? undefined : amountIn(meta.unit, rival.score)} userRank={user?.rank}
        onClose={() => { setRival(null); requestAnimationFrame(() => opener.current?.focus()); }} /> : null}
    </div>
  );
}

/** How long this board has left, at the end of the sport bar like the one in Quiz. An all-time board has no clock. */
function Clock({ period, now }: { period: LeaderboardWindow | null; now: number | null }) {
  if (now === null || !period?.end) return null;
  const left = leaderboardCountdown(period.end, now);
  return (
    <span className={styles.clock} title={`A new board in ${left}`}>
      <TimerIcon size={18} aria-hidden /><span className="sr-only">A new board in {left}</span><span aria-hidden>{shortCountdown(period.end, now)}</span>
    </span>
  );
}
