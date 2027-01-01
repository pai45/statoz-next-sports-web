"use client";

import { useMemo, useState, type CSSProperties } from "react";

import { armbandOf, formationRows, indexPlayers, playerPoints, teamPoints, withArmband, type FantasyContest, type FantasyTeam, type PlayerIndex } from "@/domain/fantasy";
import type { SportMatch } from "@/domain/matches";
import { Shirt } from "@/features/fantasy/components/shirt";
import { plateName } from "@/features/fantasy/labels";
import { useFantasy } from "@/features/fantasy/state/fantasy-store";
import { usePlayerStanding } from "@/features/profile/state/player-standing";
import { useCountUp } from "@/shared/hooks";
import { Face, Head, Key, Page, Quiet } from "@/shared/ui";

import { endMatchDuel } from "../book";
import { resultOfPoints } from "../play";
import { duelIdFor, useDuelRecord, type DuelOn } from "../store";
import { friendFace, friendLevel, Live, MatchLine, verdict } from "./parts";
import s from "./match-duel.module.css";

const big = 10;

/** Two teams on one pitch: theirs attacks down, yours attacks up. Points are there once the match is over. */
export function FantasyDuel({ match, contest, friend, onAgain }: { match: SportMatch; contest: FantasyContest; friend: string; onAgain: () => void }) {
  const { entries } = useFantasy(), record = useDuelRecord(), { avatarSrc, level } = usePlayerStanding();
  const index = useMemo(() => indexPlayers(contest.players), [contest.players]);
  const mine = entries[match.id]?.team, theirs = contest.rivals.find(({ name }) => name === friend)?.team;
  const on = useMemo<DuelOn>(() => ({ kind: "fantasy", matchId: match.id }), [match.id]);
  const over = record.others.some(({ id, end }) => end && id === duelIdFor(friend, on));
  const [fading, setFading] = useState(false);
  const before = match.status === "scheduled", finished = match.status === "finished";

  const [a, b] = [mine ? teamPoints(mine, index) : 0, theirs ? teamPoints(theirs, index) : 0], result = resultOfPoints(a, b);
  // Somebody who scores the same for both of you changes nothing.
  const same = useMemo(() => {
    if (!mine || !theirs) return new Set<string>();
    return new Set(mine.picks.filter((id): id is string => id !== null && theirs.picks.includes(id) && armbandOf(mine, id) === armbandOf(theirs, id)));
  }, [mine, theirs]);
  const edit = `/matches/${match.id}/fantasy`;
  const sideProps = { index, contest, points: over, same, fading };

  return (
    <Page>
      <div className={s.fantasy}>
        <Head title="Fantasy" back="/friends" backLabel="Back to your friends" end={!before && same.size ? (
          <button type="button" className={s.same} aria-pressed={fading} aria-label={`Fade the ${same.size} players you both picked`} onClick={() => setFading(!fading)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="3" />{fading ? <path d="M4 20 20 4" /> : null}</svg>{same.size} same
          </button>
        ) : null} />
        <Bench name={friend} face={<Face src={friendFace(friend)} size={44} level={friendLevel(friend)} />} points={over ? b : finished ? "?" : null} ahead={over && b > a ? "them" : undefined} />
        <div className={s.pitch}>
          <Chalk />
          {theirs ? <Team team={theirs} half="far" {...sideProps} /> : null}
          {mine ? <Team team={mine} half="near" {...sideProps} /> : null}
          {before ? <span className={s.gate} role="img" aria-label={`${friend}’s team is hidden until kick-off`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 10.5h13V20h-13zM8.5 10.5v-3a3.5 3.5 0 0 1 7 0v3" /></svg></span> : null}
          <span className={s.centre}><MatchLine match={match} size={30} sealed={finished && !over && !entries[match.id]?.result} />{match.status === "live" ? <Live match={match} /> : null}</span>
        </div>
        <Bench name="You" face={<Face src={avatarSrc} size={44} you level={level} />} points={over ? a : finished ? "?" : null} ahead={over && a > b ? "you" : undefined} says={over ? verdict(result, friend) : undefined} />
        <div className={s.foot}>
          {before ? (mine ? <Quiet href={edit}>Change your team</Quiet> : <Key href={edit}>Pick your team</Key>)
            : finished && !over && mine ? <Key onPress={() => endMatchDuel(friend, on, { mine: String(a), theirs: String(b), result })}>Reveal</Key>
            : over ? <Key onPress={onAgain}>Duel again</Key> : null}
        </div>
      </div>
    </Page>
  );
}

function Bench({ name, face, points, ahead, says }: { name: string; face: React.ReactNode; points: number | string | null; ahead?: "you" | "them"; says?: string }) {
  return <div className={s.bench} data-ahead={ahead}>{face}<b>{name}</b>{says ? <em role="status">{says}</em> : null}{points === null ? null : <strong>{typeof points === "number" ? <Counted to={points} /> : points}</strong>}</div>;
}
const Counted = ({ to }: { to: number }) => <>{useCountUp(to, 900)}</>;

/** One team on its own half. */
function Team({ team, half, index, contest, points, same, fading }: { team: FantasyTeam; half: "far" | "near"; index: PlayerIndex; contest: FantasyContest; points: boolean; same: ReadonlySet<string>; fading: boolean }) {
  const rows = formationRows(team.formation), lines = half === "far" ? rows : rows.toReversed();
  return (
    <ul aria-label={half === "far" ? "Their team" : "Your team"}>
      {lines.flatMap((row, line) => row.map((slot, at) => {
        const player = team.picks[slot] ? index.get(team.picks[slot]!) : undefined;
        if (!player) return null;
        const armband = armbandOf(team, player.id), worth = withArmband(playerPoints(player), armband);
        const top = (half === "far" ? 1.2 : 54.5) + (line * 44.6) / rows.length, wide = row.length > 4 ? 98 : 92, left = ((at + 0.5) / row.length) * wide + (100 - wide) / 2;
        return (
          <li key={slot} style={{ left: `${left}%`, top: `${top}%`, "--in": line + at, "--row": row.length } as CSSProperties} data-tight={row.length > 4 || undefined} data-faded={(fading && same.has(player.id)) || undefined} aria-label={[player.name, armband === "captain" && "captain", armband === "vice" && "vice-captain", points && `${worth} points`].filter(Boolean).join(", ")}>
            <span data-armband={armband ?? undefined}><Shirt kit={contest.kits[player.side]} number={player.number} />{armband ? <i>{armband === "captain" ? "C" : "V"}</i> : null}</span>
            <small><b>{plateName(player)}</b>{points ? <em data-big={worth >= big || undefined}>{worth}</em> : null}</small>
          </li>
        );
      }))}
    </ul>
  );
}

const Chalk = () => (
  <svg viewBox="0 0 358 580" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 0h358v580H0z" fill="#125541" />{Array.from({ length: 5 }, (_, index) => <path key={index} d={`M0 ${index * 116}h358v58H0z`} fill="#17654c" />)}
    <g fill="none" stroke="#fff" strokeOpacity=".34" strokeWidth="1.5"><path d="M8 8h342v564H8zM8 290h342M95 8v62h168V8M137 8v24h84V8M95 572v-62h168v62M137 572v-24h84v24" /><circle cx="179" cy="290" r="46" /></g>
  </svg>
);
