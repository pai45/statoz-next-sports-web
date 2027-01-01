"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

import type { Sport } from "@/domain/sports";
import { useAuthSession, useRequireAuth } from "@/features/auth";
import { DuelRow } from "@/features/duels/components/duel-row";
import { sportForGame } from "@/mocks/games";

import type { GameLauncherProps } from "../../components/game-launcher";
import { DailyFrame, DailyNotice, useDailyLeave } from "../../daily/components/daily-kit";
import { dailyNumberFor, todayKey } from "../../daily/day";
import { shareResult, sportEmojiFor, sportNames, type ShareOutcome } from "../../daily/share";
import { useDailyCountdown } from "../../daily/use-countdown";
import { GameLandingAd } from "../../shared/components/game-landing-ad";
import { tileEmoji } from "../engine/compare";
import { maxGuesses, mysteryFor } from "../engine/daily";
import { lessonFor } from "../engine/lesson";
import { isWhoAreYaSport, poolFor, type WhoAreYaSport, type WhoAthlete } from "../engine/pool";
import { markGuideSeen, useGuideSeen } from "../state/guide-store";
import { submitWhoAreYaGuess, useWhoAreYaRecord, whoAreYaDayFor } from "../state/who-are-ya-store";
import { Round } from "./round";
import { Cta, type GuessRow } from "./stage";
import { Walkthrough } from "./walkthrough";
import styles from "./who-are-ya.module.css";

/**
 * Who Are Ya: a famous player on a blurred card, eight guesses to name them.
 * Every guess clears the photo and comes back as five clue tiles, and what the
 * guesses add up to is kept in one row.
 *
 * One screen from start to result, like the StatOz games: the card under the
 * lights, a plate that changes with the moment, and a coin per guess. The first
 * start opens a practice round on the same board, which stays behind the "?"
 * button.
 */

const title = "Who Are Ya?";

export function WhoAreYa({ game }: GameLauncherProps) {
  const sport = sportForGame(game);
  if (!isWhoAreYaSport(sport)) return <Unsupported sport={sport} />;
  return <WhoAreYaDay sport={sport} />;
}

function Unsupported({ sport }: { sport: Sport }) {
  return (
    <DailyFrame sport={sport} title={title} dayKey={null}>
      <DailyNotice sport={sport}>Who Are Ya isn’t available for {sportNames[sport].toLowerCase()} yet.</DailyNotice>
    </DailyFrame>
  );
}

const playerWord: Record<WhoAreYaSport, string> = { football: "footballer", cricket: "cricketer", basketball: "NBA player" };

function WhoAreYaDay({ sport }: { sport: WhoAreYaSport }) {
  const record = useWhoAreYaRecord();
  const guideSeen = useGuideSeen();
  const leave = useDailyLeave(sport);
  // The day is fixed on open, so a game crossing midnight finishes its own puzzle.
  const [dayKey] = useState(() => todayKey());
  const byId = useMemo(() => new Map(poolFor(sport).map((athlete) => [athlete.id, athlete])), [sport]);
  const day = whoAreYaDayFor(record, sport, dayKey);
  // A day already begun keeps the player it began with.
  const mystery = useMemo(() => (day && byId.get(day.targetId)) ?? mysteryFor(sport, dayKey), [byId, day, sport, dayKey]);
  const [started, setStarted] = useState(false);
  const [guide, setGuide] = useState(false);

  if (!mystery) {
    return (
      <DailyFrame sport={sport} title={title} dayKey={dayKey}>
        <DailyNotice sport={sport}>No mystery player today.</DailyNotice>
      </DailyFrame>
    );
  }

  const guesses = (day?.guessIds ?? []).map((id) => byId.get(id)).filter((athlete): athlete is WhoAthlete => Boolean(athlete));
  const status = day?.status ?? "playing";

  if (guide) {
    const play = () => {
      markGuideSeen();
      setGuide(false);
      setStarted(true);
    };
    return <Walkthrough sport={sport} lesson={lessonFor(sport, mystery.id)} dayKey={dayKey} doneLabel={guesses.length > 0 ? "Back to the game" : "Play today’s game"} onLeave={() => setGuide(false)} onDone={play} />;
  }

  const atStart = guesses.length === 0 && !started;
  return (
    <Round
      sport={sport}
      dayKey={dayKey}
      mystery={mystery}
      guesses={guesses}
      status={status}
      leaveLabel={`Leave ${title}`}
      onLeave={leave}
      onGuess={(athlete) => submitWhoAreYaGuess(sport, dayKey, mystery.id, athlete.id).status}
      tool={
        status === "playing" && (!atStart || guideSeen) ? (
          <button type="button" className={styles.tool} aria-label="How to play" onClick={() => setGuide(true)}>
            <span aria-hidden>?</span>
          </button>
        ) : null
      }
      intro={
        atStart ? (
          <>
            <div className={styles.start}>
              <p>Name today’s mystery {playerWord[sport]}</p>
              <Cta title="Play" onPress={() => (guideSeen ? setStarted(true) : setGuide(true))} />
            </div>
            <GameLandingAd />
          </>
        ) : undefined
      }
      note={<NextIn />}
      after={(rows) => <After sport={sport} dayKey={dayKey} won={status === "won"} rows={rows} />}
    />
  );
}

function NextIn() {
  const { countdown } = useDailyCountdown();
  return countdown ? <>Next player in {countdown}</> : null;
}

/** Below the answer: share it, then the way on. */
function After({ sport, dayKey, won, rows }: { sport: WhoAreYaSport; dayKey: string; won: boolean; rows: readonly GuessRow[] }) {
  const [shared, setShared] = useState<ShareOutcome | null>(null);
  const session = useAuthSession();
  const requireAuth = useRequireAuth();
  const text = [
    `StatOz Who Are Ya? ${sportEmojiFor(sport)} #${dailyNumberFor(dayKey)} ${won ? rows.length : "X"}/${maxGuesses}`,
    ...rows.map(({ tiles }) => tiles.map((tile) => tileEmoji(tile.state)).join("")),
  ].join("\n");
  return (
    <>
      <Cta title={shared === "copied" ? "Copied" : shared === "shared" ? "Shared" : "Share"} onPress={async () => setShared(await shareResult(text))} />
      <div className={styles.ways}>
        <DuelRow game={`${sport}-who-are-ya`} />
        <Link href={`/quiz/${sport}`} className={styles.quiet}>
          More games
        </Link>
        {session.status === "guest" ? (
          <button type="button" className={styles.quiet} onClick={() => requireAuth({ intent: "keep your streak", streak: true })}>
            Log in to keep your streak
          </button>
        ) : null}
      </div>
    </>
  );
}
