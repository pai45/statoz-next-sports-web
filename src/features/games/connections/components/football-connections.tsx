"use client";

import { useMemo, useState } from "react";

import { accentVar } from "@statoz/design-system/web";

import type { GameLauncherProps } from "../../components/game-launcher";
import { useDailyLeave } from "../../daily/components/daily-kit";
import { todayKey } from "../../daily/day";
import { LeaderboardTool, Quiet, Say, Stage, Start, Tool } from "../../shared/stage/stage";
import { dailyConnections, freshProgress } from "../engine/connections";
import { connectionsDayFor, isConnectionsDone, playConnections, useConnectionsRecord } from "../state/connections-store";
import { markGuideSeen, useGuideSeen } from "../state/guide-store";
import styles from "./football-connections.module.css";
import { Result } from "./result";
import { Round } from "./round";
import { Walkthrough } from "./walkthrough";

/**
 * Connections. Sixteen players and their four clubs, all on show: find the four
 * players of each. Two clubs can be revealed by a player who is stuck.
 *
 * The first Play leads through a practice round on the same board, which stays
 * behind the "?" afterwards.
 */

const title = "Connections";

const usePuzzle = (dayKey: string, guesses: readonly string[][] | undefined) => useMemo(() => dailyConnections(dayKey, guesses), [dayKey, guesses]);

type View = { screen: "home" | "practice" | "learnt" } | { screen: "day"; direct: boolean; playing: boolean; fresh: boolean };

export function FootballConnections({ game, entry }: GameLauncherProps) {
  // The day is fixed on open, so a puzzle crossing midnight finishes as it began.
  const [dayKey] = useState(() => todayKey());
  const day = connectionsDayFor(useConnectionsRecord(), dayKey);
  const puzzle = usePuzzle(dayKey, day?.guesses);
  const guideSeen = useGuideSeen();
  const leaveGame = useDailyLeave("football");
  const done = isConnectionsDone(day);
  // A puzzle already begun or finished has nothing to start, so it opens at once.
  const [chosen, setView] = useState<View | null>(null);
  const view: View = chosen ?? (day ? { screen: "day", direct: true, playing: !done, fresh: false } : { screen: "home" });
  if (chosen === null && day) setView(view);

  const stage = { sport: "football", room: "connections", tone: accentVar(entry.accent) } as const;
  const practise = () => setView({ screen: "practice" });
  const play = () => {
    markGuideSeen();
    setView({ screen: "day", direct: day !== null, playing: !done, fresh: false });
  };

  if (view.screen === "practice" || view.screen === "learnt") {
    const leave = () => setView(day ? { screen: "day", direct: true, playing: !done, fresh: false } : { screen: "home" });
    return (
      <Stage {...stage} phase={view.screen === "practice" ? "play" : "result"} title="Practice" onBack={leave} backLabel="Leave the practice" tool={view.screen === "practice" ? <Tool onPress={play}><span className={styles.skip}>Skip</span></Tool> : undefined}>
        <Walkthrough doneLabel={done ? "Back to your result" : day ? "Back to the game" : "Play today’s puzzle"} onDone={play} onOver={() => setView({ screen: "learnt" })} />
      </Stage>
    );
  }

  if (view.screen === "day") {
    const outside = view.direct || done;
    return (
      <Stage
        {...stage}
        phase={view.playing ? "play" : "result"}
        title={title}
        onBack={outside ? leaveGame : () => setView({ screen: "home" })}
        backLabel={outside ? "Back to games" : "Back to Connections"}
        tool={view.playing ? <Tool label="How to play" onPress={practise}><span className={styles.help} aria-hidden>?</span></Tool> : undefined}
      >
        {!puzzle ? (
          <Say>No puzzle today. Come back tomorrow.</Say>
        ) : view.playing ? (
          <Round puzzle={puzzle} progress={day ?? freshProgress} onPlay={(move) => playConnections(dayKey, move)} onSettled={() => setView({ ...view, playing: false, fresh: true })} />
        ) : (
          <Result game={game} dayKey={dayKey} puzzle={puzzle} day={day!} fresh={view.fresh} />
        )}
      </Stage>
    );
  }

  return (
    <Stage {...stage} phase="start" title={title} onBack={leaveGame} backLabel="Back to games" tool={<LeaderboardTool sport="football" game={game} />}>
      <Start name={["Football", "Connections"]} line="Match 16 players to their 4 clubs" action={day ? "Keep playing" : "Play"} onPlay={guideSeen ? play : practise}>
        {guideSeen ? <Quiet onPress={practise}>How to play</Quiet> : null}
      </Start>
    </Stage>
  );
}
