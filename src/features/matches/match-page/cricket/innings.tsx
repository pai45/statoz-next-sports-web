"use client";

import type { SportMatch } from "@/domain/matches";

import { TeamBadge } from "../../components/team-badge";
import { useKickoff } from "../hero";
import type { TabProps } from "../match-page";
import s from "../match-page.module.css";

type Side = "home" | "away";
const sides = ["home", "away"] as const;

/** "106/4 (15/20 ov, target 165)" in its parts, or null for a side still to bat. */
export function inningsOf(match: SportMatch, side: Side) {
  const line = String(match[`${side}Score`] ?? "");
  const score = /^\d+(?:\/\d+)?/.exec(line)?.[0];
  // All ten gone is written as the runs alone.
  return score ? { score: score.replace(/\/10$/, ""), runs: Number.parseInt(score, 10), overs: /\((\d+(?:\.\d+)?)/.exec(line)?.[1] } : null;
}

/** Both innings side by side, each with the overs it took. */
export function InningsScore({ match }: { match: SportMatch }) {
  const [home, away] = sides.map((side) => inningsOf(match, side));
  const lost = (one: typeof home, other: typeof home) => match.status === "finished" && one && other && one.runs < other.runs;
  const said = (side: Side, innings: typeof home) => `${match[side].name} ${innings ? `${innings.score}${innings.overs ? ` in ${innings.overs} overs` : ""}` : "yet to bat"}`;
  return (
    <strong className={s.innings} aria-label={`${said("home", home)}, ${said("away", away)}`}>
      <Half innings={home} lost={lost(home, away) || undefined} /><i>–</i><Half innings={away} lost={lost(away, home) || undefined} />
    </strong>
  );
}

const Half = ({ innings, lost }: { innings: ReturnType<typeof inningsOf>; lost?: boolean }) => (
  <span data-lost={lost}>{innings?.score ?? "0"}<small>{innings?.overs ? `${innings.overs} ov` : "to bat"}</small></span>
);

/** The score in one line, for the bar. */
export function CricketSlim({ match }: TabProps) {
  const kickoff = useKickoff(match);
  return (
    <>
      <TeamBadge team={match.home} size={26} />
      <b>{match.status === "scheduled" ? kickoff.time : sides.map((side) => inningsOf(match, side)?.score ?? "0").join(" – ")}</b>
      <TeamBadge team={match.away} size={26} />
    </>
  );
}
