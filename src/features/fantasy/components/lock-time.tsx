"use client";

import type { SportMatch } from "@/domain/matches";
import { CountdownPill, formatBoardCountdown } from "@/features/leaderboard/components/rank-parts";
import { matchDemoAnchor } from "@/mocks/matches/anchor";
import { useDemoNow } from "@/shared/hooks";

/** Time left to change a team. It ticks on its own, so nothing around it redraws. */
export function LockTime({ match, plain = false }: { match: SportMatch; plain?: boolean }) {
  const now = useDemoNow(matchDemoAnchor);
  if (now === null) return null;
  const left = formatBoardCountdown(Math.max(0, Date.parse(match.kickoff) - now));
  return plain ? <>Locks in {left}</> : <CountdownPill label="LOCKS IN" remaining={left} />;
}
