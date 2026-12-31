"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, type ReactNode } from "react";

import { FlameIcon, ShareIcon } from "@statoz/design-system/web";
import { Button } from "@/design-system/components/actions/button/button";
import type { Sport } from "@/domain/sports";
import { useAuthSession, useRequireAuth } from "@/features/auth";
import { useCountUp } from "@/shared/hooks/use-count-up";

import { GameScene } from "../../components/game-scenes";
import type { QuizRoom } from "../../quiz/components/arena-shell";
import arena from "../../quiz/components/arena.module.css";
import { RoundFrame, RoundMetric } from "../../quiz/components/quiz-round";
import round from "../../quiz/components/quiz-round.module.css";
import { GameLandingAd } from "../../shared/components/game-landing-ad";
import type { GameId } from "../../types";
import { dailyNumberFor } from "../day";
import { shareResult, sportNames, type ShareOutcome } from "../share";
import { useDailyCountdown } from "../use-countdown";
import styles from "./daily-kit.module.css";

/**
 * The parts every daily game shares, built on the quiz round system so the
 * dailies read as one family: the sport's arena frame, a one-screen intro, and
 * a result with a score card, the next-game countdown, share and the guest
 * log-in nudge.
 */

/** Leaves a daily: back to where it was opened from, else the sport's hub. */
export function useDailyLeave(sport: Sport): () => void {
  const router = useRouter();
  return useCallback(() => {
    if (window.history.length > 1) router.back();
    else router.push(`/quiz/${sport}`);
  }, [router, sport]);
}

export function DailyFrame({
  sport,
  room,
  title,
  dayKey,
  live = false,
  onExit,
  metrics,
  children,
}: {
  sport: Sport;
  /** The game's own room, drawn behind it. */
  room?: QuizRoom;
  title: string;
  dayKey: string | null;
  /** True during play: the heading keeps still and focus stays on the board. */
  live?: boolean;
  /** Replaces the plain leave, e.g. to confirm first. */
  onExit?: () => void;
  metrics?: ReactNode;
  children: ReactNode;
}) {
  const leave = useDailyLeave(sport);
  return (
    <RoundFrame
      sport={sport}
      room={room}
      title={title}
      subtitle={dayKey ? `${sportNames[sport]} · #${dailyNumberFor(dayKey)}` : sportNames[sport]}
      onExit={onExit ?? leave}
      exitLabel={`Leave ${title}`}
      metrics={metrics}
      live={live}
    >
      {children}
    </RoundFrame>
  );
}

/** A centred status line inside the frame, for loading and unavailable states. */
export function DailyNotice({ sport, children }: { sport: Sport; children: ReactNode }) {
  return (
    <div className={round.intro}>
      <p role="status">{children}</p>
      <Link href={`/quiz/${sport}`} className={arena.secondary}>
        Back to today’s games
      </Link>
    </div>
  );
}

export type DailyFact = { label: string; value: ReactNode };

/**
 * One rule, three facts, one button: everything else is learned by playing.
 * With a `game`, its hub cover scene stands beside the copy, so the intro
 * looks like the card that was tapped to open it.
 */
export function DailyIntro({
  game,
  heading,
  rule,
  facts,
  startLabel,
  onStart,
  children,
}: {
  game?: GameId;
  heading: string;
  rule: ReactNode;
  facts: DailyFact[];
  startLabel: string;
  onStart: () => void;
  children?: ReactNode;
}) {
  return (
    <div className={`${round.intro} ${styles.intro}`} data-art={game ? true : undefined}>
      {game ? (
        <div className={styles.art} aria-hidden>
          <GameScene game={game} animate />
        </div>
      ) : null}
      <h2>{heading}</h2>
      <p className={styles.rule}>{rule}</p>
      <dl className={round.introStats}>
        {facts.map((fact) => (
          <RoundMetric key={fact.label} label={fact.label}>
            {fact.value}
          </RoundMetric>
        ))}
      </dl>
      <Button size="lg" fullWidth accent="var(--arena-accent)" onClick={onStart}>
        {startLabel}
      </Button>
      {children}
      <GameLandingAd />
    </div>
  );
}

/** The big number of a result: counts up, gold when perfect. */
export function DailyScore({
  value,
  total,
  caption,
  label,
  perfect = false,
  children,
}: {
  value: number;
  total?: number;
  caption: string;
  /** Spoken in place of the number, e.g. "7 of 10 right". */
  label: string;
  perfect?: boolean;
  children?: ReactNode;
}) {
  const shown = useCountUp(value);
  return (
    <div className={round.scoreCard} data-perfect={perfect}>
      <p className={round.total} aria-label={label}>
        {shown}
        {total !== undefined ? <small> / {total}</small> : null}
      </p>
      <p className={round.scoreCaption}>{caption}</p>
      {children}
    </div>
  );
}

/** Small stat pairs under a score: time, XP, mistakes. */
export function DailyStats({ children }: { children: ReactNode }) {
  return <dl className={round.scoreStats}>{children}</dl>;
}

export function DailyResult({
  sport,
  score,
  heading,
  nextLabel,
  shareText,
  actions,
  children,
}: {
  sport: Sport;
  /** The score card, usually a {@link DailyScore}. */
  score: ReactNode;
  heading: string;
  /** "Next quiz in", "Next chain in". */
  nextLabel: string;
  shareText: string;
  /** Game-specific buttons between Share and the way back. */
  actions?: ReactNode;
  /** Below the actions, e.g. a review of the answers. */
  children?: ReactNode;
}) {
  const { countdown } = useDailyCountdown();
  return (
    <div className={round.resultLayout} data-quiet>
      {score}
      <div className={round.resultActions}>
        <h2>{heading}</h2>
        {countdown ? (
          <p className={styles.next}>
            {nextLabel} <strong>{countdown}</strong>
          </p>
        ) : null}
        <ShareButton text={shareText} />
        {actions}
        <Link href={`/quiz/${sport}`} className={arena.secondary}>
          Back to today’s games
        </Link>
        <LoginNudge sport={sport} />
        {children}
      </div>
    </div>
  );
}

export function ShareButton({ text, accent = "var(--arena-accent)" }: { text: string; accent?: string }) {
  const [shared, setShared] = useState<ShareOutcome | null>(null);
  return (
    <Button accent={accent} fullWidth leadingIcon={<ShareIcon size={18} />} onClick={async () => setShared(await shareResult(text))}>
      {shared === "copied" ? "Copied to clipboard" : shared === "shared" ? "Shared" : "Share result"}
    </Button>
  );
}

/** Guests only: a daily played without an account keeps no streak. */
export function LoginNudge({ sport }: { sport: Sport }) {
  const session = useAuthSession();
  const requireAuth = useRequireAuth();
  if (session.status !== "guest") return null;
  return (
    <div className={round.login}>
      <FlameIcon size={20} aria-hidden />
      <p>Log in to keep your daily streak.</p>
      <button type="button" onClick={() => requireAuth({ intent: "keep your streak", message: "Log in to keep your daily streak.", returnTo: `/quiz/${sport}` })}>
        Log in
      </button>
    </div>
  );
}
