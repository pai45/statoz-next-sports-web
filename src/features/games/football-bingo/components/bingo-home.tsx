"use client";

import Image from "next/image";
import { Glyph } from "@statoz/design-system/web";
import { Button } from "@/design-system/components/actions/button/button";
import { publicAsset } from "@/shared/config";

import { GameLeaderboardCta } from "../../components/game-leaderboard-cta";
import { hasStartedGrid } from "../engine/archive";
import { bingoStatus, formatBingoDate, formatCountdown } from "../engine/day-keys";
import type { BingoProgress } from "../types";
import { BingoFrame } from "./bingo-chrome";
import styles from "./football-bingo.module.css";

export function BingoHome({ dayKey, progress, now, onOpenToday, onOpenArchive, onBack }: {
  dayKey: string;
  progress: BingoProgress;
  now: Date;
  onOpenToday: () => void;
  onOpenArchive: () => void;
  onBack: () => void;
}) {
  const { remainingMs } = bingoStatus(progress, now);
  const action = progress.completed ? "View result" : hasStartedGrid(progress) ? "Resume grid" : "Play today’s grid";

  return (
    <BingoFrame title="Football Bingo" onBack={onBack} backLabel="Back to games">
      <div className={styles.landing}>
        <div className={styles.hero}>
          <div className={styles.heroArt} aria-hidden="true">
            <Image
              src={publicAsset("/assets/games/discovery/football-bingo-subject.svg")}
              fill unoptimized alt="" sizes="(min-width: 48rem) 420px, 90vw"
            />
          </div>
          <div className={styles.heroCopy}>
            <p className={styles.date}>{formatBingoDate(dayKey)}</p>
            <h2>Today’s grid</h2>
            <p className={styles.copy}>Place each player where two clubs they played for meet.</p>
            <Button
              accent="var(--bingo-orange)"
              size="lg"
              fullWidth
              leadingIcon={<Glyph name={progress.completed ? "verified" : "play_arrow"} size={18} />}
              onClick={onOpenToday}
            >
              {action}
            </Button>
            {progress.completed && remainingMs > 0 && (
              <p className={styles.countdown}>Next grid in {formatCountdown(remainingMs)}</p>
            )}
          </div>
        </div>
        <div className={styles.lobbyActions}>
          <button type="button" className={styles.secondary} onClick={onOpenArchive}>
            <Glyph name="history" size={18} aria-hidden="true" />
            Archive
          </button>
          <GameLeaderboardCta sport="football" gameId="football-bingo" />
        </div>
      </div>
    </BingoFrame>
  );
}
