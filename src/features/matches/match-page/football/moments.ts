import type { MatchDetailScoreboard, SportMatch } from "@/domain/matches";

type Side = "home" | "away";
export type KeyMoment =
  | { kind: "goal" | "red"; side: Side; minute: string; player: string; how?: "pen" | "og"; score: string }
  | { kind: "break"; label: string; score: string };

/**
 * The goals and red cards, with half time and full time between them.
 *
 * A demo fixture's event log does not always add up to its score; its scorers
 * do, so they stand in for the log there.
 */
export function keyMoments(match: SportMatch, scoreboard: MatchDetailScoreboard): KeyMoment[] {
  const logged = (side: Side) => scoreboard.timeline.filter((event) => event.type === "goal" && !event.marker && event.side === side).length;
  const complete = logged("home") === Number(match.homeScore ?? 0) && logged("away") === Number(match.awayScore ?? 0);
  const events = complete
    ? scoreboard.timeline
    : (scoreboard.scorers ?? []).map((goal) => ({ type: "goal" as const, minute: goal.minute, side: goal.side, player: goal.player }));
  const run = { home: 0, away: 0 };
  return events.flatMap((event): KeyMoment[] => {
    const now = () => `${run.home} – ${run.away}`;
    if ("marker" in event && event.marker) return event.label && event.label !== "Kickoff" ? [{ kind: "break", label: event.label, score: now() }] : [];
    if (!event.side || (event.type !== "goal" && event.type !== "red")) return [];
    if (event.type === "goal") run[event.side] += 1;
    const detail = "detail" in event ? event.detail : undefined;
    return [{ kind: event.type, side: event.side, minute: event.minute, player: event.player, how: /own goal/i.test(detail ?? "") ? "og" : /^penalty/i.test(detail ?? "") ? "pen" : undefined, score: now() }];
  });
}
