"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { BoltIcon, BrandIcon, TrophyIcon } from "@statoz/design-system/web";
import { Button } from "@/design-system/components/actions/button/button";
import { armbandOf, playerPoints, withArmband, type FantasyContest, type FantasyTeam, type PlayerIndex } from "@/domain/fantasy";
import type { SportMatch } from "@/domain/matches";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { useFullScreenMoment, usePrefersReducedMotion } from "@/shared/hooks";
import { formatInt } from "@/shared/utils/format";

import type { FantasyResult } from "../state/fantasy-store";
import { FantasyPitch } from "./fantasy-pitch";
import styles from "./fantasy.module.css";

const firstCallMs = 700;
const callMs = 330;
/** The armbands are worth waiting for. */
const armbandMs = 620;

/**
 * Full time: each player's points are called out in turn, the armbands last,
 * and then where the team finished. A tap goes straight to the end.
 */
export function FullTime({ match, contest, index, team, result, field, onDone }: {
  match: SportMatch; contest: FantasyContest; index: PlayerIndex; team: FantasyTeam; result: FantasyResult; field: number; onDone: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const reduced = usePrefersReducedMotion();
  const [called, setCalled] = useState(0);
  useFullScreenMoment();

  const calls = useMemo(() => {
    const order = { none: 0, vice: 1, captain: 2 };
    return team.picks
      .flatMap((id) => (id && index.get(id)) || [])
      .map((player) => ({ player, armband: armbandOf(team, player.id) }))
      .sort((a, b) => order[a.armband ?? "none"] - order[b.armband ?? "none"])
      .map(({ player, armband }) => ({ id: player.id, armband, points: withArmband(playerPoints(player), armband) }));
  }, [index, team]);

  const out = reduced ? calls.length : called;
  const done = out >= calls.length;
  const total = done ? result.points : calls.slice(0, out).reduce((sum, call) => sum + call.points, 0);
  const waiting = useMemo(() => new Set(calls.slice(out).map((call) => call.id)), [calls, out]);

  useLayoutEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);

  useEffect(() => {
    if (done) return;
    const timer = window.setTimeout(() => setCalled(out + 1), out === 0 ? firstCallMs : calls[out].armband ? armbandMs : callMs);
    return () => window.clearTimeout(timer);
  }, [calls, done, out]);

  const finish = () => (done ? onDone() : setCalled(calls.length));
  const podium = done && result.rank <= 3;

  return <dialog ref={dialog} className={styles.fullTime} aria-label="Full time" onCancel={(event) => { event.preventDefault(); finish(); }}
    // A second Escape closes the dialog whatever the page says.
    onClose={() => { if (!dialog.current?.open) onDone(); }}>
    <header>
      <TeamBadge team={match.home} size={40} />
      <p><span>Full time</span><b>{contest.score.home} – {contest.score.away}</b></p>
      <TeamBadge team={match.away} size={40} />
    </header>
    <FantasyPitch match={match} contest={contest} index={index} team={team} showPoints hidden={waiting} latest={done || !out ? undefined : calls[out - 1].id} label="Your team's points" />
    <footer data-done={done || undefined} data-podium={podium || undefined}>
      {podium ? <span className={styles.confetti} aria-hidden="true">{Array.from({ length: 18 }, (_, at) => <i key={at} style={{ "--at": at } as CSSProperties} />)}</span> : null}
      <p className={styles.callTotal}><b key={total} aria-hidden="true">{total}</b><span aria-hidden="true">points</span></p>
      <dl aria-hidden="true">
        <div><dt><TrophyIcon size={15} />Rank</dt><dd>#{result.rank}<small> of {field}</small></dd></div>
        <div><dt><BrandIcon name="ozCoins" size={14} alt="" />Prize</dt><dd data-won={result.prizeOz > 0 || undefined}>{result.prizeOz ? `+${formatInt(result.prizeOz)}` : "–"}</dd></div>
        <div><dt><BoltIcon size={14} />XP</dt><dd>+{result.xp}</dd></div>
      </dl>
      <p className="sr-only" role="status">{done ? `${result.points} points. You finished ${result.rank} of ${field}${result.prizeOz ? ` and won ${result.prizeOz} Oz` : ""}.` : ""}</p>
      <Button fullWidth glow={done} onClick={finish}>{done ? "See results" : "Skip"}</Button>
    </footer>
  </dialog>;
}
