"use client";

import { useEffect, useState } from "react";

import { UnderlineTabs, accentVar } from "@statoz/design-system/web";
import type { SportMatch } from "@/domain/matches";
import { MatchPicksPanel } from "@/features/picks";
import { MatchPredictTab } from "@/features/predictions";

import type { MatchDetailData } from "../types";
import { MatchLeaderboardTab } from "./match-leaderboard-tab";
import { MatchScoreboard } from "./match-scoreboard";
import styles from "./match-detail.module.css";
import { defaultMatchTab, matchTabFromHash, type MatchTab } from "../stats-presentation";

/**
 * The match surfaces of every sport but football, which has a page of its own:
 * the quizzes, the markets on the same fixture, the board those quizzes rank,
 * and the scoreboard.
 *
 * The tabs know about each other in exactly two places, both of which the app
 * has too: TOPS hands an unranked player to PREDICT, and PREDICT hands a
 * finished draft to PICKS.
 */

/** Labels only, as on the app's strip — the underline is the whole signal. */
const tabs: { id: MatchTab; label: string }[] = [
  { id: "predict", label: "PREDICT" },
  { id: "picks", label: "PICKS" },
  { id: "tops", label: "TOPS" },
  { id: "stats", label: "STATS" },
];

export function MatchTabsView({ match, detail }: { match: SportMatch; detail: MatchDetailData }) {
  const [activeTab, setActiveTab] = useState<MatchTab>(() => defaultMatchTab(match.status));
  useEffect(() => {
    const sync = () => {
      const tab = matchTabFromHash(window.location.hash);
      if (tab) setActiveTab(tab);
    };
    const task = window.setTimeout(sync, 0);
    window.addEventListener("hashchange", sync);
    return () => { window.clearTimeout(task); window.removeEventListener("hashchange", sync); };
  }, []);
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
        {activeTab === "tops" ? (
          <MatchLeaderboardTab match={match} detail={detail} onJoin={() => selectTab("predict")} />
        ) : null}
        {activeTab === "stats" ? <MatchScoreboard match={match} scoreboard={detail.scoreboard} /> : null}
      </div>
    </section>
  );
}
