"use client";

import { useRouter } from "next/navigation";
import { useCallback, useRef, useState, type ComponentProps } from "react";

import { ChevronLeftIcon, ExpandMoreIcon } from "@statoz/design-system/web";
import { loginHref, useAuthSession } from "@/features/auth";
import { useDailyBoard } from "@/features/games/daily/daily-status";
import { useDailyCountdown, useDayKey } from "@/features/games/daily/use-countdown";
import { quizName, quizzesFor } from "@/features/games/hub/rows";
import { nextQuiz } from "@/features/games/shared/stage/next-quiz";
import { Confetti, Cta } from "@/features/games/shared/stage/stage";
import stage from "@/features/games/shared/stage/stage.module.css";
import { useProfileIdentity } from "@/features/profile/state/profile-identity";
import { gameRegistry } from "@/mocks/games";
import { publicAsset } from "@/shared/config";

import type { Fire } from "../fire";
import { claimLabel, rewardName, rewardStops } from "../road";
import { bestStreak, currentStreak, localDateKey, useIsStreakHydrated, useStreakSnapshot } from "../state/streak-store";
import { RewardRoad } from "./reward-road";
import { Month, Week } from "./streak-days";
import { Count, Torch } from "./torch";
import { useClaim } from "./use-claim";
import styles from "./streak-screen.module.css";

/**
 * The daily streak: a torch in a dark ground, kept alight by playing. The torch
 * says how it stands, one button says what to do about it, and the rewards stand
 * along the floor. The month opens on the torch itself.
 */
export function StreakScreen() {
  const router = useRouter();
  const session = useAuthSession();
  const hydrated = useIsStreakHydrated();
  const snapshot = useStreakSnapshot();
  const { claimed, claim, reveal } = useClaim({ actionLabel: "Back to streaks" });
  const [wide, setWide] = useState(false);
  const firelight = useRef<HTMLDivElement>(null);
  const light = useCallback((strength: number) => {
    if (firelight.current) firelight.current.style.opacity = strength.toFixed(3);
  }, []);

  // A guest's streak moves into the account at their first login; until then its rewards wait.
  const guest = session.status !== "authenticated";
  const now = new Date();
  const days = snapshot.activeDays.overall;
  const streak = currentStreak(snapshot, "overall", now);
  const best = bestStreak(snapshot, "overall");
  const fire: Fire = streak === 0 ? "out" : days.includes(localDateKey(now)) ? "lit" : "low";
  const stops = rewardStops(snapshot, streak);
  const ready = stops.find(({ state }) => state === "ready")?.milestone;

  function goBack() {
    if (window.history.length > 1) router.back();
    else router.replace("/");
  }

  return (
    <>
      <div className={`${stage.stage} ${styles.screen}`} data-fire={fire} data-wide={wide || undefined}>
        <div className={styles.ground} aria-hidden>
          <Gate />
          <div ref={firelight} className={styles.firelight}><Gate lit /></div>
        </div>
        <button type="button" className={stage.back} aria-label="Go back" onClick={goBack}>
          <ChevronLeftIcon size={34} aria-hidden />
        </button>
        {hydrated && session.status !== "hydrating" ? (
          <div className={styles.column}>
            <Torch
              fire={fire}
              onLight={light}
              heading={streak > 0 ? <Count days={streak} /> : <h1 className={styles.unlit}>Light it up</h1>}
            >
              {streak === 0 && !wide ? <p className={styles.note}>{best > 0 ? <>Your best is <b>{best} {best === 1 ? "day" : "days"}</b></> : "One quiz, prediction or pick a day keeps it burning"}</p> : best > streak && !wide ? <p className={styles.note}>Best <b>{best}</b></p> : null}
              {wide ? <Month activeDays={days} reference={now} /> : <Week activeDays={days} reference={now} />}
              {days.length > 0 ? (
                <button type="button" className={styles.fold} aria-expanded={wide} aria-label={wide ? "Show this week only" : "Show the whole month"} onClick={() => setWide(!wide)}>
                  <ExpandMoreIcon size={26} aria-hidden />
                </button>
              ) : null}
            </Torch>
            <div className={styles.act} data-gold={ready && !guest ? true : undefined}>
              {guest ? (
                <Act title="Log in" note={ready ? `${rewardName(ready)} is waiting` : streak > 0 ? `Keep your ${streak}-day streak` : "Then play once a day"} href={loginHref("/streaks")} />
              ) : ready ? (
                <Act title={claimLabel(ready)} note={`Your ${ready.days}-day reward`} onPress={() => claim(ready.days)} />
              ) : (
                <PlayNext fire={fire} />
              )}
            </div>
            <RewardRoad stops={stops} streak={streak} claimed={claimed} onClaim={guest ? () => router.push(loginHref("/streaks")) : claim} />
          </div>
        ) : <p className="sr-only" role="status">Loading streak…</p>}
        {claimed ? <Confetti key={claimed} /> : null}
      </div>
      {reveal}
    </>
  );
}

/** The StatOz gate the torch stands in front of: the stone itself, or only the fire's light on it. */
function Gate({ lit = false }: { lit?: boolean }) {
  const sheet = (view: "wide" | "tall") => publicAsset(`/assets/backgrounds/streaks/gate-${view}${lit ? "-lit" : ""}.svg`);
  return (
    <picture>
      <source media="(min-aspect-ratio: 1/1)" srcSet={sheet("wide")} />
      <img src={sheet("tall")} alt="" fetchPriority="high" />
    </picture>
  );
}

/** The one button, which says only what it does. Why it matters today stands under it, quietly. */
function Act({ note, ...button }: ComponentProps<typeof Cta>) {
  return (
    <>
      <Cta {...button} />
      {note ? <p className={styles.under}>{note}</p> : null}
    </>
  );
}

/** Straight into the next quiz of the player's own sport: one already begun, else the first still to play. */
function PlayNext({ fire }: { fire: Fire }) {
  const { primarySport } = useProfileIdentity();
  const board = useDailyBoard(useDayKey());
  const quizzes = quizzesFor(primarySport);
  const arena = quizzes[quizzes.length - 1];
  const game = nextQuiz(quizzes, arena, (id) => board.statusOf(id).state) ?? arena;
  const name = quizName(game).toLowerCase().replace(/(^|\s)(?!or\b|the\b)\p{L}/gu, (letter) => letter.toUpperCase());
  return <Act title={fire === "lit" ? `Next: ${name}` : `Play ${name}`} note={fire === "lit" ? "Today is done" : fire === "low" ? <TimeLeft /> : undefined} href={gameRegistry[game].href} />;
}

/** Its own component, so the clock redraws itself and not the screen. */
function TimeLeft() {
  const { countdown } = useDailyCountdown();
  const [hours, minutes] = countdown.split(":").map(Number);
  return countdown ? <>{hours > 0 ? `${hours}h ${minutes}m` : `${Math.max(1, minutes)}m`} left to keep it alight</> : <>&nbsp;</>;
}
