"use client";

import { useState, type ReactNode } from "react";

import { GameIcon, GroupsIcon, MatchIcon, PickIcon } from "@statoz/design-system/web";
import { sportOrder, type Sport } from "@/domain/sports";
import { AdSlot } from "@/features/ads";
import { AuthBoundary } from "@/features/auth";
// Direct paths, not the games barrel, which would import the profile barrel
// back through the game screens it loads.
import { dayKeyFor, parseDayKey, todayKey } from "@/features/games/daily/day";
import { useQuizHistory } from "@/features/games/history/use-quiz-history";
import { matchById, SportIcon, TeamBadge } from "@/features/matches";
import { labelFor } from "@/features/matches/components/sport-hub-tabs";
import { pickHistoryRecords, predictionHistoryRecords, type HistorySection, type HistoryStatus } from "@/mocks/profile";
import { Chips, Empty, Group, Head, Key, Page, Row, TabLinks, type RowTone } from "@/shared/ui";
import { formatInt } from "@/shared/utils";

import { useIsHydrated } from "../state/profile-identity";

/**
 * What you have played, one tab a kind: predictions, picks and quizzes. Every
 * line opens what it is about; how it ended is on the right.
 */

const tabs: readonly { id: HistorySection; label: string; href: string }[] = [
  { id: "predict", label: "Predictions", href: "/profile/history/predict" },
  { id: "pick", label: "Picks", href: "/profile/history/pick" },
  { id: "quizzes", label: "Quizzes", href: "/profile/history/quizzes" },
];

type Entry = { id: string; sport: Sport; dayKey: string; row: ReactNode };

export function ProfileHistoryScreen({ section }: { section: HistorySection }) {
  return (
    <AuthBoundary intent="view your history" message="Log in to see your predictions, picks and quizzes." returnTo={`/profile/history/${section}`}>
      <Page label="History">
        <Head title="History" back="/profile" backLabel="Back to profile" />
        <TabLinks label="What you played" items={tabs} current={section} />
        {section === "predict" ? <Predictions /> : section === "pick" ? <Picks /> : <Quizzes />}
      </Page>
    </AuthBoundary>
  );
}

/* ---- The days ------------------------------------------------------------------------ */

const dayName = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" });

function sayDay(dayKey: string, today: string): string {
  if (dayKey === today) return "Today";
  const day = parseDayKey(dayKey), now = parseDayKey(today);
  if (!day || !now) return dayKey;
  if (dayKey === dayKeyFor(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))) return "Yesterday";
  return day.getFullYear() === now.getFullYear() ? dayName.format(day) : `${dayName.format(day)} ${day.getFullYear()}`;
}

/** The sports there is something for, then a day at a time. */
function Days({ entries, empty }: { entries: Entry[]; empty: ReactNode }) {
  const [sport, setSport] = useState<Sport | "all">("all");
  const sports = sportOrder.filter((one) => entries.some((entry) => entry.sport === one));
  const shown = sport === "all" || !sports.includes(sport) ? entries : entries.filter((entry) => entry.sport === sport);
  const today = todayKey();
  if (!entries.length) return empty;
  return (
    <>
      {sports.length > 1 ? (
        <Chips label="Sport" items={[{ id: "all", label: "All" }, ...sports.map((id) => ({ id, label: id === "motorsport" ? "F1" : labelFor(id) }))]} selected={shown === entries ? "all" : sport} onSelect={setSport} />
      ) : null}
      {[...new Set(shown.map((entry) => entry.dayKey))].map((dayKey) => (
        <Group key={dayKey} title={sayDay(dayKey, today)}>{shown.filter((entry) => entry.dayKey === dayKey).map((entry) => entry.row)}</Group>
      ))}
      <div style={{ marginTop: 26 }}><AdSlot placement="history-feed" /></div>
    </>
  );
}

const newestFirst = (entries: Entry[]) => entries.sort((a, b) => b.dayKey.localeCompare(a.dayKey));

/* ---- The three tabs ------------------------------------------------------------------ */

function Quizzes() {
  const hydrated = useIsHydrated();
  const plays = useQuizHistory();
  const entries = plays.map((play): Entry => ({
    id: play.id, sport: play.sport, dayKey: play.dayKey,
    row: <Row key={play.id} mark={play.game === "duel" ? <GroupsIcon size={26} /> : <SportIcon sport={play.sport} size={26} />} title={play.name} note={play.opponent ? `v ${play.opponent}` : labelFor(play.sport)} value={play.score} tone={play.tone} href={play.href} action="See the result" />,
  }));
  if (!hydrated) return null;
  return <Days entries={entries} empty={<Empty icon={<GameIcon size={38} />} action={<Key href="/quiz">Play today’s quiz</Key>}>Finish a quiz and it shows up here</Empty>} />;
}

/** What is still open says so in words; the rest says what came of it. */
const open: Partial<Record<HistoryStatus, { value: string; tone?: RowTone }>> = {
  live: { value: "Live", tone: "live" },
  pending: { value: "Upcoming" },
  unresolved: { value: "Waiting" },
};

const crests = (match: NonNullable<ReturnType<typeof matchById>>) => match.sport === "motorsport"
  ? <SportIcon sport="motorsport" size={26} />
  : <><TeamBadge team={match.home} size={30} /><TeamBadge team={match.away} size={30} /></>;

function Predictions() {
  const entries = newestFirst(predictionHistoryRecords.flatMap((record): Entry[] => {
    const match = matchById(record.matchId);
    if (!match) return [];
    const won = record.status === "won";
    const end = open[record.status] ?? { value: `${record.correct}/${record.questions}`, tone: won ? "hit" as const : "miss" as const };
    return [{
      id: record.id, sport: record.sport, dayKey: dayKeyFor(new Date(record.submittedAt)),
      row: <Row key={record.id} mark={crests(match)} title={match.sport === "motorsport" ? match.home.name : `${match.home.name} v ${match.away.name}`} note={match.leagueLabel} {...end} under={won ? `+${record.potentialXp} XP` : undefined} href={`/matches/${match.id}`} />,
    }];
  }));
  return <Days entries={entries} empty={<Empty icon={<MatchIcon size={38} />} action={<Key href="/">See today’s matches</Key>}>Predict a match and it shows up here</Empty>} />;
}

function Picks() {
  const entries = newestFirst(pickHistoryRecords.flatMap((record): Entry[] => {
    const match = matchById(record.matchId);
    if (!match) return [];
    const profit = record.payoutOz - record.stakeOz;
    const end = open[record.status] ?? (record.status === "voided"
      ? { value: "Returned" }
      : { value: `${profit >= 0 ? "+" : "−"}${formatInt(Math.abs(profit))} Oz`, tone: profit >= 0 ? "hit" as const : "miss" as const });
    return [{
      id: record.id, sport: record.sport, dayKey: dayKeyFor(new Date(record.submittedAt)),
      row: <Row key={record.id} mark={crests(match)} title={record.outcome} note={record.market} {...end} under={`${formatInt(record.stakeOz)} Oz in`} href={`/picks/${record.marketId}`} />,
    }];
  }));
  return <Days entries={entries} empty={<Empty icon={<PickIcon size={38} />} action={<Key href="/picks">See today’s picks</Key>}>Make a pick and it shows up here</Empty>} />;
}
