"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { CSSProperties } from "react";
import type { PlayerSummary } from "@/domain/players";

import { EventBusyIcon, InsightsIcon, NoDataState, UnderlineTabs, type UnderlineTab } from "@statoz/design-system/web";
import type { LeagueHubSnapshot, LeagueStandingRow } from "@/domain/leagues";
import type { SportMatch, SportTeam } from "@/domain/matches";
import type { PickMarket } from "@/domain/predictions";
import { SportFixtureCard, TeamBadge } from "@/features/matches";
import { PickMarketCard, selectPositionsForMarket, usePickTrading, usePicks } from "@/features/picks";
import { groupMotorsportFixtures } from "@/mocks/matches/motorsport";

import { DetailTopBar, SectionHeading } from "./league-hub-screen";
import styles from "./league-hub.module.css";

const teamTabs: UnderlineTab[] = [
  { id: "matches", label: "MATCHES" },
  { id: "predictions", label: "PREDICTIONS" },
  { id: "players", label: "PLAYERS" },
];

export function TeamDetailScreen({ snapshot, competitor, fixtures, markets, players }: {
  snapshot: LeagueHubSnapshot;
  competitor: SportTeam;
  fixtures: SportMatch[];
  markets: PickMarket[];
  players: PlayerSummary[];
}) {
  const picks = usePicks();
  const trading = usePickTrading();
  const tab = useSearchParams().get("tab");
  const tabIndex = Math.max(0,teamTabs.findIndex(item=>item.id===tab));
  function setTabIndex(index:number) {
    window.history.replaceState(null,"",window.location.pathname+(index?"?tab="+teamTabs[index].id:""));
  }
  const standing = snapshot.groups.flatMap((group) => group.rows).find((row) => row.competitor.id === competitor.id);

  return (
    <div className={styles.teamPage} style={{ "--league-accent": snapshot.accent } as CSSProperties}>
      <DetailTopBar title={`${snapshot.shortCode} · ${competitor.shortName}`} fallback={`/leagues/${snapshot.id}`} />
      <main className={styles.teamContent}>
        <TeamHeader competitor={competitor} standing={standing} />
        <p className={styles.teamSeason}>{snapshot.seasonLabel}</p>
        <UnderlineTabs label={`${competitor.name} sections`} tabs={teamTabs} activeIndex={tabIndex} accent={snapshot.accent} onChange={setTabIndex} />
        {tabIndex === 0 ? <Matches fixtures={fixtures} /> : null}
        {tabIndex === 1 ? <Predictions markets={markets} picks={picks} trading={trading} /> : null}
        {tabIndex === 2 ? <Roster snapshot={snapshot} players={players} /> : null}
      </main>
      {trading.overlays}
    </div>
  );
}

function Matches({ fixtures }: { fixtures: SportMatch[] }) {
  return <section><SectionHeading label="SEASON MATCHES" />{fixtures.length ? <ul className={styles.cardGrid}>{groupMotorsportFixtures(fixtures).map((match) => <li key={match.id}><SportFixtureCard match={match} /></li>)}</ul> : <NoDataState icon={EventBusyIcon} title="No fixtures" message="No fixtures for this competitor in the committed season snapshot." />}</section>;
}

function Predictions({ markets, picks, trading }: { markets: PickMarket[]; picks: ReturnType<typeof usePicks>; trading: ReturnType<typeof usePickTrading> }) {
  return <section><SectionHeading label="PREDICTIONS" />{markets.length ? <div className={styles.cardGrid}>{markets.map((market) => <PickMarketCard key={market.id} market={market} positions={selectPositionsForMarket(picks, market.id)} onPick={(selected, outcomeId) => trading.openTrade(selected, outcomeId)} onClaim={trading.claim} />)}</div> : <NoDataState icon={InsightsIcon} title="No predictions" message="No prediction markets for this competitor." />}</section>;
}

function Roster({ snapshot, players }: { snapshot: LeagueHubSnapshot; players: PlayerSummary[] }) {
  return <section><SectionHeading label="PLAYER DIRECTORY" />{players.length ? <ul className={styles.playerGrid}>{players.map((player) => <li key={player.id}><Link href={`/players/${player.sport}/${player.id}`}><span>{player.number ?? "—"}</span><b>{player.name}</b><small>{player.role ?? player.season ?? snapshot.shortCode}</small></Link></li>)}</ul> : <NoDataState icon={InsightsIcon} title="No roster" message="No linked players are available in this season snapshot." />}</section>;
}

function TeamHeader({ competitor, standing }: { competitor: SportTeam; standing?: LeagueStandingRow }) {
  const points = standing?.metrics.pts;
  return <header className={styles.teamHeader}><TeamBadge team={competitor} size={54} /><span><h1>{competitor.name}</h1>{standing ? <div className={styles.teamMeta}><b>RANK #{standing.rank}{points == null ? "" : ` · ${points} PTS`}</b><FormPips form={standing.form ?? ""} /></div> : null}</span></header>;
}

function FormPips({ form }: { form: string }) {
  return <span className={styles.formPips}>{form.split("").map((result, index) => <i key={`${result}-${index}`} data-result={result}>{result}</i>)}</span>;
}
