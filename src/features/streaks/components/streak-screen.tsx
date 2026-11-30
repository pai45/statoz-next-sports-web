"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  ArrowLeftIcon,
  CheckIcon,
  ChevronRightIcon,
  LockIcon,
  MedalIcon,
  accentVar,
} from "@statoz/design-system/web";
import { Button } from "@/design-system/components/actions/button/button";
import { PackRevealSequence, type PackRevealItem } from "@/features/packs";
import { useProfileIdentity } from "@/features/profile";

import { streakMilestones } from "../data/milestones";
import { claimStreakMilestone } from "../rewards";
import {
  bestStreak,
  currentStreak,
  localDateKey,
  useIsStreakHydrated,
  useStreakSnapshot,
} from "../state/streak-store";
import { StreakFlame } from "./streak-flame";
import { StreakWeek } from "./streak-week";
import styles from "./streak-screen.module.css";

const gold = accentVar("gold");

export function StreakScreen() {
  const router = useRouter();
  const hydrated = useIsStreakHydrated();
  const snapshot = useStreakSnapshot();
  const profile = useProfileIdentity();
  const [reveal, setReveal] = useState<{ items: PackRevealItem[]; label: string } | null>(null);
  const [claimMessage, setClaimMessage] = useState("");
  const now = new Date();
  const overall = currentStreak(snapshot, "overall", now);
  const best = bestStreak(snapshot, "overall");
  const activeToday = snapshot.activeDays.overall.includes(localDateKey(now));
  const readyCount = streakMilestones.filter(({ days }) =>
    snapshot.announcedMilestones.includes(days) && !snapshot.claimedMilestones.includes(days)).length;

  function goBack() {
    if (window.history.length > 1) router.back();
    else router.replace("/");
  }

  function claim(days: number) {
    const result = claimStreakMilestone(days, profile.primarySport);
    if (!result.ok) return;
    if (result.kind === "cards") setReveal({ items: result.items, label: result.label });
    else setClaimMessage(`${result.coins.toLocaleString()} Oz claimed.`);
  }

  return (
    <div className={styles.screen}>
      <header className={styles.header}>
        <button type="button" onClick={goBack} aria-label="Go back" className={styles.back}>
          <ArrowLeftIcon size={21} aria-hidden="true" />
        </button>
        <h1>Streaks</h1>
      </header>

      <div className={styles.main}>
        {hydrated ? (
          <>
            <section className={styles.hero} aria-labelledby="streak-heading">
              <div className={styles.flame}>
                <StreakFlame size={132} />
              </div>
              <h2 id="streak-heading" className={styles.count}>
                <strong className="ds-tabular">{overall}</strong>
                <span>day streak</span>
              </h2>
              <p className={styles.best}>Best streak <b>{best} {best === 1 ? "day" : "days"}</b></p>

              <StreakWeek activeDays={snapshot.activeDays.overall} reference={now} />

              <div className={styles.today}>
                {activeToday ? (
                  <p className={styles.complete}><CheckIcon size={18} aria-hidden="true" />Today complete</p>
                ) : (
                  <>
                    <Button href="/quiz" accent={gold} fullWidth size="lg">
                      Play a game
                    </Button>
                    <p className={styles.rule}>Finish one supported game, submit a prediction, or place a pick to earn today’s streak credit.</p>
                  </>
                )}
              </div>
            </section>

            <details className={styles.rewards}>
              <summary className={styles.rewardsHeading}>
                <MedalIcon size={20} className="text-gold" aria-hidden="true" />
                <span>Rewards</span>
                {readyCount > 0 ? <span className={styles.ready}>{readyCount} ready to claim</span> : null}
                <ChevronRightIcon size={17} className={styles.chevron} aria-hidden="true" />
              </summary>
              <ul className={styles.rewardList} role="list">
                {streakMilestones.map((milestone) => {
                  const claimed = snapshot.claimedMilestones.includes(milestone.days);
                  const ready = snapshot.announcedMilestones.includes(milestone.days) && !claimed;
                  const RewardIcon = claimed ? CheckIcon : ready ? MedalIcon : LockIcon;
                  return (
                    <li key={milestone.days} className={styles.reward} data-ready={ready || undefined}>
                      <RewardIcon size={19} className={ready ? "text-gold" : "text-muted"} aria-hidden="true" />
                      <div className={styles.rewardLabel}>
                        <strong>{milestone.days}-day milestone</strong>
                        <span>{milestone.rewardLabel}</span>
                      </div>
                      {ready ? (
                        <Button accent={gold} variant="tonal" label={`Claim ${milestone.days}-day reward`} onClick={() => claim(milestone.days)}>
                          Claim
                        </Button>
                      ) : <span className={styles.rewardState}>{claimed ? "Claimed" : "Locked"}</span>}
                    </li>
                  );
                })}
              </ul>
              <p className="sr-only" role="status">{claimMessage}</p>
            </details>
          </>
        ) : <p className={styles.loading} role="status">Loading streak…</p>}
      </div>

      {reveal ? <PackRevealSequence items={reveal.items} completeLabel={reveal.label} actionLabel="Back to streaks" onComplete={() => setReveal(null)} /> : null}
    </div>
  );
}
