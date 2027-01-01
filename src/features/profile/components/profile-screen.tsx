"use client";

import { useEffect, useState } from "react";

import { accentVar, GameIcon, MatchIcon, PickIcon } from "@statoz/design-system/web";
import { sportOrder } from "@/domain/sports";
import { AdSlot } from "@/features/ads";
import { AuthBoundary } from "@/features/auth";
import { equipCosmetic } from "@/features/economy";
import { useQuizHistory } from "@/features/games/history/use-quiz-history";
import { css, Section } from "@/features/matches/match-page/parts";
import match from "@/features/matches/match-page/match-page.module.css";
import {
  pickHistoryRecords,
  predictionHistoryRecords,
} from "@/mocks/profile";

import {
  loadOrCreatePlayerTag,
  saveAvatar,
  saveBanner,
  useIsHydrated,
  useProfileIdentity,
} from "../state/profile-identity";
import { playerDisplayName } from "../state/player-standing";
import { usePlayerProgress } from "../state/player-progress";
import type { ProfileStat } from "../types";

import { AchievementShowcase } from "./achievement-showcase";
import { FollowingBand } from "./following-band";
import { AvatarEditor, BannerEditor } from "./identity-editors";
import { OzCoinTracker } from "./oz-coin-tracker";
import { ProfileActions } from "./profile-actions";
import { ProfileTabs, Today, Mastery, type ProfileTab } from "./profile-sections";
import { ProfileHero } from "./profile-hero";
import styles from "./clubhouse.module.css";
import { StatBand } from "./stat-band";
import { TimeZoneCard } from "./time-zone-card";

const cyan = accentVar("cyan");
const lime = accentVar("lime");
const orange = accentVar("orange");

const settledPredictionRecords = predictionHistoryRecords.filter(
  (record) => record.status === "won" || record.status === "lost",
);
const settledPredictionAnswers = settledPredictionRecords.reduce(
  (total, record) => total + record.answered,
  0,
);
const correctPredictionAnswers = settledPredictionRecords.reduce(
  (total, record) => total + record.correct,
  0,
);
const predictionAccuracy = settledPredictionAnswers === 0
  ? 0
  : Math.round((correctPredictionAnswers / settledPredictionAnswers) * 100);

const settledPickRecords = pickHistoryRecords.filter(
  (record) => record.status === "won" || record.status === "lost",
);
const wonPickRecords = settledPickRecords.filter(
  (record) => record.status === "won",
).length;
const pickWinRate = settledPickRecords.length === 0
  ? 0
  : Math.round((wonPickRecords / settledPickRecords.length) * 100);
const activePickRecords = pickHistoryRecords.filter(
  (record) =>
    record.status === "live" ||
    record.status === "pending" ||
    record.status === "unresolved",
).length;

type Editing = "avatar" | "banner" | null;

export function ProfileScreen() {
  return (
    <AuthBoundary
      intent="view your profile"
      message="Log in to see your progress, achievements and match history."
      returnTo="/profile"
    >
      <PlayerProfile />
    </AuthBoundary>
  );
}

function PlayerProfile() {
  const hydrated = useIsHydrated();
  const identity = useProfileIdentity();
  const progress = usePlayerProgress();
  const [tab, setTab] = useState<ProfileTab>("Career");
  const [editing, setEditing] = useState<Editing>(null);

  /**
   * Minting the tag is a write to the identity store, and the store pushes the
   * new value straight back through `identity` — so the effect only ever
   * touches the external system. It cannot run during render: the mint draws a
   * random seed, and a server render would spell a different tag.
   */
  useEffect(() => {
    if (hydrated) loadOrCreatePlayerTag();
  }, [hydrated]);

  const { achievements } = progress;
  const quizzes = useQuizHistory();
  const sport = sportOrder.includes(identity.primarySport) ? identity.primarySport : "football";

  /** The dossier and its history routes project the same demo archive. */
  const predictStats: ProfileStat[] = [
    { label: "PLAYED", value: predictionHistoryRecords.length },
    { label: "ACCURACY", value: predictionAccuracy, suffix: "%" },
    { label: "CORRECT", value: correctPredictionAnswers },
  ];

  const pickStats: ProfileStat[] = [
    { label: "PICKS", value: pickHistoryRecords.length },
    { label: "WIN RATE", value: pickWinRate, suffix: "%" },
    { label: "ACTIVE", value: activePickRecords },
  ];

  const quizStats: ProfileStat[] = [
    { label: "PLAYED", value: quizzes.length },
    { label: "SOLVED", value: quizzes.filter((play) => play.game !== "duel" && play.tone === "hit").length },
    { label: "DUELS WON", value: quizzes.filter((play) => play.game === "duel" && play.tone === "hit").length },
  ];

  return (
    <div className={`${match.page} ${styles.profile}`} data-profile-page style={css({
      "--home": cyan, "--home-kit": accentVar("blue"),
      "--away": accentVar("violet"), "--away-kit": accentVar("violet"),
    })}>
      <ProfileHero
        progress={progress}
        displayName={identity.displayName || playerDisplayName}
        playerTag={identity.playerTag}
        onEditAvatar={() => setEditing("avatar")}
        onEditBanner={() => setEditing("banner")}
      />

      <ProfileTabs selected={tab} onSelect={setTab} />
      <div id="profile-panel" className={match.body} role="tabpanel" aria-labelledby={`profile-${tab}`}>
        {tab === "Career" && (
          <>
            <div className={styles.career}>
              <div className={match.beside}>
                <AchievementShowcase stats={achievements} featured />
                <Today sport={sport} />
              </div>
              <section aria-label="History" className={styles.records}>
                <StatBand title="Predictions" accent={cyan} icon={<MatchIcon size={21} />}
                  stats={predictStats} historyHref="/profile/history/predict" />
                <StatBand title="Picks" accent={lime} icon={<PickIcon size={21} />}
                  stats={pickStats} historyHref="/profile/history/pick" />
                <StatBand title="Quizzes" accent={orange} icon={<GameIcon size={21} />}
                  stats={quizStats} historyHref="/profile/history/quizzes" />
              </section>
            </div>
            <Mastery progress={progress} />
          </>
        )}
        {tab === "Wallet" && <OzCoinTracker />}
        {tab === "Account" && (
          <div className={match.grid}>
            <Section title="Preferences">
              <FollowingBand identity={{ ...identity, primarySport: sport }} />
              <TimeZoneCard selectedId={identity.timeZoneId} />
            </Section>
            <Section title="Help & account"><ProfileActions /></Section>
          </div>
        )}
      </div>
      <AdSlot placement="profile-dossier" className={match.body} />

      {editing === "avatar" ? (
        <AvatarEditor
          selectedId={identity.avatarId}
          onCancel={() => setEditing(null)}
          onSave={(avatarId) => {
            saveAvatar(avatarId);
            equipCosmetic("avatar", avatarId);
            setEditing(null);
          }}
        />
      ) : null}

      {editing === "banner" ? (
        <BannerEditor
          selectedId={identity.bannerId}
          onCancel={() => setEditing(null)}
          onSave={(bannerId) => {
            saveBanner(bannerId);
            equipCosmetic("banner", bannerId);
            setEditing(null);
          }}
        />
      ) : null}
    </div>
  );
}
