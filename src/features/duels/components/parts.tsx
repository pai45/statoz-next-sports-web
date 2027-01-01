import type { ReactNode } from "react";

import { levelFromXp } from "@/domain/progression";
import type { SportMatch } from "@/domain/matches";
import type { DuelMark } from "@/features/games/duel/engine/duel";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { inningsOf } from "@/features/matches/match-page/cricket/innings";
import { useKickoff } from "@/features/matches/match-page/hero";
import { raceName } from "@/features/matches/short-names";
import { ticketClock } from "@/features/matches/ticket";
import { rivalSeedByName } from "@/mocks/leaderboard";
import { matchDetailFor } from "@/mocks/matches";
import { avatarForName } from "@/mocks/onboarding";

import s from "./duels.module.css";

/* What every duel is drawn with, wherever it stands. */

export const friendXp = (name: string) => rivalSeedByName(name)?.base ?? 0;
export const friendLevel = (name: string) => levelFromXp(friendXp(name));
export const friendFace = (name: string) => avatarForName(name).src;

export const Vs = ({ size }: { size: number }) => <em className={s.vs} style={{ fontSize: size }} aria-hidden>VS</em>;

/** Five Questions as five lights. Without marks they are still to be lit. */
export const FiveLights = ({ marks }: { marks?: readonly DuelMark[] }) => (
  <span className={s.lights} role="img" aria-label={marks ? `${marks.filter(({ correct }) => correct).length} of ${marks.length} right` : "Not played yet"}>
    {Array.from({ length: 5 }, (_, index) => <i key={index} data-mark={marks ? (marks[index]?.correct ? "right" : "wrong") : undefined} />)}
  </span>
);

/** Both sides of a score, as the match card sets them: upright, a bar between, the losing side dimmed. */
export const Figure = ({ a, b, size, lost }: { a: ReactNode; b: ReactNode; size: number; lost?: "a" | "b" }) => (
  <span className={s.figure} style={{ fontSize: size }}><b data-lost={lost === "a" || undefined}>{a}</b><u /><b data-lost={lost === "b" || undefined}>{b}</b></span>
);

/** What a live match has got to. */
export const liveClock = (match: SportMatch) => ticketClock(match, matchDetailFor(match).scoreboard).text;

export const Live = ({ match }: { match: SportMatch }) => <em className={s.tag} data-live>{liveClock(match)}</em>;

/** The match a duel is on, in one line: the score, or when it starts. */
export function MatchLine({ match, sealed, size = 26 }: { match: SportMatch; /** Its score is not to be given away. */ sealed?: boolean; size?: number }) {
  const { time, day } = useKickoff(match);
  const told = match.status !== "scheduled";
  const middle = !told ? <span className={s.when}><time dateTime={match.kickoff}>{time}</time><small>{day}</small></span> : sealed ? <Figure a="?" b="?" size={size * 0.66} /> : match.sport === "motorsport" ? null : <MatchScore match={match} size={size * 0.66} />;
  if (match.sport === "motorsport") return <span className={s.line}><TeamBadge team={match.home} size={size} /><small>{raceName(match.home.name)}</small>{told ? null : middle}</span>;
  return <span className={s.line}><TeamBadge team={match.home} size={size} />{middle}<TeamBadge team={match.away} size={size} /></span>;
}

export function MatchScore({ match, size }: { match: SportMatch; size: number }) {
  const [home, away] = (["home", "away"] as const).map((side) => (match.sport === "cricket" ? inningsOf(match, side) : { score: String(match[`${side}Score`] ?? 0), runs: Number(match[`${side}Score`] ?? 0) }));
  const lost = match.status === "finished" && home && away && home.runs !== away.runs ? (home.runs < away.runs ? "a" : "b") : undefined;
  return <Figure a={home?.score ?? "–"} b={away?.score ?? "–"} size={match.sport === "cricket" ? size * 0.82 : size} lost={lost} />;
}

/** You or them, from the one place the words are. */
export const verdict = (result: "won" | "lost" | "draw", friend: string) => (result === "won" ? "You win" : result === "lost" ? `${friend} wins` : "Draw");
export const toneOf = (result?: "won" | "lost" | "draw") => (result === "won" ? "hit" : result === "lost" ? "miss" : undefined);
