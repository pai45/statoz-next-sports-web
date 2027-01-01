"use client";

import { Suspense } from "react";

import type { LeaguePageData } from "@/domain/leagues";
import { Heading, Row, usePickCovers } from "@/features/matches/components/feed-parts";
import { MatchTicket } from "@/features/matches/components/match-ticket";
import { Page, Tabs } from "@/shared/ui";

import { Boards, hasBoards } from "./boards";
import { GameList, Rounds } from "./game-list";
import { LeagueTables } from "./league-table";
import s from "./leagues.module.css";
import { Champion, Hero, sceneOf, useTab } from "./parts";

type Tab = "table" | "matches" | "stats";
type Props = { data: LeaguePageData };

/** A league: the table, its matches and its best. Only the tabs with something in them are there. */
export function LeagueScreen({ data }: Props) {
  // The page is sent with its first tab open; which one the address asks for is known in the browser.
  return <Suspense fallback={<View data={data} tab={tabsOf(data)[0].id} onTab={() => {}} />}><Asked data={data} /></Suspense>;
}
function Asked({ data }: Props) {
  const [tab, setTab] = useTab(tabsOf(data));
  return <View data={data} tab={tab} onTab={setTab} />;
}
const tabsOf = (data: LeaguePageData): { id: Tab; label: string }[] => [
  ...(data.tables.length ? [{ id: "table" as const, label: data.sport === "tennis" ? "Ranking" : "Table" }] : []),
  ...(data.results.length || data.matches.length || data.rounds?.length ? [{ id: "matches" as const, label: data.sport === "motorsport" ? "Races" : "Matches" }] : []),
  ...(hasBoards(data) ? [{ id: "stats" as const, label: "Stats" }] : []),
];

function View({ data, tab, onTab }: Props & { tab: Tab; onTab: (tab: Tab) => void }) {
  const tabs = tabsOf(data);
  return (
    <Page scene={{ picture: sceneOf(data.sport) }}>
      <Hero back="/" title={data.name} under={data.season}>{data.champion ? <Champion team={data.teams[data.champion]} /> : null}</Hero>
      {tabs.length > 1 ? <Tabs label={data.name} items={tabs} selected={tab} panel="league" onSelect={onTab} /> : null}
      <div id="league" role={tabs.length > 1 ? "tabpanel" : undefined} aria-labelledby={tabs.length > 1 ? `league-${tab}` : undefined} className={s.panel}>
        {tab === "table" ? <LeagueTables data={data} tables={data.tables} /> : tab === "stats" ? <Boards data={data} /> : <Matches data={data} />}
      </div>
    </Page>
  );
}

/** What there is to play first, then every result and what is to come. */
function Matches({ data }: Props) {
  const { cover, overlays } = usePickCovers();
  const listed = data.results.length > 0;
  const open = (listed ? data.matches.filter((match) => match.status !== "finished") : data.matches).slice(0, 6);
  return (
    <div className={s.feed}>
      {open.length ? <Row id={`league:${data.id}`} kind="matches">{open.map((match) => <MatchTicket key={match.id} match={match} />)}</Row> : null}
      {data.markets.length ? <section><Heading href="/picks">Picks</Heading><Row id={`league:${data.id}`} kind="picks">{data.markets.slice(0, 9).map(cover)}</Row></section> : null}
      {data.rounds ? <section><Heading>Podiums</Heading><Rounds rounds={data.rounds} teams={data.teams} faces={data.faces} links={data.links} /></section> : null}
      {listed ? <section><Heading>All matches</Heading><GameList sport={data.sport} teams={data.teams} results={data.results} ahead={data.ahead} /></section> : null}
      {overlays}
    </div>
  );
}
