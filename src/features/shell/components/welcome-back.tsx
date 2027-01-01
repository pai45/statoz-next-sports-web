"use client";

import { useEffect } from "react";

import { Avatar, BrandIcon } from "@statoz/design-system/web";
import { greeted } from "@/features/auth/state/greeting";
import { useProfileIdentity } from "@/features/profile/state/profile-identity";
import { usePlayerStanding } from "@/features/profile/state/player-standing";
import { currentStreak, useStreakSnapshot } from "@/features/streaks/state/streak-store";

import styles from "./welcome-back.module.css";

const stays = 3200;

/** Somebody who has been here before gets their own plate for a moment, over whatever page they came back to. */
export function WelcomeBack() {
  const { displayName } = useProfileIdentity();
  const player = usePlayerStanding();
  const streak = currentStreak(useStreakSnapshot(), "overall");

  useEffect(() => {
    const timer = window.setTimeout(greeted, stays);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className={styles.plate} role="status" style={{ animationDuration: `${stays}ms` }}>
      <Avatar src={player.avatarSrc} alt="" size={48} ring="linear-gradient(150deg, #fff, #5cdfff 34%, #24407c 72%, #c27aff)" ringWidth={2.5} />
      <span>{displayName ? `Welcome back, ${displayName}` : "Welcome back"}</span>
      {streak > 0 ? <b aria-label={`${streak}-day streak`}><BrandIcon name="streak" size={28} alt="" />{streak}</b> : null}
    </div>
  );
}
