"use client";

import Link from "next/link";
import { useMemo } from "react";

import type { SportMatch } from "@/domain/matches";
import { ScoreAnswer, scorelineContestPrizes } from "@/domain/predictions";
import { useAuthSession, useRequireAuth } from "@/features/auth";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { Go, Prize, coverStyles as c } from "@/features/matches/match-page/covers";
import { css } from "@/features/matches/match-page/parts";
import { publicAsset } from "@/shared/config/base-path";

import { sayScore } from "../calls";
import { useScoreCalls } from "../state/use-scoreline";
import { Tile, type TileTone } from "./score-tiles";
import s from "./scoreline.module.css";

export const Ground = () => <span className={c.world} style={css({ "--world": `url("${publicAsset("/assets/backgrounds/hub/football-wide.svg")}")` })} aria-hidden="true" />;

/**
 * Scoreline on a match's own page: one line, all of it the way to the full
 * screen where the score is set. Nothing can be set here. Once calls are
 * closed it is only there for somebody who made one.
 */
export function ScoreCard({ match }: { match: SportMatch }) {
  const guest = useAuthSession().status === "guest";
  const requireAuth = useRequireAuth();
  const [call] = useScoreCalls(useMemo(() => [match], [match]));
  if (!call || call.state === "missed") return null;
  const { quiz, state, called, points } = call;
  const sealed = state === "ready";
  const goals = called == null ? null : ScoreAnswer.decode(called);
  const tone: TileTone = sealed ? "sealed" : called == null ? "empty" : state === "settled" && !points ? "plain" : "gold";
  const tile = (side: "home" | "away") => <Tile goals={sealed ? null : goals?.[side] ?? null} tone={tone} />;
  const mine = called == null ? "" : `Your score: ${match.home.name} ${goals!.home}, ${match.away.name} ${goals!.away}. `;
  const label = {
    open: "Set your score", in: `${mine}Change it`, playing: `${mine}${points ? "On track" : "Off track"}`, ready: "Your result is in. Reveal it", settled: `You called ${called == null ? "" : sayScore(called)}: ${points} points`,
  }[state];

  return (
    <Link href={`/matches/${match.id}/predict/${quiz.id}`} className={`${c.cover} ${s.card}`} data-tone="gold" data-kind={state === "settled" && !points ? "shut" : undefined} data-state={state} aria-label={`Scoreline. ${label}`}
      onClick={(event) => { if (!guest) return; event.preventDefault(); requireAuth({ intent: "call the score" }); }}>
      <Ground />
      <span className={s.name}>
        <h3>Scoreline</h3>
        {state === "open" ? <Prize coins={scorelineContestPrizes[0]} />
          : sealed ? <span className={s.soft}>Your result is in</span>
            : <span className={c.tag} data-off={(state === "playing" && !points) || undefined}>{state === "in" ? "You’re in" : state === "playing" ? (points ? "On track" : "Off track") : points ? `+${points}` : "Missed"}</span>}
      </span>
      <span className={s.score} aria-hidden="true"><TeamBadge team={match.home} size={34} />{tile("home")}<em />{tile("away")}<TeamBadge team={match.away} size={34} /></span>
      {sealed ? <span className={`${c.play} ${s.reveal}`} aria-hidden="true"><Go>Reveal</Go></span> : <i className={s.go} aria-hidden="true" />}
    </Link>
  );
}
