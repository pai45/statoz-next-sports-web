"use client";

import { useEffect, useState } from "react";
import type { GameEntry } from "@/mocks/games";

import type { GameId } from "../../types";
import { GameLandingAd } from "../../shared/components/game-landing-ad";
import { useGameReturn } from "../../shared/hooks/use-game-return";
import { useClock } from "../../shared/state/use-clock";
import { dayKeyFor } from "../engine/day-keys";
import { openSeason, useBingoArchive, useIsHydrated } from "../state/bingo-archive-store";
import { BingoFrame } from "./bingo-chrome";
import { BingoHome } from "./bingo-home";
import { BingoLogs } from "./bingo-logs";
import { BingoPlay, BingoReview } from "./bingo-play";
import { BingoResult } from "./bingo-result";
import styles from "./football-bingo.module.css";

export type FootballBingoProps = {
  game: GameId;
  entry: GameEntry;
};

type Origin = "home" | "archive";
type DayView = { dayKey: string; origin: Origin };
type View =
  | { screen: Origin }
  | (DayView & { screen: "play" })
  | (DayView & { screen: "result"; celebrate: boolean })
  | (DayView & { screen: "review"; fromResult?: boolean });

export function FootballBingo(_props: FootballBingoProps) {
  const hydrated = useIsHydrated();
  const archive = useBingoArchive();
  const now = useClock();
  const todayKey = now === null ? null : dayKeyFor(now);
  const leaveGame = useGameReturn();
  const [view, setView] = useState<View>({ screen: "home" });

  useEffect(() => {
    if (todayKey !== null) openSeason(new Date());
  }, [todayKey]);

  if (!hydrated || !archive || !now || !todayKey) return <Opening />;

  const openDay = (dayKey: string, origin: Origin) => {
    const progress = archive.progressByDay[dayKey];
    if (!progress || dayKey > todayKey) return;
    if (dayKey < todayKey) setView({ screen: "review", dayKey, origin });
    else if (progress.completed) setView({ screen: "result", dayKey, origin, celebrate: false });
    else setView({ screen: "play", dayKey, origin });
  };

  const backHome = () => setView({ screen: "home" });

  if (view.screen === "archive") {
    return <BingoLogs archive={archive} todayKey={todayKey} now={now} onOpenDay={dayKey => openDay(dayKey, "archive")} onBack={backHome} />;
  }

  if ("dayKey" in view) {
    const { dayKey, origin } = view;
    const progress = archive.progressByDay[dayKey];
    if (progress) {
      const goBack = () => setView({ screen: origin });
      const backLabel = origin === "archive" ? "Back to archive" : "Back to Football Bingo";

      if (view.screen === "play" && dayKey === todayKey && !progress.completed) {
        return (
          <BingoPlay key={dayKey} dayKey={dayKey} progress={progress} now={now} onBack={goBack} backLabel={backLabel}
            onComplete={() => setView({ screen: "result", dayKey, origin, celebrate: true })} />
        );
      }

      if (view.screen === "result" || (view.screen === "play" && dayKey === todayKey && progress.completed)) {
        return (
          <BingoResult dayKey={dayKey} progress={progress} now={now} celebrate={view.screen === "result" && view.celebrate}
            onBack={goBack} backLabel={backLabel} onDone={backHome}
            onReview={() => setView({ screen: "review", dayKey, origin, fromResult: true })} />
        );
      }

      const fromResult = view.screen === "review" && view.fromResult;
      return (
        <BingoReview key={dayKey} dayKey={dayKey} progress={progress}
          onBack={fromResult ? () => setView({ screen: "result", dayKey, origin, celebrate: false }) : goBack}
          backLabel={fromResult ? "Back to result" : backLabel} />
      );
    }
  }

  const progress = archive.progressByDay[todayKey];
  if (!progress) return <Opening />;

  return (
    <>
      <BingoHome dayKey={todayKey} progress={progress} now={now} onOpenToday={() => openDay(todayKey, "home")}
        onOpenArchive={() => setView({ screen: "archive" })} onBack={leaveGame} />
      <GameLandingAd />
    </>
  );
}

function Opening() {
  return (
    <BingoFrame title="Football Bingo">
      <p role="status" className={styles.loading}>Opening today’s grid…</p>
    </BingoFrame>
  );
}
