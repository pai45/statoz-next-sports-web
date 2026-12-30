import type { MatchDetailLineup, MatchDetailPlayer } from "./detail";

/**
 * The starters as rows on the pitch, the keeper first, each row left to right
 * as the team faces the other goal.
 *
 * The formation gives the size of each row and the player's own role says who
 * is in it. The order of the list is only a fallback: a feed numbers its
 * formation places by shirt tradition, not by where anyone stands.
 */
const lines: Record<string, number> = {
  G: 0, GK: 0,
  LB: 1, CB: 1, CD: 1, RB: 1, SW: 1,
  LWB: 1.5, RWB: 1.5,
  DM: 2,
  LM: 3, CM: 3, RM: 3,
  AM: 4,
  LF: 5, CF: 5, RF: 5, LW: 5, RW: 5, SS: 5,
  F: 6, ST: 6,
};

function spotOf(role: string): { line: number; lane: number } | null {
  const [position, side] = role.toUpperCase().split("-");
  const line = lines[position];
  if (line == null) return null;
  // LB stands wider than CD-L: the side is in the position itself, not an addition to it.
  const wide = position.length > 1 && position !== "SS" && position !== "SW" ? { L: -2, R: 2 }[position[0]] : undefined;
  return { line, lane: wide ?? (side === "L" ? -1 : side === "R" ? 1 : 0) };
}

export function lineupRows(lineup: Pick<MatchDetailLineup, "formation" | "players">): MatchDetailPlayer[][] {
  const shape = lineup.formation.split("-").map((part) => Number.parseInt(part, 10)).filter((count) => count > 0);
  const listed = [...lineup.players].sort((a, b) => (a.formationPlace ?? 999) - (b.formationPlace ?? 999));
  const placed = listed.map((player) => ({ player, spot: spotOf(player.role) }));
  const known = placed.every((entry) => entry.spot);
  if (known) placed.sort((a, b) => a.spot!.line - b.spot!.line);

  const rows: MatchDetailPlayer[][] = [];
  let cursor = 0;
  for (const count of [1, ...shape]) {
    const row = placed.slice(cursor, cursor + count);
    if (known) row.sort((a, b) => a.spot!.lane - b.spot!.lane);
    if (row.length) rows.push(row.map((entry) => entry.player));
    cursor += count;
  }
  if (cursor < placed.length) rows.push(placed.slice(cursor).map((entry) => entry.player));
  return rows;
}
