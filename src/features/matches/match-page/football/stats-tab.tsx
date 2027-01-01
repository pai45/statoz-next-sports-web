"use client";

import { useEffect, useState } from "react";

import { lineupRows, type MatchDetailLineup, type MatchDetailPlayer, type MatchDetailScoreboard, type MatchShot, type SportMatch } from "@/domain/matches";

import { MatchPlayerSheet, peopleOf } from "../../components/match-player-sheet";
import { shirtName } from "../labels";
import { Figures, Table, seasonGroup } from "../figures";
import { Ball, Section, css } from "../parts";
import { ShotMap, type Spot } from "../shot-map";
import s from "../match-page.module.css";

type Side = "home" | "away";
const sides = ["home", "away"] as const;

/** Where they stand and their form are on the Match tab; these say how they got there. */
const seasonFigures = ["POINTS", "WINS", "GOAL DIFFERENCE"];

/** The numbers and the shape: line-ups, where the shots came from, the team figures one group at a time, the table. */
export function StatsTab({ match, scoreboard }: { match: SportMatch; scoreboard: MatchDetailScoreboard }) {
  const names = { home: match.home.name, away: match.away.name };
  const before = match.status === "scheduled";
  const shots = scoreboard.shots ?? [];
  const groups = (scoreboard.statGroups?.length ? scoreboard.statGroups : [{ title: "Stats", stats: scoreboard.stats }]).filter((group) => group.stats.length);
  const { table } = scoreboard;
  // A demo fixture still to start has no figures of its own.
  const figures = before && !scoreboard.preview ? null : <Figures groups={before ? seasonGroup(scoreboard, seasonFigures) : groups} names={names} wide={!table} />;
  return (
    <div className={s.grid}>
      {before ? <p className={s.waiting}><Ball />Line-ups an hour before kick-off</p>
        : scoreboard.homeLineup.players.length || scoreboard.awayLineup.players.length ? <LineUps match={match} scoreboard={scoreboard} /> : null}
      {shots.length ? <Shots match={match} shots={shots} /> : null}
      {figures}
      {table ? <Section title="Table" wide={!figures}><Table match={match} table={table} /></Section> : null}
    </div>
  );
}

/* ---- Line-ups ------------------------------------------------------------------ */

/** How far across each player of a row stands, -1 on the left to 1 on the right. */
const lanes: Record<number, number[]> = { 1: [0], 2: [-0.42, 0.42], 3: [-0.84, 0, 0.84], 4: [-1, -0.36, 0.36, 1], 5: [-1, -0.5, 0, 0.5, 1] };

type Place = { player: MatchDetailPlayer; depth: number; lane: number };
export function lineupSpots(lineup: MatchDetailLineup): Place[] {
  const [keeper, ...rows] = lineupRows(lineup);
  if (!keeper) return [];
  const step = rows.length > 1 ? 0.66 / (rows.length - 1) : 0;
  return [
    ...keeper.map((player) => ({ player, depth: 0.07, lane: 0 })),
    ...rows.flatMap((row, line) => row.map((player, index) => ({ player, depth: 0.27 + step * line, lane: (lanes[row.length] ?? lanes[5])[index] ?? 0 }))),
  ];
}

function LineUps({ match, scoreboard }: { match: SportMatch; scoreboard: MatchDetailScoreboard }) {
  const [picked, setPicked] = useState<{ side: Side; player: MatchDetailPlayer } | null>(null);
  const [bench, setBench] = useState(false);
  const { homeLineup, awayLineup, timeline } = scoreboard;
  const lineups = { home: homeLineup, away: awayLineup };

  // Coming back from a player's profile opens the sheet the reader left.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("lineupPlayer");
    if (!id) return;
    const side: Side = params.get("side") === "away" ? "away" : "home";
    const lineup = side === "home" ? homeLineup : awayLineup;
    const player = [...lineup.players, ...lineup.substitutes].find((entry) => entry.playerId === id);
    if (!player) return;
    const timer = window.setTimeout(() => setPicked({ side, player }), 0);
    return () => window.clearTimeout(timer);
  }, [homeLineup, awayLineup]);

  const remember = (side: Side, player?: string) => {
    const url = new URL(window.location.href);
    if (player) {
      url.searchParams.set("side", side);
      url.searchParams.set("lineupPlayer", player);
    } else {
      url.searchParams.delete("side");
      url.searchParams.delete("lineupPlayer");
    }
    url.hash = "stats";
    window.history.replaceState(window.history.state, "", url);
  };

  const did = (side: Side, player: MatchDetailPlayer) => {
    const events = timeline.filter((event) => !event.marker && event.player === player.name);
    return {
      goals: events.filter((event) => event.type === "goal" && event.side === side).length,
      card: events.some((event) => event.type === "red") ? "red" : events.some((event) => event.type === "yellow") ? "yellow" : undefined,
    };
  };

  return (
    <Section title="Line-ups" wide end={<span className={s.shape}><i data-side="home" />{homeLineup.formation}<i data-side="away" />{awayLineup.formation}</span>}>
      <div className={s.field}>
        <svg viewBox="0 0 105 68" preserveAspectRatio="none" aria-hidden="true"><path d="M52.5 0V68M0 14h16.5v40H0M105 14H88.5v40H105M0 25h5.5v18H0M105 25h-5.5v18H105" /><circle cx="52.5" cy="34" r="9" /></svg>
        <svg viewBox="0 0 68 105" preserveAspectRatio="none" aria-hidden="true"><path d="M0 52.5H68M14 0v16.5h40V0M14 105V88.5h40V105M25 0v5.5h18V0M25 105v-5.5h18V105" /><circle cx="34" cy="52.5" r="9" /></svg>
        {sides.flatMap((side) => lineupSpots(lineups[side]).map(({ player, depth, lane }) => {
          const { goals, card } = did(side, player);
          const across = side === "home" ? 50 + lane * 40 : 50 - lane * 40;
          return (
            <button key={`${side}${player.number}${player.name}`} type="button" className={s.player} data-side={side} onClick={() => setPicked({ side, player })}
              style={css({ "--along": `${side === "home" ? 4 + depth * 44 : 96 - depth * 44}%`, "--down": `${side === "home" ? 5 + depth * 40 : 95 - depth * 40}%`, "--across": `${across}%`, "--flip": `${100 - across}%` })}
              aria-label={[`${player.name}, number ${player.number}`, goals ? `${goals} ${goals === 1 ? "goal" : "goals"}` : "", card ? `${card} card` : ""].filter(Boolean).join(", ")}>
              <Shirt number={player.number} goals={goals} card={card} />
              <small>{shirtName(player)}</small>
            </button>
          );
        }))}
      </div>
      {homeLineup.substitutes.length || awayLineup.substitutes.length ? (
        <>
          <button type="button" className={s.more} aria-expanded={bench} onClick={() => setBench(!bench)}>Bench</button>
          {bench ? (
            <div className={s.bench}>
              {sides.map((side) => (
                <ul key={side} aria-label={`${match[side].name} bench`}>
                  {lineups[side].substitutes.map((player) => {
                    const { goals, card } = did(side, player);
                    return <li key={`${player.number}${player.name}`}><button type="button" data-side={side} onClick={() => setPicked({ side, player })}><Shirt number={player.number} goals={goals} card={card} />{shirtName(player)}</button></li>;
                  })}
                </ul>
              ))}
            </div>
          ) : null}
        </>
      ) : null}
      {picked ? (
        <MatchPlayerSheet
          key={`${picked.side}${picked.player.number}`}
          sport="football"
          team={match[picked.side]}
          people={peopleOf(lineups[picked.side], (scoreboard.players ?? []).filter((player) => player.teamId === match[picked.side].id))}
          opened={[...lineups[picked.side].players, ...lineups[picked.side].substitutes].indexOf(picked.player)}
          onProfile={(person) => remember(picked.side, person.id)}
          onClose={() => { remember(picked.side); setPicked(null); }}
        />
      ) : null}
    </Section>
  );
}

function Shirt({ number, goals, card }: { number: number; goals: number; card?: string }) {
  return (
    <span className={s.kit} aria-hidden="true">
      <svg viewBox="0 0 24 22"><path d="M8 1 1 5l2.4 5L6 9v12h12V9l2.6 1L23 5l-7-4c-1 2-2.4 2.8-4 2.8S9 3 8 1Z" /></svg>
      <b>{number}</b>
      {card ? <i data-card={card} /> : null}
      {goals ? <em><Ball />{goals > 1 ? <u>{goals}</u> : null}</em> : null}
    </span>
  );
}

/* ---- Shots ---------------------------------------------------------------------- */

const outcomeText: Record<string, string> = { goal: "Goal", saved: "Saved", missed: "Off target", blocked: "Blocked" };
/** How far out the map reaches, in metres; the odd longer shot sits on its edge. */
const reach = 34;
const ground = { box: `0 0 68 ${reach}`, lines: <path d="M14 0v16.5h40V0M25 0v5.5h18V0M26.5 16.5a9 9 0 0 0 15 0" /> };

/** The end with the goal at the top: the feed counts both from the shooter's own end and side. */
const spotOf = (shot: MatchShot): Spot => ({
  id: shot.id, side: shot.side, outcome: shot.outcome, scored: shot.outcome === "goal", mark: shot.outcome === "goal" ? <Ball /> : undefined,
  left: Math.min(97, Math.max(3, 100 - shot.y)), top: Math.min(96, Math.max(3, (((100 - shot.x) * 1.05) / reach) * 100)),
  who: `${shot.minute}′ ${shot.player}`, how: outcomeText[shot.outcome] ?? "Shot",
});

const Shots = ({ match, shots }: { match: SportMatch; shots: MatchShot[] }) => (
  <ShotMap match={match} spots={[...shots].sort((a, b) => a.minute - b.minute).map(spotOf)} ground={ground} count={(spots) => spots.length}
    legend={<><span data-outcome="goal"><Ball />Goal</span><span data-outcome="saved">On target</span><span data-outcome="missed">Off target</span></>} />
);
