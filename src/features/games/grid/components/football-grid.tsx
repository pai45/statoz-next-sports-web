"use client";

import { useMemo, useState } from "react";

import { accentVar } from "@statoz/design-system/web";

import type { GameLauncherProps } from "../../components/game-launcher";
import { useDailyLeave } from "../../daily/components/daily-kit";
import { todayKey } from "../../daily/day";
import { LeaderboardTool, Quiet, Say, Stage, Start } from "../../shared/stage/stage";
import { useArmed } from "../../shared/stage/effects";
import { dailyGrid, gridFromSeed } from "../engine/grid";
import { gridDayFor, useGridRecord } from "../state/grid-store";
import { GridDay } from "./grid-day";
import { GridVersus } from "./grid-versus";

/**
 * Football Grid. Three clubs across, three down: name a player who played for
 * both to fill each square.
 *
 * The day's grid is the same for everyone: nine guesses, and every one counts.
 * Versus is three in a row on a fresh grid, against the computer or a friend
 * on the same device; it is not saved, so leaving one has to be pressed twice.
 */

const sport = "football";

type Opponent = "cpu" | "friend";
type View = { screen: "home" } | { screen: "day"; direct: boolean; playing: boolean; fresh: boolean } | { screen: "versus"; opponent: Opponent; seed: string; over: boolean };

const freshSeed = () => `grid:versus:${Date.now()}`;

export function FootballGrid({ game, entry }: GameLauncherProps) {
  // The day is fixed on open, so a grid crossing midnight finishes as it began.
  const [dayKey] = useState(() => todayKey());
  const record = useGridRecord();
  const day = gridDayFor(record, dayKey);
  const daily = useMemo(() => dailyGrid(dayKey), [dayKey]);
  const leaveGame = useDailyLeave(sport);
  // A grid already begun or finished has nothing to start, so it opens at once.
  const [chosen, setView] = useState<View | null>(null);
  const view: View = chosen ?? (day ? { screen: "day", direct: true, playing: !day.done, fresh: false } : { screen: "home" });
  if (chosen === null && day) setView(view);
  const seed = view.screen === "versus" ? view.seed : null;
  const versus = useMemo(() => (seed ? gridFromSeed(seed) : null), [seed]);
  const [versusLive, setVersusLive] = useState(false);

  const home = () => setView(day?.done ? { screen: "day", direct: true, playing: false, fresh: false } : { screen: "home" });
  const quit = useArmed(home);
  const challenge = (opponent: Opponent) => setView({ screen: "versus", opponent, seed: freshSeed(), over: false });
  const stage = { sport, room: "grid", tone: accentVar(entry.accent) } as const;
  const others = (
    <>
      <Quiet onPress={() => challenge("cpu")}>vs CPU</Quiet>
      <Quiet onPress={() => challenge("friend")}>vs a friend</Quiet>
    </>
  );

  if (view.screen === "versus") {
    const { opponent } = view;
    const title = opponent === "cpu" ? "Grid vs CPU" : "Grid vs a friend";
    return (
      <Stage {...stage} phase={view.over ? "result" : "play"} title={title} onBack={versusLive ? quit.press : home} backLabel="Back to Football Grid" warning={versusLive && quit.armed ? "Leave this game?" : null}>
        {versus ? (
          <GridVersus key={view.seed} puzzle={versus} opponent={opponent} over={view.over} onLiveChange={setVersusLive} onOver={() => setView({ ...view, over: true })} onRematch={() => challenge(opponent)}>
            <Quiet onPress={() => challenge(opponent === "cpu" ? "friend" : "cpu")}>{opponent === "cpu" ? "vs a friend" : "vs CPU"}</Quiet>
            <Quiet onPress={home}>Today’s grid</Quiet>
          </GridVersus>
        ) : (
          <Say>No grid this time. Go back and try again.</Say>
        )}
      </Stage>
    );
  }

  if (view.screen === "day" && daily) {
    return (
      <Stage {...stage} phase={view.playing ? "play" : "result"} title="Football Grid" onBack={view.direct || day?.done ? leaveGame : home} backLabel={view.direct || day?.done ? "Back to games" : "Back to Football Grid"}>
        <GridDay game={game} dayKey={dayKey} puzzle={daily} day={day} playing={view.playing} fresh={view.fresh} onSettled={() => setView({ ...view, playing: false, fresh: true })}>
          {others}
        </GridDay>
      </Stage>
    );
  }

  return (
    <Stage {...stage} phase="start" title="Football Grid" onBack={leaveGame} backLabel="Back to games" tool={<LeaderboardTool sport={sport} game={game} />}>
      <Start name={["Football", "Grid"]} line="Name a player who played for both clubs" action={day ? "Keep playing" : "Play"} onPlay={() => setView({ screen: "day", direct: false, playing: true, fresh: false })}>
        {others}
      </Start>
    </Stage>
  );
}
