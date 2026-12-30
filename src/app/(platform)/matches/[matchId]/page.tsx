import { fantasyContestFor } from "@/mocks/fantasy";
import { matchById, matchDetailFor, sportFixtures } from "@/mocks/matches";
import { matchDemoAnchor } from "@/mocks/matches/anchor";
import { BasketballMatchPage } from "@/features/matches/match-page/basketball/basketball-match-page";
import { CricketMatchPage } from "@/features/matches/match-page/cricket/cricket-match-page";
import { FootballMatchPage } from "@/features/matches/match-page/football/football-match-page";
import { RaceMatchPage } from "@/features/matches/match-page/race/race-match-page";
import { nextMatchToPlay } from "@/features/matches/match-page/next-match";
import { MatchSummaryHeader } from "@/features/matches/components/match-summary-header";
import { MatchTabsView } from "@/features/matches/components/match-tabs-view";
import { MatchDetailContext } from "@/features/matches/components/match-detail-context";
import { allMockMatchIds } from "@/mocks/matches";
import { notFound } from "next/navigation";

import styles from "@/features/matches/components/match-detail.module.css";

/** Tennis still has the older page. */
const pages = { football: FootballMatchPage, basketball: BasketballMatchPage, cricket: CricketMatchPage, motorsport: RaceMatchPage, tennis: undefined };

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
  const Page = pages[match.sport];
  if (Page) {
    return <Page key={match.id} match={match} detail={detail} fantasy={match.sport === "football" ? fantasyContestFor(match) : undefined} next={match.status === "scheduled" ? undefined : nextMatchToPlay(match, sportFixtures, matchDemoAnchor)} />;
  }

  return (
    <div className={styles.page} data-match-detail>
      <div className={styles.frame}>
        <MatchSummaryHeader match={match} />
        <MatchTabsView match={match} detail={detail} />
        <MatchDetailContext match={match} />
      </div>
    </div>
  );
}
