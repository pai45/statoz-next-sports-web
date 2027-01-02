"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CSSProperties } from "react";

import { LeaderboardIcon, MatchesIcon, QuizIcon, ShopIcon } from "./nav-icons";
import styles from "./platform-top-bar.module.css";

const destinations = [
  { label: "Matches", href: "/", icon: <MatchesIcon />, owns: /^\/($|(matches|leagues|players|picks|scoreline)(\/|$))/ },
  { label: "Quiz", href: "/quiz", icon: <QuizIcon />, owns: /^\/(quiz|games)(\/|$)/ },
  { label: "Shop", href: "/shop", icon: <ShopIcon />, owns: /^\/shop/ },
  { label: "Leaderboard", href: "/leaderboard", icon: <LeaderboardIcon />, owns: /^\/leaderboard/ },
];

/**
 * The same four destinations at the top on desktop and at the bottom on phones.
 * At the top they are words, two on either side of the StatOz board. A phone
 * gives each its icon, and the one you are on stands up out of the bar.
 */
export function PlatformPrimaryNav({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();
  const active = destinations.findIndex(({ owns }) => owns.test(pathname));

  return (
    <nav aria-label="Primary" className={mobile ? styles.mobileNav : styles.nav} style={{ "--at": Math.max(active, 0) } as CSSProperties}>
      {mobile && <span className={styles.plate} data-out={active < 0 || undefined} />}
      {destinations.map(({ label, href, icon }, index) => (
        <Link key={href} href={href} aria-current={index === active ? "page" : undefined} className={styles.tab}>{mobile && icon}<span>{label}</span></Link>
      ))}
    </nav>
  );
}
