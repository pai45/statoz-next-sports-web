"use client";

import Link from "next/link";
import { Suspense, type ReactNode } from "react";

import { StarIcon, StarOutlineIcon } from "@statoz/design-system/web";
import { resultOf, type TeamPageData } from "@/domain/leagues";
import type { SportTeam } from "@/domain/matches";
import type { Sport } from "@/domain/sports";
import { useRequireAuth } from "@/features/auth";
import { readableOnDark } from "@/features/matches/components/football-momentum-chart";
import { Heading, Row, usePickCovers } from "@/features/matches/components/feed-parts";
import { MatchTicket } from "@/features/matches/components/match-ticket";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { kitColors } from "@/features/matches/match-page/colors";
import { PlayerFace } from "@/features/players/components/face";
import { saveClubs, useProfileIdentity } from "@/features/profile/state/profile-identity";
import { clubOf } from "@/mocks/onboarding/followable-leagues";
import { Page, Tabs } from "@/shared/ui";

import { PlaceChart } from "./charts";
import { GameList } from "./game-list";
import s from "./leagues.module.css";
import { Form, Hero, ordinal, sceneOf, useTab } from "./parts";

type Tab = "season" | "matches" | "squad";
type Props = { data: TeamPageData };

/** A side in its own colours: its season, its matches and its people. */
export function TeamScreen({ data }: Props) {
  return <Suspense fallback={<View data={data} tab={tabsOf(data)[0].id} onTab={() => {}} />}><Asked data={data} /></Suspense>;
}
function Asked({ data }: Props) {
  const [tab, setTab] = useTab(tabsOf(data));
  return <View data={data} tab={tab} onTab={setTab} />;
}
const tabsOf = ({ path, stars, results, ahead, matches, squad, league }: TeamPageData): { id: Tab; label: string }[] => {
  const played = results.length + ahead.length + matches.length > 0;
  return [
    ...(path.length > 2 || stars.length || !played ? [{ id: "season" as const, label: "Season" }] : []),
    ...(played ? [{ id: "matches" as const, label: "Matches" }] : []),
    // A team's two drivers are already its season.
    ...(squad.length && league.sport !== "motorsport" ? [{ id: "squad" as const, label: "Squad" }] : []),
  ];
};

function View({ data, tab, onTab }: Props & { tab: Tab; onTab: (tab: Tab) => void }) {
  const { league, team, standing } = data, tabs = tabsOf(data), form = data.results.slice(0, 5).reverse().flatMap((game) => resultOf(game, team.id) ?? []);
  const [main = "#2878ff", second = main] = kitColors(team).map(readableOnDark);
  const href = `/leagues/${league.id}`, named = /^(La Liga|MLS|Formula 1)$/.test(league.name) ? league.name : `the ${league.name}`;
  return (
    <Page scene={{ picture: sceneOf(league.sport), left: main, right: second }}>
      <Hero back={href} title={team.name} crest={<TeamBadge team={team} size={104} />} end={<Follow sport={league.sport} team={team} />}
        under={<Link href={href}>{standing ? <><b data-champion={standing.champion}>{standing.champion ? "Champions" : ordinal(standing.place)}</b> {standing.champion ? `of ${named}` : standing.table ? `in ${standing.table}` : `in ${named}`}</> : league.name}</Link>}>
        {form.length > 2 ? <Form results={form} /> : null}
      </Hero>
      {tabs.length > 1 ? <Tabs label={team.name} items={tabs} selected={tab} panel="team" onSelect={onTab} /> : null}
      <div id="team" role={tabs.length > 1 ? "tabpanel" : undefined} aria-labelledby={tabs.length > 1 ? `team-${tab}` : undefined} className={s.panel}>
        {tab === "season" ? <Season data={data} /> : tab === "matches" ? <Matches data={data} season={tabs[0].id === "season"} /> : <Squad data={data} />}
      </div>
    </Page>
  );
}

/** Their club under your star, the same list as on your profile and in signing up. */
function Follow({ sport, team }: { sport: Sport; team: SportTeam }) {
  const club = clubOf(sport, team), { clubs } = useProfileIdentity(), requireAuth = useRequireAuth();
  if (!club) return <span />;
  const on = clubs.includes(club.key), Icon = on ? StarIcon : StarOutlineIcon;
  return (
    <button type="button" className={s.follow} aria-pressed={on} onClick={() => { if (requireAuth({ intent: `follow ${team.name}` })) saveClubs(on ? clubs.filter((key) => key !== club.key) : [...clubs, club.key]); }}>
      <Icon size={20} aria-hidden /><span>{on ? "Following" : "Follow"}</span>
    </button>
  );
}

const Figures = ({ data: { figures } }: Props) => (figures.length ? (
  <ul className={s.figures}>{figures.map(({ label, value, place }) => <li key={label} data-first={place === 1 || undefined}><strong>{value}</strong><span>{label}</span>{place ? <small>{ordinal(place)}</small> : null}</li>)}</ul>
) : null);

function Season({ data }: Props) {
  const { league, team, path, standing, stars } = data;
  const { cover, overlays } = usePickCovers(team);
  const next = data.matches.filter((match) => match.status !== "finished").slice(0, 2);
  return (
    <div className={s.feed}>
      {next.length ? <Row id={`team:${team.id}`} kind="matches">{next.map((match) => <MatchTicket key={match.id} match={match} />)}</Row> : null}
      {path.length > 2 && standing ? <PlaceChart path={path} games={data.results} team={team} teams={data.teams} sport={league.sport} of={standing.of} /> : null}
      <Figures data={data} />
      {stars.length ? (
        <section>
          <Heading href={data.squad.length > 1 ? "?tab=squad" : undefined}>{league.sport === "motorsport" ? "Drivers" : "Best players"}</Heading>
          <ul className={s.stars}>{stars.map((star) => <li key={star.label + star.name}><Player entry={star} color={team.color} size={92}><b>{star.value}</b><small>{star.label}</small></Player></li>)}</ul>
        </section>
      ) : null}
      {data.markets.length ? <section><Heading href="/picks">Picks</Heading><Row id={`team:${team.id}`} kind="picks">{data.markets.slice(0, 6).map(cover)}</Row></section> : null}
      {overlays}
    </div>
  );
}

function Player({ entry, color, size, children }: { entry: TeamPageData["stars"][number] | TeamPageData["squad"][number]["players"][number]; color: string; size: number; children?: ReactNode }) {
  const body = <><PlayerFace face={entry.face!} size={size} color={color} />{children}<strong>{entry.name}</strong></>;
  return entry.href ? <Link href={entry.href} prefetch={false} className={s.person}>{body}</Link> : <span className={s.person}>{body}</span>;
}

function Matches({ data, season }: Props & { season: boolean }) {
  const open = data.matches.filter((match) => match.status !== "finished" || !data.results.length);
  return (
    <div className={s.feed}>
      {open.length ? <Row id={`team-matches:${data.team.id}`} kind="matches">{open.map((match) => <MatchTicket key={match.id} match={match} />)}</Row> : null}
      {season ? null : <Figures data={data} />}
      <GameList sport={data.league.sport} teams={data.teams} results={data.results} ahead={data.ahead} of={data.team.id} />
    </div>
  );
}

const Squad = ({ data }: Props) => (
  <div className={s.feed}>
    {data.squad.map(({ label, players }) => (
      <section key={label}>
        <Heading>{label}</Heading>
        <ul className={s.squad}>{players.map((player) => <li key={player.href ?? player.name}><Player entry={player} color={data.team.color} size={76}>{player.value && (player.face.thumb ?? player.face.image) ? <b>{player.value}</b> : null}</Player></li>)}</ul>
      </section>
    ))}
  </div>
);
