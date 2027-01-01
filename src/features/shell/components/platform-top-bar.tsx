"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { Avatar, BrandIcon } from "@statoz/design-system/web";
import { loginHref, useAuthSession } from "@/features/auth";
import { useEconomy } from "@/features/economy";
import { usePlayerStanding } from "@/features/profile";
import { currentStreak, localDateKey, useIsStreakHydrated, useStreakSnapshot } from "@/features/streaks";
import { formatInt, formatOzCompact } from "@/shared/utils";
import { StreakIcon } from "./nav-icons";
import styles from "./platform-top-bar.module.css";
import { PlatformPrimaryNav } from "./platform-primary-nav";

export type PlatformTopBarProps = { title?: string; coins?: number; accent?: string };

/** The metal round a face in the Shop, until the player buys a frame of their own. */
const steel = "linear-gradient(150deg, #fff, #5cdfff 34%, #24407c 72%, #c27aff)";
/** From here on the exact count no longer fits a phone, so the bar rounds it and only the label says it in full. */
const longCount = 100_000;

/** The StatOz board hangs in the middle with two destinations on either side. Your coins are at one end, your streak and your face at the other. */
export function PlatformTopBar({ coins }: PlatformTopBarProps) {
  const pathname = usePathname();
  const player = usePlayerStanding();
  const router = useRouter();
  const session = useAuthSession();
  const economy = useEconomy();
  const streakSnapshot = useStreakSnapshot();
  const streakReady = useIsStreakHydrated();
  const streak = currentStreak(streakSnapshot, "overall");
  // The flame burns once today is played, and stands unlit until then.
  const fed = streakReady && streakSnapshot.activeDays.overall.includes(localDateKey());
  const purse = coins ?? economy.coins;

  return (
    <header className={styles.bar} data-platform-command-bar>
      <Link href="/" className={styles.crest} aria-label="StatOz Sports home">
        <BrandIcon name="logo" size={36} alt="" />
        <span>StatOz<small>SPORTS</small></span>
      </Link>
      {/* Coins bought fly to the coin in here, and coins spent leave from it (shop/components/moment.tsx), 18px in from the left. A guest has none yet: the first ones come with signing up. */}
      {session.status === "authenticated" ? <Link href="/shop?tab=coins" className={styles.purse} data-purse aria-label={`${formatInt(purse)} Oz Coins. Add coins`}>
        <BrandIcon name="ozCoins" size={24} alt="" /><b>{purse < longCount ? formatInt(purse) : formatOzCompact(purse)}</b><i aria-hidden="true" />
      </Link> : null}
      <PlatformPrimaryNav />
      <div className={styles.you}>
        <Link href="/streaks" className={styles.streak} data-lit={fed || undefined} aria-label={streakReady ? `Daily streak: ${streak} ${streak === 1 ? "day" : "days"}${fed ? "" : ", today still to play"}` : "Daily streak"}>
          <StreakIcon /><b>{streakReady ? formatInt(streak) : "–"}</b>
        </Link>
        {session.status === "authenticated" ? (
          <Link href="/profile" className={styles.face} aria-label={`${player.displayName}, level ${player.level}. Open profile`}
            aria-current={pathname.startsWith("/profile") ? "page" : undefined}>
            <Avatar src={player.avatarSrc} alt="" size={42} ring={player.frameColor ?? steel} ringWidth={2} />
            <em>{player.level}</em>
          </Link>
        ) : session.status === "guest" ? (
          // Straight to the login page, returning to wherever the guest was.
          <button type="button" className={styles.login} onClick={() => router.push(loginHref(`${pathname}${window.location.search}`))}>Log in</button>
        ) : (
          <span className={styles.face} aria-hidden="true"><i /></span>
        )}
      </div>
    </header>
  );
}
