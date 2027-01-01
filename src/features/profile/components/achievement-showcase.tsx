"use client";
import { typography } from "@statoz/design-system/web/tokens/typography";

import { useState, type CSSProperties } from "react";

import {
  accentVar,
  ChevronRightIcon,
  Glyph,
  FilterChips,
  LockIcon,
  Progress,
  rarityVar,
  withAlpha,
} from "@statoz/design-system/web";

import {
  achievementCatalog,
  achievementCurrent,
  achievementGroupLabels,
  achievementGroups,
  achievementsForGroup,
  achievementProgress,
  isUnlocked,
  previewAchievements,
  unlockedAchievementCount,
  unlockedCountForGroup,
} from "../data/achievements";
import type { Achievement, AchievementGroup, AchievementStats } from "../types";

import { Section } from "@/features/matches/match-page/parts";
import { Modal } from "@/shared/ui";
import club from "./clubhouse.module.css";
import { ProfilePanel } from "./profile-panel";
import styles from "./profile.module.css";

/**
 * The achievements teaser: the unlocked count, and a row of badges led by the
 * ones already earned.
 *
 * Flutter's header arrow pushes a whole screen. There is no such route here, so
 * the card opens its own catalogue instead — same content, same grouping, and
 * no placeholder route activated to reach it. Badges stagger in on first paint,
 * which is the gratification beat the app spends its animation controller on.
 */

const gold = accentVar("gold");
const previewCount = 4;

export type AchievementShowcaseProps = {
  stats: AchievementStats;
  featured?: boolean;
};

export function AchievementShowcase({ stats, featured }: AchievementShowcaseProps) {
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<Achievement | null>(null);

  const total = achievementCatalog.length;
  const unlocked = unlockedAchievementCount(stats);
  const preview = previewAchievements(stats, previewCount);

  const more = (
    <button type="button" className={club.more} onClick={() => setOpen(true)}
      aria-label={`View all achievements, ${unlocked} of ${total} unlocked`}>
      {unlocked} / {total} <ChevronRightIcon size={18} />
    </button>
  );
  const medals = (
    <ul className={club.shelf}>
      {preview.map((achievement, index) => (
        <li key={achievement.id} className={styles.badgeIn} style={{ "--enter-delay": `${index * 65}ms` } as CSSProperties}>
          <AchievementBadge achievement={achievement} stats={stats} onOpen={() => setDetail(achievement)} />
        </li>
      ))}
    </ul>
  );

  return (
    <>
      {featured ? (
        <Section title="Achievements" end={more}>{medals}</Section>
      ) : (
        <ProfilePanel className="text-foreground">
          <div className="p-4">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold">Achievements</h2>
              {more}
            </div>
            {medals}
          </div>
        </ProfilePanel>
      )}

      {open ? (
        <AchievementCatalogue
          stats={stats}
          onClose={() => setOpen(false)}
          onOpenDetail={setDetail}
        />
      ) : null}

      {detail ? (
        <AchievementDetail
          achievement={detail}
          stats={stats}
          onClose={() => setDetail(null)}
        />
      ) : null}
    </>
  );
}

/** The same medal is used on the shelf, in the catalogue and when inspected. */
function Medal({ achievement, unlocked }: { achievement: Achievement; unlocked: boolean }) {
  return (
    <span className={club.medal} data-earned={unlocked || undefined} aria-hidden
      style={{ "--metal": rarityVar(achievement.tier) } as CSSProperties}>
      <i><Glyph name={achievement.icon} size={32} /></i>
      {!unlocked && <span><LockIcon size={14} /></span>}
    </span>
  );
}

export function AchievementBadge({
  achievement,
  stats,
  onOpen,
}: {
  achievement: Achievement;
  stats: AchievementStats;
  onOpen: () => void;
}) {
  const unlocked = isUnlocked(achievement, stats);
  const progress = achievementProgress(achievement, stats);
  const started = !unlocked && progress > 0;
  const tier = rarityVar(achievement.tier);

  return (
    <button
      type="button"
      onClick={onOpen}
      className={club.badge}
      aria-label={`${achievement.title}. ${unlocked ? "Unlocked" : `${Math.round(progress * 100)}% complete`}`}
    >
      <Medal achievement={achievement} unlocked={unlocked} />
      <span>{achievement.title}</span>
      {started ? (
        <span className="block w-4/5">
          <Progress
            value={progress}
            accent={tier}
            label={`${achievement.title} progress`}
            height={3}
          />
        </span>
      ) : null}
    </button>
  );
}

/* ---- The full catalogue ---------------------------------------------------- */

function AchievementCatalogue({
  stats,
  onClose,
  onOpenDetail,
}: {
  stats: AchievementStats;
  onClose: () => void;
  onOpenDetail: (achievement: Achievement) => void;
}) {
  const [group, setGroup] = useState<AchievementGroup>("games");
  const badges = achievementsForGroup(group);
  const labels = achievementGroups.map((key) =>
    `${achievementGroupLabels[key]} ${unlockedCountForGroup(stats, key)}/${achievementsForGroup(key).length}`,
  );

  return (
    <Modal
      title="Achievements"
      size="full"
      onClose={onClose}
    >
      <FilterChips label="Achievement groups" accent={gold}
        options={labels} selected={labels[achievementGroups.indexOf(group)]}
        onSelect={(label) => setGroup(achievementGroups[labels.indexOf(label)])} />
      <ul className={club.catalogue}>
        {badges.map((achievement) => (
          <li key={achievement.id}>
            <AchievementBadge
              achievement={achievement}
              stats={stats}
              onOpen={() => onOpenDetail(achievement)}
            />
          </li>
        ))}
      </ul>
    </Modal>
  );
}

/* ---- One badge, up close --------------------------------------------------- */

function AchievementDetail({
  achievement,
  stats,
  onClose,
}: {
  achievement: Achievement;
  stats: AchievementStats;
  onClose: () => void;
}) {
  const unlocked = isUnlocked(achievement, stats);
  const tier = rarityVar(achievement.tier);
  const current = achievementCurrent(achievement, stats);

  return (
    <Modal
      title={unlocked ? "Unlocked" : "In progress"}
      size="dialog"
      onClose={onClose}
    >
      <div className="flex flex-col items-center px-6 pb-7 pt-5 text-center">
        <Medal achievement={achievement} unlocked={unlocked} />

        <h3
          className="mt-4 font-display font-black leading-tight"
          style={{ fontSize: typography.sizeRem.p17, letterSpacing: "var(--ds-tracking-label)" }}
        >
          {achievement.title.toUpperCase()}
        </h3>
        <p className="mt-2 text-sm leading-body text-muted">
          {achievement.description}
        </p>

        <span
          className="mt-3 px-2 py-0.5 font-display font-black leading-none"
          style={{
            fontSize: typography.sizeRem.p10,
            letterSpacing: "var(--ds-tracking-wide)",
            color: tier,
            border: `1px solid ${withAlpha(tier, 0.5)}`,
          }}
        >
          {achievement.tier.toUpperCase()}
        </span>

        {achievement.target > 1 ? (
          <div className="mt-5 w-full">
            <div className="flex items-baseline justify-between">
              <span
                className="font-display font-black leading-none text-muted"
                style={{ fontSize: typography.sizeRem.p10, letterSpacing: "var(--ds-tracking-wide)" }}
              >
                PROGRESS
              </span>
              <span
                className="ds-tabular font-display font-black leading-none"
                style={{ fontSize: typography.sizeRem.p11, color: tier }}
              >
                {current} / {achievement.target}
              </span>
            </div>
            <div className="mt-2">
              <Progress
                value={achievementProgress(achievement, stats)}
                accent={tier}
                label={`${achievement.title} progress`}
                height={5}
              />
            </div>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
