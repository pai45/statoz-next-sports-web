import { fantasyBudget, formationOrder, formations, maxFromOneTeam, slotPositions, teamSize } from "./rules";
import { playerPoints, withArmband, type Armband } from "./scoring";
import type { FantasyPlayer, FantasyPosition, FantasyTeam } from "./types";

type Picked = { player: FantasyPlayer; armband: Armband; before: Picked | null };

/** Prices move in half credits, so half credits are the unit counted here. */
const purse = fantasyBudget * 2;
const sides = maxFromOneTeam + 1;
/** Neither armband given, the captain's, the vice's, both. */
const bands = 4;
const cellCount = (purse + 1) * sides * bands;
const armbands: [Armband, bit: number][] = [[null, 0], ["captain", 1], ["vice", 2]];

/**
 * Players who could be in the best team. Someone with enough team-mates in the
 * same position who score as many points for no more credits never is.
 */
function contenders(players: readonly FantasyPlayer[], position: FantasyPosition, count: number): FantasyPlayer[] {
  const ranked = players
    .filter((player) => player.position === position)
    .map((player) => ({ player, points: playerPoints(player) }))
    .sort((a, b) => b.points - a.points || a.player.price - b.player.price);
  return ranked
    .filter(({ player }, at) => ranked.slice(0, at).filter((other) => other.player.side === player.side && other.player.price <= player.price).length < count)
    .map(({ player }) => player);
}

/**
 * The legal team that would have scored the most, armbands included; the
 * cheapest one when several tie. It tries every affordable combination, line by
 * line, keeping only the best way to reach each spend, club split and armband.
 *
 * Server-side only, like the contests: it is worked out once per match.
 */
export function bestTeam(players: readonly FantasyPlayer[]): FantasyTeam {
  let best: { points: number; spent: number; formation: string; last: Picked } | undefined;
  for (const formation of formationOrder) {
    let points = new Int16Array(cellCount).fill(-1000);
    let last: (Picked | null)[] = Array.from({ length: cellCount }, () => null);
    points[0] = 0;
    let taken = 0;
    const wanted = new Map<FantasyPosition, number>();
    for (const { position, count } of formations[formation]) wanted.set(position, (wanted.get(position) ?? 0) + count);

    for (const [position, count] of wanted) {
      const layers = [{ points, last }, ...Array.from({ length: count }, () => ({ points: new Int16Array(cellCount).fill(-1000), last: Array.from({ length: cellCount }, (): Picked | null => null) }))];
      for (const player of contenders(players, position, count)) {
        const cost = Math.round(player.price * 2) * sides * bands;
        const home = player.side === "home" ? 1 : 0;
        const worth = armbands.map(([armband]) => withArmband(playerPoints(player), armband));
        for (let have = count - 1; have >= 0; have -= 1) {
          const from = layers[have];
          const to = layers[have + 1];
          for (let cell = 0; cell + cost < cellCount; cell += 1) {
            if (from.points[cell] < -500) continue;
            const band = cell % bands;
            const fromHome = Math.floor(cell / bands) % sides + home;
            if (fromHome > maxFromOneTeam || taken + have + 1 - fromHome > maxFromOneTeam) continue;
            for (let choice = 0; choice < armbands.length; choice += 1) {
              const [armband, bit] = armbands[choice];
              if (band & bit) continue;
              const next = cell + cost + home * bands + bit;
              const total = from.points[cell] + worth[choice];
              if (total <= to.points[next]) continue;
              to.points[next] = total;
              to.last[next] = { player, armband, before: from.last[cell] };
            }
          }
        }
      }
      ({ points, last } = layers[count]);
      taken += count;
    }

    for (let cell = bands - 1; cell < cellCount; cell += bands) {
      const spent = Math.floor(cell / (sides * bands));
      const reached = last[cell];
      if (reached && (!best || points[cell] > best.points || (points[cell] === best.points && spent < best.spent))) {
        best = { points: points[cell], spent, formation, last: reached };
      }
    }
  }
  if (!best) throw new Error("No legal team can be made from these players");

  const team: FantasyTeam = { formation: best.formation, picks: Array.from({ length: teamSize }, () => null), captainId: null, viceId: null };
  const positions = slotPositions(best.formation);
  for (let pick: Picked | null = best.last; pick; pick = pick.before) {
    const { player, armband } = pick;
    team.picks[positions.findIndex((position, slot) => position === player.position && team.picks[slot] === null)] = player.id;
    if (armband === "captain") team.captainId = player.id;
    if (armband === "vice") team.viceId = player.id;
  }
  return team;
}
