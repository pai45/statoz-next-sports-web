import { fantasyContestFor } from "@/mocks/fantasy";
import { matchById, matchDetailFor, motorsportWeekendFor } from "@/mocks/matches";
import { MatchSummaryHeader } from "@/features/matches/components/match-summary-header";
import { MatchTabsView } from "@/features/matches/components/match-tabs-view";
import { MatchDetailContext } from "@/features/matches/components/match-detail-context";
import { MotorsportWeekendSchedule } from "@/features/matches/components/motorsport-weekend-schedule";
import { sessionForWeekend } from "@/features/matches/motorsport-weekend";
import { allMockMatchIds } from "@/mocks/matches";
import { notFound } from "next/navigation";

import styles from "@/features/matches/components/match-detail.module.css";

export function generateStaticParams() {
  return allMockMatchIds.map((matchId) => ({ matchId }));
}

export default async function MatchDetailPage({
  params,
}: {
  params: Promise<{ matchId: string }>;
}) {
  const resolvedParams = await params;
  const match = matchById(resolvedParams.matchId);

  if (!match) {
    notFound();
  }
  const detail = matchDetailFor(match);
  const weekend = motorsportWeekendFor(match);
  const session = weekend?.sessions.find(item => item.fixtureId === match.id);

  return (
    <div className={styles.page} data-match-detail>
      <div className={styles.frame} data-motorsport={Boolean(weekend) || undefined}>
        {weekend ? <div className={styles.weekendHeader}>
          <MatchSummaryHeader match={match} motorsportSession={session && sessionForWeekend(weekend, session)} />
          <MotorsportWeekendSchedule weekend={weekend} currentFixtureId={match.id} />
        </div> : <MatchSummaryHeader match={match} />}
        <MatchTabsView match={match} detail={detail} fantasy={fantasyContestFor(match)} />
        <MatchDetailContext match={match} />
      </div>
    </div>
  );
}
