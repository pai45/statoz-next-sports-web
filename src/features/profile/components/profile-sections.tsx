"use client";

import Link from "next/link";
import { useState, type KeyboardEvent } from "react";

import { CheckIcon, ChevronRightIcon } from "@statoz/design-system/web";
import { levelProgress, trackShortLabels } from "@/domain/progression";
import type { Sport } from "@/domain/sports";
import { GameScene } from "@/features/games/components/game-scenes";
import { useDailyBoard } from "@/features/games/daily/daily-status";
import { useDayKey } from "@/features/games/daily/use-countdown";
import { quizName } from "@/features/games/hub/rows";
import { Go, coverStyles } from "@/features/matches/match-page/covers";
import { Section } from "@/features/matches/match-page/parts";
import match from "@/features/matches/match-page/match-page.module.css";
import { dailyGamesFor, gameRegistry } from "@/mocks/games";

import type { PlayerProgress } from "../state/player-progress";
import styles from "./clubhouse.module.css";

const tabs = ["Career", "Wallet", "Account"] as const;
export type ProfileTab = typeof tabs[number];

export function ProfileTabs({ selected, onSelect }: { selected: ProfileTab; onSelect: (name: ProfileTab) => void }) {
  function move(event: KeyboardEvent<HTMLDivElement>) {
    const index = tabs.indexOf(selected);
    const next = { ArrowLeft: (index + tabs.length - 1) % tabs.length, ArrowRight: (index + 1) % tabs.length,
      Home: 0, End: tabs.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    onSelect(tabs[next]);
    document.getElementById(`profile-${tabs[next]}`)?.focus();
  }

  return (
    <nav className={`${match.bar} ${styles.bar}`}>
      <div className={match.barInner}>
        <div className={match.tabs} role="tablist" aria-label="Profile sections" onKeyDown={move}>
          {tabs.map((tab) => (
            <button type="button" key={tab} id={`profile-${tab}`} role="tab" aria-controls="profile-panel"
              onClick={() => onSelect(tab)} aria-selected={selected === tab} tabIndex={selected === tab ? 0 : -1}>
              {tab}
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}

/** Each stop previews a game. Starting a timed round always takes a separate press. */
export function Today({ sport }: { sport: Sport }) {
  const day = useDayKey();
  const board = useDailyBoard(day);
  const games = dailyGamesFor(sport);
  const { done, total } = board.progressFor(sport);
  const [choice, choose] = useState<{ day: string | null; index: number }>();
  const active = choice && choice.day === day ? games[choice.index] : undefined;
  const game = active ?? games.find((id) => board.statusOf(id).state === "in-progress")
    ?? games.find((id) => board.statusOf(id).state === "new") ?? games[0];
  if (!game) return null;
  const status = board.statusOf(game);

  return (
    <Section title="Today’s quizzes" end={<Link className={styles.more} aria-label={`${sport} quizzes, ${done} of ${total} done today`} href={`/quiz/${sport}`}>{done} / {total} <ChevronRightIcon size={18} /></Link>}>
      <div className={styles.daily}>
        <GameScene game={game} animate={false} />
        <div aria-live="polite">
          <small>{sport}</small>
          <strong>{quizName(game)}</strong>
          {status.state !== "new" && <small>{status.label}</small>}
        </div>
        <Link className={coverStyles.play} href={gameRegistry[game].href}>
          <Go>{status.state === "done" ? "Review" : status.state === "in-progress" ? "Resume" : "Play"}</Go>
        </Link>
      </div>
      <div className={styles.trail} role="group" aria-label="Choose a quiz">
        {games.map((id, index) => {
          const item = board.statusOf(id);
          return (
            <button type="button" key={id} aria-pressed={game === id} data-state={item.state}
              title={quizName(id)} aria-label={`${quizName(id)}, ${item.state === "new" ? "not started" : item.label}`}
              onClick={() => choose({ day, index })}>
              <span>{item.state === "done" ? <CheckIcon size={18} /> : index + 1}</span>
            </button>
          );
        })}
      </div>
    </Section>
  );
}

export function Mastery({ progress }: { progress: PlayerProgress }) {
  if (!progress.tracks.length) return null;
  return (
    <div className={styles.mastery}>
      <Section title="Mastery">
        {progress.tracks.map((track) => {
          const xp = progress.xpByTrack[track] ?? 0;
          const band = levelProgress(xp);
          return (
            <Link className={styles.skill} key={track} href={`/profile/xp?track=${track}`}>
              <strong>{trackShortLabels[track]}</strong>
              <span className={styles.track}><i style={{ width: `${band.fraction * 100}%` }} /></span>
              Level {band.level} <ChevronRightIcon size={16} />
            </Link>
          );
        })}
      </Section>
    </div>
  );
}
