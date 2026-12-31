"use client";

import { useEffect, useState } from "react";

import { accentVar } from "@statoz/design-system/web";
import type { GameEntry } from "@/mocks/games";

import { useDailyLeave } from "../../daily/components/daily-kit";
import { useClock } from "../../shared/state/use-clock";
import { Days, type DayCoin } from "../../shared/stage/days";
import { LeaderboardTool, Quiet, Say, Stage, Start, type Phase } from "../../shared/stage/stage";
import type { GameId } from "../../types";
import { hasStartedGrid } from "../engine/archive";
import { dayKeyFor } from "../engine/day-keys";
import { openSeason, useBingoArchive, useIsHydrated } from "../state/bingo-archive-store";
import type { BingoArchive } from "../types";
import { BingoDay } from "./bingo-day";

export type FootballBingoProps = {
  game: GameId;
  entry: GameEntry;
};

/**
 * Football Bingo: a player is drawn, and goes where the two clubs they played
 * for meet. Nine players, five lives, against the clock.
 *
 * The board is on one stage from the first draw to the full house, and stays
 * there afterwards to be looked over.
 */

/** Where a grid was opened from. From outside the game, its way back is out. */
type Origin = "home" | "past" | "outside";
type View = { screen: "home" | "past" } | { screen: "day"; dayKey: string; origin: Origin; playing: boolean; fresh?: boolean };

export function FootballBingo({ game, entry }: FootballBingoProps) {
  const hydrated = useIsHydrated();
  const archive = useBingoArchive();
  const now = useClock();
  const todayKey = now === null ? null : dayKeyFor(now);
  const leaveGame = useDailyLeave("football");
  const [chosen, setView] = useState<View | null>(null);
  const stage = { sport: "football", room: "bingo", tone: accentVar(entry.accent) } as const;

  useEffect(() => {
    if (todayKey !== null) openSeason(new Date());
  }, [todayKey]);

  const today = todayKey === null ? undefined : archive?.progressByDay[todayKey];
  if (!hydrated || !archive || !now || !todayKey || !today) {
    return (
      <Stage {...stage} phase="play" title="Football Bingo" onBack={leaveGame} backLabel="Back to games">
        <Say>Opening today’s grid…</Say>
      </Stage>
    );
  }

  // A grid already begun or finished has nothing to start, so it opens at once.
  const view: View = chosen ?? (today.completed || hasStartedGrid(today) ? { screen: "day", dayKey: todayKey, origin: "outside", playing: !today.completed } : { screen: "home" });
  if (chosen === null) setView(view);

  const openDay = (dayKey: string, origin: Origin) => {
    const progress = archive.progressByDay[dayKey];
    if (progress && dayKey <= todayKey) setView({ screen: "day", dayKey, origin, playing: dayKey === todayKey && !progress.completed });
  };
  const home = () => setView({ screen: "home" });
  const past = () => setView({ screen: "past" });

  if (view.screen === "past") {
    return (
      <Stage {...stage} phase="result" title="Past grids" onBack={home} backLabel="Back to Football Bingo">
        <Days days={coinsFor(archive, todayKey, (dayKey) => openDay(dayKey, "past"))} />
      </Stage>
    );
  }

  const progress = view.screen === "day" ? archive.progressByDay[view.dayKey] : undefined;
  if (view.screen === "day" && progress) {
    const { dayKey, origin } = view;
    // Midnight can pass with the grid open: then it is a past day, and only to look at.
    const playing = view.playing && dayKey === todayKey;
    const back = { outside: leaveGame, past, home }[origin];
    const times = Object.entries(archive.progressByDay).filter(([key, day]) => key < dayKey && day.completed).map(([, day]) => day.elapsedSeconds);
    const phase: Phase = playing ? "play" : "result";
    return (
      <Stage {...stage} phase={phase} title="Football Bingo" onBack={back} backLabel={{ outside: "Back to games", past: "Back to past grids", home: "Back to Football Bingo" }[origin]}>
        <BingoDay
          key={dayKey}
          game={game}
          dayKey={dayKey}
          progress={progress}
          now={now}
          playing={playing}
          today={dayKey === todayKey}
          fresh={view.fresh ?? false}
          bestTime={times.length ? Math.min(...times) : null}
          onSettled={() => setView({ ...view, playing: false, fresh: true })}
          onPast={past}
        />
      </Stage>
    );
  }

  return (
    <Stage {...stage} phase="start" title="Football Bingo" onBack={leaveGame} backLabel="Back to games" tool={<LeaderboardTool sport="football" game={game} />}>
      <Start name={["Football", "Bingo"]} line="Place nine players where their two clubs meet" action={today.completed ? "See today’s grid" : hasStartedGrid(today) ? "Keep playing" : "Play"} onPlay={() => openDay(todayKey, "home")}>
        {Object.keys(archive.progressByDay).length > 1 ? <Quiet onPress={past}>Past grids</Quiet> : null}
      </Start>
    </Stage>
  );
}

function coinsFor(archive: BingoArchive, todayKey: string, open: (dayKey: string) => void): DayCoin[] {
  return Object.entries(archive.progressByDay)
    .filter(([dayKey]) => dayKey <= todayKey)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([dayKey, day]) => ({
      dayKey,
      state: day.completed ? "won" : dayKey === todayKey ? "today" : day.solvedCellIds.length > 0 ? "part" : "none",
      label: `${day.solvedCellIds.length} of 9 placed`,
      onPress: () => open(dayKey),
    }));
}
