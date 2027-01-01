"use client";

import { useState, type ReactNode } from "react";

import { resultOf, type LeagueFace, type LeagueRace, type PageGame } from "@/domain/leagues";
import type { SportTeam } from "@/domain/matches";
import type { Sport } from "@/domain/sports";
import { readableOnDark } from "@/features/matches/components/football-momentum-chart";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { kitColors } from "@/features/matches/match-page/colors";
import { shortTeamName } from "@/features/matches/short-names";
import { PlayerFace } from "@/features/players/components/face";

import s from "./leagues.module.css";
import { css, ordinal, useDates, useYours } from "./parts";

const colorOf = (team: SportTeam) => readableOnDark(kitColors(team)[0] ?? "#c4ced4");

/**
 * A plot to run a finger, the mouse or the arrow keys along. Under it all is a
 * plain slider, so every way of moving one works.
 */
function Plot({ at, count, label, said, onMove, onLeave, children }: { at: number; count: number; label: string; said: string; onMove: (at: number) => void; onLeave?: () => void; children: ReactNode }) {
  return (
    <div
      className={s.plot}
      style={css({ "--at": count > 1 ? at / (count - 1) : 0 })}
      onPointerMove={(event) => {
        if (event.pointerType !== "mouse") return;
        const box = event.currentTarget.getBoundingClientRect();
        onMove(Math.round(Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)) * (count - 1)));
      }}
      onPointerLeave={(event) => { if (event.pointerType === "mouse") onLeave?.(); }}
    >
      {children}
      <input type="range" min={0} max={count - 1} value={at} aria-label={label} aria-valuetext={said} onChange={(event) => onMove(Number(event.target.value))} />
    </div>
  );
}
const points = (values: readonly (readonly [number, number])[]) => values.map(([x, y]) => `${(x * 100).toFixed(2)},${(y * 100).toFixed(2)}`).join(" ");

/** The title race: one line lit, the others behind it, and where each stood at any round. */
export function RaceChart({ race, sport, teams, faces }: { race: LeagueRace; sport: Sport; teams: Record<string, SportTeam>; faces?: Record<string, LeagueFace> }) {
  const last = race.rounds.length - 1;
  const yours = useYours(sport);
  const [at, setAt] = useState(last);
  const [chosen, setChosen] = useState<string>();
  const lit = chosen ?? race.lines.find(({ team }) => yours(teams[team]))?.team ?? race.lines[0].team;
  const after = (line: LeagueRace["lines"][number], round: number) => line.points[Math.min(round, line.points.length - 1)];
  const most = Math.max(...race.lines.map((line) => line.points.at(-1)!));
  const standing = [...race.lines].sort((a, b) => after(b, at) - after(a, at));
  const place = (team: string) => standing.findIndex((line) => line.team === team);
  const drawn = race.lines.find((line) => line.team === lit)!;
  const title = (round: number) => (race.round === "Race" ? race.rounds[round] : `${race.round} ${race.rounds[round]}`);
  return (
    <figure className={s.chart} style={css({ "--club": colorOf(teams[lit]) })}>
      <figcaption>{at === last ? "Now" : `After ${race.round === "Race" ? title(at) : title(at).toLowerCase()}`}</figcaption>
      <Plot at={at} count={race.rounds.length} label="Round" said={`${title(at)}: ${standing.map((line) => `${teams[line.team].name} ${after(line, at)}`).join(", ")}`} onMove={setAt} onLeave={() => setAt(last)}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          {[...race.lines].sort((a, b) => Number(a.team === lit) - Number(b.team === lit)).map(({ team, points: own }) => <polyline key={team} data-lit={team === lit || undefined} points={points(own.map((value, index) => [last ? index / last : 0, 1 - value / most]))} />)}
        </svg>
        <i className={s.cursor} aria-hidden /><i className={s.dot} style={css({ "--x": Math.min(at, drawn.points.length - 1) / (last || 1), "--y": 1 - after(drawn, at) / most })} aria-hidden />
      </Plot>
      <p className={s.axis} aria-hidden><span>{title(0)}</span><span>{title(last)}</span></p>
      <ol className={s.lanes} aria-label="Points">
        {race.lines.map((line, index) => {
          const team = teams[line.team], face = faces?.[line.team];
          return (
            <li key={line.team} style={css({ "--shift": place(line.team) - index, "--club": colorOf(team) })}>
              <button type="button" aria-pressed={line.team === lit} onClick={() => setChosen(line.team)}>
                <b>{place(line.team) + 1}</b>{face ? <PlayerFace face={face} size={34} color={team.color} /> : <TeamBadge team={team} size={30} />}<strong>{team.name}</strong><em>{after(line, at)}</em>
              </button>
            </li>
          );
        })}
      </ol>
    </figure>
  );
}

/** Where a side stood after each of its matches, and the match that put it there. */
export function PlaceChart({ path, games, team, teams, sport, of }: { path: { game: string; place: number }[]; games: PageGame[]; team: SportTeam; teams: Record<string, SportTeam>; sport: Sport; of: number }) {
  const last = path.length - 1;
  const [at, setAt] = useState(last);
  const { date } = useDates();
  const gameOf = (id: string) => games.find((game) => game.id === id);
  const spots = path.map(({ place }, index) => [index / last, (place - 1) / (of - 1)] as const);
  const game = gameOf(path[at].game), home = game?.home === team.id;
  const result = game && resultOf(game, team.id), scores = game && (game.written ?? game.score?.map(String)), other = game && shortTeamName(sport, teams[home ? game.away : game.home]);
  const told = game && scores && `${home ? scores.join("–") : `${scores[1]}–${scores[0]}`} ${home ? "v" : "at"} ${other}`;
  return (
    <figure className={s.chart} data-place style={css({ "--club": colorOf(team) })}>
      <figcaption><b>{ordinal(path[at].place)}</b>{game ? <span><i data-result={result}>{result}</i><strong>{told}</strong><small>{date(game.at)}</small></span> : null}</figcaption>
      <Plot at={at} count={path.length} label="Match" said={`${ordinal(path[at].place)}${told ? ` after ${told}` : ""}`} onMove={setAt} onLeave={() => setAt(last)}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <polygon points={`0,100 ${points(spots)} 100,100`} /><polyline data-lit points={points(spots)} />
        </svg>
        <i className={s.cursor} aria-hidden /><i className={s.dot} style={css({ "--x": spots[at][0], "--y": spots[at][1] })} aria-hidden />
        <span aria-hidden>1st</span><span aria-hidden>{ordinal(of)}</span>
      </Plot>
      <ol className={s.beats} aria-hidden>{path.map(({ game: id }, index) => { const one = gameOf(id); return <li key={id} data-result={one && resultOf(one, team.id)} data-at={index === at || undefined} />; })}</ol>
    </figure>
  );
}
