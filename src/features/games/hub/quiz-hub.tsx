"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

import { accentVar, FlameIcon, MenuBookIcon, TimerIcon } from "@statoz/design-system/web";
import { sportOrder, type Sport } from "@/domain/sports";
import { AdSlot } from "@/features/ads";
import { AllSportsSelector, type SportSelectorCount } from "@/features/matches/components/all-sports-selector";
import { SportHubTabs } from "@/features/matches/components/sport-hub-tabs";
import { useHomeHubTheme } from "@/features/shell/components/home-hub-surface";
import { currentStreak, useIsStreakHydrated, useStreakSnapshot } from "@/features/streaks/state/streak-store";
import { dailyGamesFor, gameCountForSport, gameRegistry, quizPathsGameFor, sportForGame } from "@/mocks/games";
import { usePrefersReducedMotion } from "@/shared/hooks";

import { GameScene } from "../components/game-scenes";
import { dailyNumberFor, dayIndexFor } from "../daily/day";
import { useDailyBoard, type DailyBoard, type DailyCardStatus } from "../daily/daily-status";
import { sportNames } from "../daily/share";
import { useDailyCountdown } from "../daily/use-countdown";
import type { GameId } from "../types";
import styles from "./hub.module.css";
import { PlayMark, QuizCover, worldUrl } from "./quiz-cover";
import { QuizContinue, QuizPaths } from "./quiz-paths";
import { hubHref } from "./links";

/**
 * The QUIZ tab, laid out like a games console.
 *
 * A spotlight shows one of today's games over its sport's world, with the
 * day's lineup of covers beneath it; hovering or focusing a cover previews it
 * there, and the spotlight moves on by itself while nobody is browsing. Below,
 * ALL offers each sport's quiz paths, and a sport's page adds its save slot
 * and level select.
 *
 * Copy is kept to what the UI cannot say itself: the selected tab names the
 * sport, the badges carry status, and the covers carry the titles, so none of
 * those are repeated in words.
 */

const rotateMs = 9000;

export function QuizHub({ sport }: { sport: Sport | null }) {
  const publishTheme = useHomeHubTheme();
  useLayoutEffect(() => publishTheme(sport ?? "trending"), [sport, publishTheme]);

  const { countdown, dayKey } = useDailyCountdown();
  const board = useDailyBoard(dayKey);
  const streakSnapshot = useStreakSnapshot();
  const streakReady = useIsStreakHydrated();
  const streak = streakReady ? currentStreak(streakSnapshot, "overall") : null;
  const [paused, setPaused] = useState(false);
  const router = useRouter();
  const [selectorOpen, setSelectorOpen] = useState(false);
  const counts = Object.fromEntries(sportOrder.map((item) => [item, { total: gameCountForSport(item) }])) as Record<Sport, SportSelectorCount>;
  const go = (selection: Sport | null) => router.push(hubHref(selection), { scroll: false });

  const lineup = lineupFor(sport, board, dayKey);
  const totals = (sport ? [sport] : sportOrder).reduce(
    (sum, item) => {
      const { done, total } = board.progressFor(item);
      return { done: sum.done + done, total: sum.total + total };
    },
    { done: 0, total: 0 },
  );

  return (
    <div className={styles.dashboard} data-paused={paused || undefined}>
      <Ambient />
      {/* The same sport bar as Matches, so the two tabs browse sports alike.
          Trending is the every-sport view. */}
      <SportHubTabs selected={sport} sports={sportOrder} onSelect={go} onMore={() => setSelectorOpen(true)} />
      <Spotlight
        sport={sport}
        lineup={lineup}
        board={board}
        dayKey={dayKey}
        streak={streak}
        countdown={countdown}
        totals={totals}
        paused={paused}
        onTogglePause={() => setPaused((value) => !value)}
      />
      <div className={styles.content}>
        {sport === null ? <AllPaths /> : <SportSections sport={sport} />}
        <Shortcuts />
        <AdSlot placement="home-feed" />
      </div>
      <AllSportsSelector
        open={selectorOpen}
        mode="games"
        selected={sport}
        counts={counts}
        onSelect={(selection) => {
          setSelectorOpen(false);
          go(selection);
        }}
        onClose={() => setSelectorOpen(false)}
      />
    </div>
  );
}

/**
 * Today's lineup, in a fixed order for the day: every daily in scope, rotated
 * by the date so a different game leads each day, unfinished ones first.
 */
function lineupFor(sport: Sport | null, board: DailyBoard, dayKey: string | null): GameId[] {
  const games = sport ? dailyGamesFor(sport) : sportOrder.flatMap((item) => dailyGamesFor(item));
  if (games.length === 0) return [];
  const start = dayKey ? dayIndexFor(dayKey) % games.length : 0;
  const rotated = [...games.slice(start), ...games.slice(0, start)];
  const open = rotated.filter((game) => board.statusOf(game).state !== "done");
  const done = rotated.filter((game) => board.statusOf(game).state === "done");
  return [...open, ...done];
}

/* ---- Ambient --------------------------------------------------------------------- */

function Ambient() {
  return (
    <div className={styles.ambient} aria-hidden>
      <div className={styles.ambientGlow} />
      <div className={styles.ambientGrid} />
      <span className={styles.ambientSweep} />
    </div>
  );
}

/* ---- Spotlight -------------------------------------------------------------------- */

function Spotlight({
  sport,
  lineup,
  board,
  dayKey,
  streak,
  countdown,
  totals,
  paused,
  onTogglePause,
}: {
  sport: Sport | null;
  lineup: GameId[];
  board: DailyBoard;
  dayKey: string | null;
  streak: number | null;
  countdown: string;
  totals: { done: number; total: number };
  paused: boolean;
  onTogglePause: () => void;
}) {
  const reduced = usePrefersReducedMotion();
  const [selected, setSelected] = useState<GameId | null>(null);
  const [browsing, setBrowsing] = useState(false);
  const active = selected && lineup.includes(selected) ? selected : lineup[0];
  const lineupKey = lineup.join("|");

  // Move the spotlight along while nobody is browsing it.
  const latest = useRef({ active, lineup });
  useEffect(() => {
    latest.current = { active, lineup };
  });
  useEffect(() => {
    if (paused || browsing || reduced || lineup.length < 2) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      const { active: current, lineup: games } = latest.current;
      const next = games[(games.indexOf(current) + 1) % games.length];
      setSelected(next);
    }, rotateMs);
    return () => window.clearInterval(id);
    // Restart the clock when the lineup itself changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, browsing, reduced, lineupKey]);

  if (!active) return null;
  const entry = gameRegistry[active];
  const gameSport = sportForGame(active);
  const status = board.statusOf(active);
  const accent = accentVar(entry.accent);

  return (
    <section
      className={styles.opening}
      aria-label="Today's spotlight"
      style={{ "--spot": accent } as CSSProperties}
      onPointerEnter={(event) => event.pointerType === "mouse" && setBrowsing(true)}
      onPointerLeave={() => setBrowsing(false)}
      onFocus={() => setBrowsing(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setBrowsing(false);
      }}
    >
      <div className={styles.art} aria-hidden>
        <div key={`world-${gameSport}`} className={styles.world} style={{ "--world": worldUrl(gameSport) } as CSSProperties} />
        <div className={styles.veil} />
        <div className={styles.slashes} />
        <div key={`scene-${active}`} className={styles.heroScene}>
          <GameScene game={active} animate={!paused} />
        </div>
      </div>

      <div className={styles.hero}>
        {/* Icon and number only: a flame with a count reads as a streak and a
            timer with hh:mm:ss as a countdown, so neither is spelled out. */}
        <div className={styles.hud}>
          {streak ? (
            <span className={styles.hudChip} title="Daily streak" aria-label={`${streak} day streak`}>
              <FlameIcon size={15} className={styles.flame} /> <strong>{streak}</strong>
            </span>
          ) : null}
          {countdown ? (
            <span className={styles.hudChip} title="Time until tomorrow's games" aria-label={`New games in ${countdown}`}>
              <TimerIcon size={15} />
              <strong>{countdown}</strong>
            </span>
          ) : null}
          {!reduced && lineup.length > 1 ? (
            <button type="button" className={styles.motion} onClick={onTogglePause} aria-pressed={paused} aria-label={paused ? "Resume the spotlight" : "Pause the spotlight"}>
              {paused ? (
                <PlayMark size={13} />
              ) : (
                <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                  <path d="M4 3h3v10H4zM10 3h3v10h-3z" />
                </svg>
              )}
            </button>
          ) : null}
        </div>

        {/* The status chip and the button carry where you stand today, and on a
            sport's page the selected tab names the sport. */}
        <div key={active} className={styles.heroCopy}>
          <p className={styles.eyebrow}>{dayKey ? `DAILY #${dailyNumberFor(dayKey)}` : "DAILY"}</p>
          <h1 className={styles.heroTitle}>{entry.title}</h1>
          <ul className={styles.heroMeta} aria-label="About this game">
            {sport === null ? <li data-tone="sport">{sportNames[gameSport]}</li> : null}
            {entry.meta ? <li>{entry.meta}</li> : null}
            {status.state === "done" ? <li data-tone="done">✓ {status.label}</li> : status.state === "in-progress" ? <li data-tone="progress">{status.label}</li> : null}
          </ul>
          <div className={styles.heroActions}>
            <Link href={entry.href} className={styles.play} aria-label={`${playLabel(status)} ${entry.title}`}>
              <PlayMark size={15} />
              <span className={styles.playLabel}>{playLabel(status)}</span>
              <span className={styles.playBars} aria-hidden>
                <i />
                <i />
                <i />
              </span>
            </Link>
          </div>
        </div>
      </div>

      <section className={styles.strip} aria-labelledby="lineup-title">
        <div className={styles.head}>
          <h2 id="lineup-title" className={styles.headTitle}>
            Today&apos;s lineup <span className={styles.count}>{totals.done}/{totals.total} PLAYED</span>
          </h2>
        </div>
        {/* Keyed on the order: the lineup reorders once the day is known and
            as games finish, and a snapping rail would otherwise follow the cover
            it had snapped to into the middle of the list. */}
        <ul key={lineupKey} className={styles.rail}>
          {lineup.map((game) => (
            <li key={game}>
              <QuizCover
                game={game}
                entry={gameRegistry[game]}
                sport={sportForGame(game)}
                status={board.statusOf(game)}
                showSport={sport === null}
                active={game === active}
                onPreview={setSelected}
              />
            </li>
          ))}
        </ul>
      </section>
    </section>
  );
}

function playLabel(status: DailyCardStatus): string {
  return status.state === "done" ? "RESULT" : status.state === "in-progress" ? "RESUME" : "PLAY";
}

/* ---- ALL: every sport's quiz paths ---------------------------------------------------- */

/**
 * Every daily is already in today's lineup, so ALL adds only what the lineup
 * lacks: one quiz-paths cover per sport. A sport's own page has the level
 * select.
 */
function AllPaths() {
  const games = sportOrder.flatMap((sport) => quizPathsGameFor(sport) ?? []);
  if (games.length === 0) return null;
  return (
    <section aria-labelledby="paths-title" style={{ "--shelf": accentVar("violet") } as CSSProperties}>
      <div className={styles.head}>
        <h2 id="paths-title" className={styles.headTitle}>
          <span className={styles.bar} aria-hidden /> Quiz paths
        </h2>
      </div>
      <ul className={styles.rail}>
        {games.map((game) => (
          <li key={game}>
            <QuizCover game={game} entry={gameRegistry[game]} sport={sportForGame(game)} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---- One sport: save slot and level select ------------------------------------------- */

/** The save slot names its own path and set, so it sits under the paths heading. */
function SportSections({ sport }: { sport: Sport }) {
  if (!quizPathsGameFor(sport)) return null;
  return (
    <section id="quiz-paths" aria-labelledby="paths-title" className="scroll-mt-6" style={{ "--shelf": accentVar("violet") } as CSSProperties}>
      <div className={styles.head}>
        <h2 id="paths-title" className={styles.headTitle}>
          <span className={styles.bar} aria-hidden /> Quiz paths
        </h2>
      </div>
      <div className={styles.paths}>
        <QuizContinue sport={sport} />
        <QuizPaths sport={sport} />
      </div>
    </section>
  );
}

/* ---- More --------------------------------------------------------------------------- */

/** Leaderboard and Shop are in the main navigation; these two are not. */
function Shortcuts() {
  return (
    <nav aria-label="More from Quiz" className={styles.shortcuts}>
      <Link href="/streaks" className={styles.shortcut}>
        <FlameIcon size={18} /> Streak calendar <span aria-hidden>↗</span>
      </Link>
      <Link href="/how-to-play" className={styles.shortcut}>
        <MenuBookIcon size={18} /> How to play <span aria-hidden>↗</span>
      </Link>
    </nav>
  );
}
