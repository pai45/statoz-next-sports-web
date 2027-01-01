"use client";

import Link from "next/link";
import { useState } from "react";

import { resultOf, type LeagueRound, type LeaguePageData, type PageGame } from "@/domain/leagues";
import type { SportTeam } from "@/domain/matches";
import type { Sport } from "@/domain/sports";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { shortTeamName } from "@/features/matches/short-names";
import { PlayerFace } from "@/features/players/components/face";
import { Chips } from "@/shared/ui";

import s from "./leagues.module.css";
import { css, useDates, useYours } from "./parts";

const perStep = 12;

/** What was played and what is to come, a day at a time. With `of` it is told from that side. */
export function GameList({ sport, teams, results, ahead, of }: { sport: Sport; teams: Record<string, SportTeam>; results: PageGame[]; ahead: PageGame[]; of?: string }) {
  const lists = [{ id: "results" as const, label: "Results", games: results }, { id: "ahead" as const, label: "Coming up", games: ahead }].filter(({ games }) => games.length);
  const [chosen, setChosen] = useState<"results" | "ahead">();
  const [count, setCount] = useState(perStep);
  const { day } = useDates();
  const yours = useYours(sport);
  const list = lists.find(({ id }) => id === chosen) ?? lists[0];
  if (!list) return null;
  const days = new Map<string, PageGame[]>();
  for (const game of list.games.slice(0, count)) days.set(day(game.at), [...(days.get(day(game.at)) ?? []), game]);
  return (
    <section className={s.games}>
      {lists.length > 1 ? <Chips label="Matches shown" items={lists} selected={list.id} onSelect={(id) => { setChosen(id); setCount(perStep); }} /> : null}
      {of
        ? <ul>{list.games.slice(0, count).map((game) => <li key={game.id}><Told sport={sport} teams={teams} game={game} of={of} /></li>)}</ul>
        : [...days].map(([title, games]) => <div key={title}><h3>{title}</h3><ul>{games.map((game) => <li key={game.id}><Game sport={sport} teams={teams} game={game} yours={yours} /></li>)}</ul></div>)}
      {list.games.length > count ? <button type="button" className={s.more} onClick={() => setCount(count + perStep * 2)}>Show more</button> : null}
    </section>
  );
}

const scoresOf = (game: PageGame) => game.written ?? game.score?.map(String);

/** A game between two sides, the score between them and the winner lit. */
function Game({ sport, teams, game, yours }: { sport: Sport; teams: Record<string, SportTeam>; game: PageGame; yours: (team?: SportTeam) => boolean }) {
  const { time } = useDates();
  const home = teams[game.home], away = teams[game.away], scores = scoresOf(game);
  const lost = (team: string) => (game.score && resultOf(game, team) === "L") || undefined;
  const body = (
    <>
      <span data-lost={lost(game.home)}><Name sport={sport} team={home} /><TeamBadge team={home} size={28} /></span>
      <b>{scores ? <><span className="sr-only">, </span>{scores[0]}<u aria-hidden />{scores[1]}<span className="sr-only">, </span></> : time(game.at)}{game.stage ? <small>{game.stage}</small> : null}</b>
      <span data-lost={lost(game.away)}><TeamBadge team={away} size={28} /><Name sport={sport} team={away} /></span>
    </>
  );
  const props = { className: s.game, "data-yours": yours(home) || yours(away) || undefined };
  return game.page ? <Link {...props} href={`/matches/${game.id}`} prefetch={false}>{body}</Link> : <div {...props}>{body}</div>;
}
const Name = ({ sport, team }: { sport: Sport; team: SportTeam }) => <strong><span data-long>{team.name}</span><span data-short>{shortTeamName(sport, team)}</span></strong>;

/** The same from one side: how it went, against whom, and where. */
function Told({ sport, teams, game, of }: { sport: Sport; teams: Record<string, SportTeam>; game: PageGame; of: string }) {
  const { date, day, time } = useDates();
  const atHome = game.home === of, other = teams[atHome ? game.away : game.home], result = resultOf(game, of), scores = scoresOf(game);
  const own = scores && (atHome ? scores : [scores[1], scores[0]]);
  const body = (
    <>
      {result ? <i data-result={result} aria-label={{ W: "Won", D: "Drew", L: "Lost" }[result]} role="img">{result}</i> : null}
      <TeamBadge team={other} size={34} />
      <span><Name sport={sport} team={other} /><small>{[game.stage ?? (atHome ? "Home" : "Away"), own ? date(game.at) : null].filter(Boolean).join(" · ")}</small></span>
      <b>{own ? <>{own[0]}<u aria-hidden />{own[1]}</> : <>{time(game.at)}<small>{day(game.at)}</small></>}</b>
    </>
  );
  return game.page ? <Link className={s.told} href={`/matches/${game.id}`} prefetch={false}>{body}</Link> : <div className={s.told}>{body}</div>;
}

/** A season of races: who stood on each podium. */
export function Rounds({ rounds, teams, faces, links }: { rounds: LeagueRound[] } & Pick<LeaguePageData, "teams" | "faces" | "links">) {
  return (
    <ol className={s.rounds} aria-label="Races so far, the latest first">
      {rounds.map((round) => (
        <li key={round.id}>
          <strong>{round.name.replace("Barcelona-Catalunya", "Barcelona")}</strong>
          <ol>
            {round.podium.map((driver, index) => {
              const team = teams[driver], name = team.name.split(" ").slice(1).join(" ");
              const body = <><i aria-hidden>{index + 1}</i>{faces?.[driver] ? <PlayerFace face={faces[driver]} size={index ? 36 : 44} color={team.color} /> : <TeamBadge team={team} size={index ? 34 : 42} />}<span>{name}</span></>;
              return <li key={driver} value={index + 1} data-place={index + 1} style={css({ "--club": team.color })}>{links[driver] ? <Link href={links[driver]} prefetch={false}>{body}</Link> : <span>{body}</span>}</li>;
            })}
          </ol>
        </li>
      ))}
    </ol>
  );
}
