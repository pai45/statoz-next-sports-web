"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, type CSSProperties, type ReactNode } from "react";

import { accentVar, FlameIcon, GroupsIcon, MenuBookIcon, TimerIcon } from "@statoz/design-system/web";
import { sportOrder, type Sport } from "@/domain/sports";
import { AdSlot } from "@/features/ads";
import { labelFor, SportHubTabs } from "@/features/matches/components/sport-hub-tabs";
import { gameRegistry, sportForGame } from "@/mocks/games";
import { publicAsset } from "@/shared/config";
import { useEntrance, useLateEntrance } from "@/shared/hooks";

import { useDailyBoard } from "../daily/daily-status";
import { useDailyCountdown, useDayKey } from "../daily/use-countdown";
import { quizModes } from "../quiz/constants";
import { modeProgressOf, starCount } from "../quiz/state/ladder";
import { progressForSport, useQuizRecord } from "../quiz/state/quiz-progress";
import type { GameId } from "../types";
import styles from "./hub.module.css";
import { hubHref } from "./links";
import { Podium } from "./podium";
import { quizName, quizzesFor, trendingRows, type HubRow } from "./rows";

/**
 * The QUIZ tab: a stage. Trending gives each kind of quiz a row with its name
 * in lights, one podium a sport. A sport's page stands all its quizzes
 * together, so there the tab is the only heading.
 */
export function QuizHub({ sport }: { sport: Sport | null }) {
  const router = useRouter();
  const board = useDailyBoard(useDayKey());
  const record = useQuizRecord();

  const starsIn = (its: Sport) => quizModes.reduce((sum, mode) => sum + starCount(modeProgressOf(progressForSport(record, its), mode)), 0);
  const podium = (game: GameId, names: HubRow["names"]) => {
    const its = sportForGame(game);
    return (
      <Podium
        game={game}
        status={board.statusOf(game)}
        logo={names !== "sport"}
        title={names === "sport" ? labelFor(its) : quizName(game)}
        sub={names === "both" ? labelFor(its) : undefined}
        stars={gameRegistry[game].format === "quiz-paths" ? starsIn(its) : 0}
      />
    );
  };

  return (
    <div className={styles.hub} data-quiz-hub data-enter={useEntrance()}>
      <div className={styles.hall} data-trending={sport === null || undefined} style={{ "--world": `url("${publicAsset(`/assets/backgrounds/hub/${sport ?? "trending"}-wide.svg`)}")` } as CSSProperties} aria-hidden />
      <h1 className="sr-only">{sport ? `${labelFor(sport)} quizzes` : "Quizzes"}</h1>
      <SportHubTabs selected={sport} sports={sportOrder} onSelect={(next) => router.push(hubHref(next), { scroll: false })} aside={<NewGamesIn />} />
      <div className={styles.width}>
        {sport ? (
          <Stage games={quizzesFor(sport)} across={4}>{(game) => podium(game, "game")}</Stage>
        ) : (
          trendingRows(board.statusOf).map((row) => (
            <Stage key={row.title} title={row.title} accent={accentVar(row.accent)} games={row.games} across={5}>
              {(game) => podium(game, row.names)}
            </Stage>
          ))
        )}
        <nav aria-label="More from Quiz" className={styles.links}>
          <Link href="/streaks"><FlameIcon size={18} />Streak calendar</Link>
          <Link href={sport ? `/challenge?sport=${sport}` : "/challenge"}><GroupsIcon size={18} />Challenge a friend</Link>
          <Link href="/how-to-play"><MenuBookIcon size={18} />How to play</Link>
        </nav>
        <AdSlot placement="home-feed" className={styles.ad} />
      </div>
    </div>
  );
}

/** Podiums side by side. On a phone a titled row swipes; without a title they all show, two across. */
function Stage({ title, accent, games, across, children }: { title?: string; accent?: string; games: GameId[]; across: number; children: (game: GameId) => ReactNode }) {
  const id = useId();
  return (
    <section ref={useLateEntrance(`quiz:${title ?? games[0]}`)} className={styles.stage} aria-labelledby={title ? id : undefined} style={{ "--game": accent, "--across": across } as CSSProperties}>
      {title ? <h2 id={id}>{title}</h2> : null}
      <ul data-row={title ? (games.length > 2 ? "long" : "short") : undefined}>
        {games.map((game, index) => <li key={game} style={{ "--i": Math.min(index, 7) } as CSSProperties}>{children(game)}</li>)}
      </ul>
    </section>
  );
}

/** Its own component, so the second hand redraws a clock and not two dozen podiums. */
function NewGamesIn() {
  const { countdown } = useDailyCountdown();
  const [hours, minutes] = countdown.split(":").map(Number);
  return (
    <span className={styles.clock} title="Until the next games">
      {countdown ? <><TimerIcon size={18} aria-hidden /><span className="sr-only">New games in </span>{hours > 0 ? `${hours}h` : `${Math.max(1, minutes)}m`}</> : null}
    </span>
  );
}
