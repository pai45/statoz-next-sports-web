"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

import { UnderlineTabs, accentVar } from "@statoz/design-system/web";
import type { SportMatch } from "@/domain/matches";
import type { FantasyContest } from "@/domain/fantasy";
import { MatchPicksPanel } from "@/features/picks";
import { MatchPredictTab } from "@/features/predictions";

import type { MatchDetailData } from "../types";
import { MatchLeaderboardTab } from "./match-leaderboard-tab";
import { MatchScoreboard } from "./match-scoreboard";
import styles from "./match-detail.module.css";
import { defaultMatchTab, matchTabFromHash, type MatchTab } from "../stats-presentation";

/** Football only, and not the first tab, so other matches never download it. */
const MatchFantasyTab = dynamic(() => import("@/features/fantasy/components/match-fantasy-tab").then((file) => file.MatchFantasyTab));

/**
 * The match surfaces: the quizzes, the markets on the same fixture, football's
 * fantasy teams, the board those quizzes rank, and the scoreboard.
 *
 * The tabs know about each other in exactly two places, both of which the app
 * has too: TOPS hands an unranked player to PREDICT, and PREDICT hands a
 * finished draft to PICKS.
 */

/** Labels only, as on the app's strip — the underline is the whole signal. */
const mainTabs: { id: MatchTab; label: string }[] = [
  { id: "predict", label: "PREDICT" },
  { id: "picks", label: "PICKS" },
  { id: "fantasy", label: "FANTASY" },
  { id: "tops", label: "TOPS" },
  { id: "stats", label: "STATS" },
];

export function MatchTabsView({ match, detail, fantasy }: { match: SportMatch; detail: MatchDetailData; fantasy?: FantasyContest }) {
  const tabs = match.sport === "football" ? mainTabs : mainTabs.filter((tab) => tab.id !== "fantasy");
  const [activeTab, setActiveTab] = useState<MatchTab>(() => defaultMatchTab(match.status));
  useEffect(() => {
    const sync = () => {
      const tab = matchTabFromHash(window.location.hash);
      if (tab && (tab !== "fantasy" || match.sport === "football")) setActiveTab(tab);
    };
    const task = window.setTimeout(sync, 0);
    window.addEventListener("hashchange", sync);
    return () => { window.clearTimeout(task); window.removeEventListener("hashchange", sync); };
  }, [match.sport]);
  const selectTab = (tab: MatchTab) => {
    setActiveTab(tab);
    // Keep the tab across a refresh or a shared link, without scrolling.
    window.history.replaceState(window.history.state, "", `#${tab}`);
  };
  const activeIndex = tabs.findIndex((tab) => tab.id === activeTab);
  return (
    <section className={styles.tabsBody} aria-label="Match content">
      <UnderlineTabs
        label="Match detail tabs"
        className={styles.mainTabs}
        tabs={tabs}
        activeIndex={activeIndex}
        onChange={(index) => selectTab(tabs[index].id)}
        accent={accentVar("cyan")}
      />

      <div className={styles.tabPanel}>
        {activeTab === "predict" ? (
          <MatchPredictTab
            match={match}
            quizzes={detail.quizzes}
          />
        ) : null}
        {activeTab === "picks" ? <MatchPicksPanel matchId={match.id} /> : null}
        {activeTab === "fantasy" ? <MatchFantasyTab match={match} contest={fantasy} /> : null}
        {activeTab === "tops" ? (
          <MatchLeaderboardTab match={match} detail={detail} onJoin={() => selectTab("predict")} />
        ) : null}
        {activeTab === "stats" ? <MatchScoreboard match={match} scoreboard={detail.scoreboard} /> : null}
      </div>
    </section>
  );
}
