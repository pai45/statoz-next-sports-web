"use client";

import { AdSlot } from "@/features/ads";
import { AuthBoundary } from "@/features/auth";
import { Head, Page, TabLinks } from "@/shared/ui";
import { publicAsset } from "@/shared/config/base-path";

import { Picks } from "./picks-tab";
import { Predictions } from "./predictions-tab";
import { Quizzes } from "./quizzes-tab";

/**
 * What you have played, one tab a kind: predictions, picks and quizzes. Every
 * ticket opens what it is about; how it ended is on its stub.
 */
export type HistorySection = "predict" | "pick" | "quizzes";

const tabs: readonly { id: HistorySection; label: string; href: string }[] = [
  { id: "predict", label: "Predictions", href: "/profile/history/predict" },
  { id: "pick", label: "Picks", href: "/profile/history/pick" },
  { id: "quizzes", label: "Quizzes", href: "/profile/history/quizzes" },
];

export function ProfileHistoryScreen({ section }: { section: HistorySection }) {
  return (
    <AuthBoundary intent="view your history" message="Log in to see your predictions, picks and quizzes." returnTo={`/profile/history/${section}`}>
      <Page label="History" wide scene={{ picture: publicAsset("/assets/backgrounds/hub/football-wide.svg") }}>
        <Head title="History" back="/profile" backLabel="Go back" came />
        <TabLinks label="What you played" items={tabs} current={section} />
        {section === "predict" ? <Predictions /> : section === "pick" ? <Picks /> : <Quizzes />}
        <div style={{ marginTop: 26 }}><AdSlot placement="history-feed" /></div>
      </Page>
    </AuthBoundary>
  );
}
