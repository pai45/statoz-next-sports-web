"use client";
import { typography } from "@statoz/design-system/web/tokens/typography";

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { accentVar, ChevronRightIcon, FlameIcon, withAlpha } from "@statoz/design-system/web";
import { useCountUp } from "@/shared/hooks";

import type { ProfileStat } from "../types";

import styles from "./clubhouse.module.css";
import { ProfilePanel } from "./profile-panel";

/**
 * A telemetry band: an accent-titled header with an optional streak, over a row
 * of matte HUD cells. Career, predictions and picks all read as the same
 * instrument because they share it.
 *
 * Flutter puts a HISTORY link in the header when there is an archive to open.
 * The web keeps that affordance as a real link so keyboard and touch users can
 * reach the corresponding profile history route.
 */

const gold = accentVar("gold");

export type StatBandProps = {
  title: string;
  accent: string;
  icon: ReactNode;
  stats: ProfileStat[];
  /** A running streak, shown only while one is actually running. */
  streak?: number;
  /** Profile history route for this telemetry band. */
  historyHref?: string;
};

export function StatBand({
  title,
  accent,
  icon,
  stats,
  streak = 0,
  historyHref,
}: StatBandProps) {
  if (historyHref) {
    return (
      <Link href={historyHref} aria-label={`${title} history`} className={styles.ticket} style={{ "--tone": accent } as CSSProperties}>
        <span className={styles.mode}>
          {icon} {title}
          {streak > 0 && <StreakBadge value={streak} />}
        </span>
        <span className={styles.numbers}>
          {stats.map((stat) => (
            <span key={stat.label}><b><StatValue stat={stat} /></b>{stat.label}</span>
          ))}
        </span>
        <span className={styles.stub}><ChevronRightIcon size={22} />History</span>
      </Link>
    );
  }

  return (
    <ProfilePanel>
      <div className="p-3.5">
        <div className="flex items-center gap-2.25">
          <span aria-hidden className="grid size-5 place-items-center" style={{ color: accent }}>
            {icon}
          </span>
          <h2
            className="font-display font-black leading-none"
            style={{ fontSize: typography.sizeRem.p15, letterSpacing: "var(--ds-tracking-label)", color: accent }}
          >
            {title}
          </h2>
          {streak > 0 ? <StreakBadge value={streak} /> : null}
        </div>

        <div className="mt-3 flex gap-2">
          {stats.map((stat) => (
            <StatCell key={stat.label} stat={stat} accent={accent} />
          ))}
        </div>
      </div>
    </ProfilePanel>
  );
}

function StreakBadge({ value }: { value: number }) {
  return (
    <span
      className="ml-1 flex items-center gap-1"
      style={{ color: gold }}
      aria-label={`${value} in a row`}
    >
      <FlameIcon size={16} />
      <span className="ds-tabular font-display text-xs font-black leading-none">
        {value}
      </span>
    </span>
  );
}

/**
 * One cell. A number counts up on first paint — Flutter animates the same 600ms
 * ease-out — while anything that is not a number simply appears.
 */
function StatValue({ stat }: { stat: ProfileStat }) {
  const shown = useCountUp(stat.value);
  return stat.value === undefined ? (stat.text ?? "") : `${shown}${stat.suffix ?? ""}`;
}

function StatCell({ stat, accent }: { stat: ProfileStat; accent: string }) {
  // Edge layer with the fill inset a pixel inside it: a clip path crops a
  // border away, so the hairline has to be a layer of its own.
  return (
    <div className="relative h-16 min-w-0 flex-1">
      <span
        aria-hidden
        className="absolute inset-0"
        style={{
          clipPath: "var(--ds-clip-field)",
          background: withAlpha("var(--ds-color-border-strong)", 0.3),
        }}
      />
      <span
        aria-hidden
        className="absolute inset-px"
        style={{
          clipPath: "var(--ds-clip-field)",
          background: "var(--ds-color-background-secondary)",
        }}
      />
      <div className="relative flex h-full flex-col justify-center px-3">
        <span
          className="truncate font-display font-black leading-none"
          style={{
            fontSize: typography.sizeRem.p10,
            letterSpacing: "var(--ds-tracking-wide)",
            color: withAlpha(accent, 0.9),
          }}
        >
          {stat.label}
        </span>
        <span className="ds-tabular mt-1.5 truncate font-display text-xl font-black leading-none">
          <StatValue stat={stat} />
        </span>
      </div>
    </div>
  );
}
