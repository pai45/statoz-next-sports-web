"use client";

import { useState } from "react";

import type { MatchPlayerDossier, SportTeam } from "@/domain/matches";
import type { Sport } from "@/domain/sports";
import { PlayerFace, type Face } from "@/features/players/components/face";
import { Chips } from "@/shared/ui";

import { kitColors } from "../match-page/colors";
import { css } from "../match-page/parts";
import { ballsOf, playerFigures } from "../match-player";
import { readableOnDark } from "./football-momentum-chart";
import s from "./match-player.module.css";
import { TeamBadge } from "./team-badge";

export type MatchPerson = { name: string; id?: string; number?: string | number; role?: string; /** Nothing is known of them outside this match. */ noProfile?: boolean; dossier?: MatchPlayerDossier };

const halves = [{ id: "0", label: "Match" }, { id: "1", label: "1st half" }, { id: "2", label: "2nd half" }] as const;
const sentence = (role: string) => (role.length < 4 ? role : role[0].toUpperCase() + role.slice(1).toLowerCase());

/** What one player did in a match. The name is in the title of whatever this stands in. */
export function MatchPlayerCard({ sport, team, person, face }: { sport: Sport; team: SportTeam; person: MatchPerson; /** Their picture, where there is one. */ face?: Face }) {
  const { dossier } = person;
  const { top, rest } = dossier ? playerFigures(sport, dossier) : { top: [], rest: [] };
  const number = person.number ? String(person.number) : undefined;
  const plain: Face = { sport, name: person.name, number, kit: sport === "tennis" ? undefined : [team.color.slice(1), (team.secondaryColor ?? team.color).slice(1)] };
  return (
    <div className={s.card} style={css({ "--club": readableOnDark(kitColors(team)[0] ?? "#c4ced4") })}>
      <div className={s.who}>
        <span><PlayerFace face={face?.thumb || face?.image ? face : plain} size={116} color={team.color} /><TeamBadge team={team} size={42} /></span>
        {person.role ? <p>{[sentence(person.role), face?.thumb && number ? `Number ${number}` : null].filter(Boolean).join(" · ")}</p> : null}
      </div>
      {top.length ? <ul className={s.top}>{top.map(({ label, value }) => <li key={label}><strong>{value}</strong><span>{value === "1" ? label.replace(/s$/, "") : label}</span></li>)}</ul> : <p className={s.none}>No figures for this match</p>}
      {dossier?.inningsTape?.length ? <Tape sport={sport} player={dossier} /> : null}
      {dossier?.heatmap?.length ? <Touches points={dossier.heatmap} /> : null}
      {rest.length ? <dl className={s.rest}>{rest.map(({ label, value }) => <div key={label} data-long={value.length > 14 || undefined}><dt>{label}</dt><dd>{value}</dd></div>)}</dl> : null}
    </div>
  );
}

/** Where they had the ball. Their goal is on the left, whichever way they were playing, so their right is at the foot: the feed counts from there. */
function Touches({ points }: { points: NonNullable<MatchPlayerDossier["heatmap"]> }) {
  const [half, setHalf] = useState<(typeof halves)[number]["id"]>("0");
  const shown = points.filter((point) => half === "0" || String(point.period) === half);
  const split = new Set(points.map((point) => point.period)).size > 1;
  return (
    <section>
      <div className={s.pitch} role="img" aria-label={`Touches: ${shown.length}. They attack to the right.`}>
        <svg viewBox="0 0 105 68" preserveAspectRatio="none" aria-hidden><path d="M52.5 0V68M0 13.8h16.5v40.4H0M105 13.8H88.5v40.4H105M0 24.8h5.5v18.4H0M105 24.8h-5.5v18.4H105" /><circle cx="52.5" cy="34" r="9.15" /></svg>
        {shown.map((point, index) => <i key={index} style={{ left: `${point.x}%`, top: `${100 - point.y}%` }} />)}
        <b aria-hidden />
      </div>
      {split ? <Chips label="Part of the match" items={halves} selected={half} onSelect={setHalf} /> : null}
    </section>
  );
}

/** A cricketer's match ball by ball, as beads; a tennis player's way through the draw. */
function Tape({ sport, player }: { sport: Sport; player: MatchPlayerDossier }) {
  if (sport !== "cricket") return <ol className={s.road}>{player.inningsTape!.map(({ marker, text, kind }) => <li key={marker} data-lost={kind === "wicket" || undefined}><b>{marker}</b>{text[0].toUpperCase() + text.slice(1)}</li>)}</ol>;
  const spells = ballsOf(player);
  return spells.map(({ title, overs }) => (
    <section key={title}>
      {spells.length > 1 ? <h3>{title}</h3> : null}
      <ol className={s.beads} aria-label={`${title}, ball by ball`}>
        {overs.map(({ over, balls }) => <li key={over}><small>{over}</small>{balls.map((ball, index) => <i key={index} data-kind={ball.kind} title={`${ball.marker} ${ball.text}`} role="img" aria-label={ball.text}>{ball.says}</i>)}</li>)}
      </ol>
    </section>
  ));
}
