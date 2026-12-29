import type { FantasyPlayer, FantasyPosition, FantasySide, FantasyTeam } from "./types";

export const teamSize = 11;
export const fantasyBudget = 100;
export const maxFromOneTeam = 7;

/** Oz to enter one match, and what the top finishers win. */
export const fantasyEntryFee = 50;
export const fantasyPrizes = [500, 300, 200];

export function fantasyPrizeFor(rank: number): number {
  return fantasyPrizes[rank - 1] ?? 0;
}

type FormationLine = { position: FantasyPosition; count: number };

function lines(defenders: number, midfield: number[], forwards: number): FormationLine[] {
  return [
    { position: "GK", count: 1 },
    { position: "DEF", count: defenders },
    ...midfield.map((count): FormationLine => ({ position: "MID", count })),
    { position: "FWD", count: forwards },
  ];
}

/** Each shape from the goalkeeper up. */
export const formations: Record<string, FormationLine[]> = {
  "4-3-3": lines(4, [3], 3),
  "4-2-3-1": lines(4, [2, 3], 1),
  "4-4-2": lines(4, [4], 2),
  "3-4-3": lines(3, [4], 3),
  "3-5-2": lines(3, [5], 2),
  "5-3-2": lines(5, [3], 2),
  "5-4-1": lines(5, [4], 1),
};
export const formationOrder = Object.keys(formations);
export const defaultFormation = "4-3-3";

/** The slots of each line, goalkeeper first, as they are laid out on a pitch. */
export function formationRows(formation: string): number[][] {
  const lines = formations[formation];
  return lines.map(({ count }, line) => {
    const start = lines.slice(0, line).reduce((sum, before) => sum + before.count, 0);
    return Array.from({ length: count }, (_, at) => start + at);
  });
}

/** The position every slot asks for, in `picks` order. */
export function slotPositions(formation: string): FantasyPosition[] {
  return (formations[formation] ?? formations[defaultFormation]).flatMap(({ position, count }) => Array.from({ length: count }, () => position));
}

export function emptyTeam(formation = defaultFormation): FantasyTeam {
  return { formation, picks: Array.from({ length: teamSize }, () => null), captainId: null, viceId: null };
}

export type PlayerIndex = ReadonlyMap<string, FantasyPlayer>;

export function indexPlayers(players: readonly FantasyPlayer[]): PlayerIndex {
  return new Map(players.map((player) => [player.id, player]));
}

export function pickedPlayers(team: FantasyTeam, index: PlayerIndex): FantasyPlayer[] {
  return team.picks.flatMap((id) => (id && index.get(id)) || []);
}

export function creditsSpent(team: FantasyTeam, index: PlayerIndex): number {
  return pickedPlayers(team, index).reduce((sum, player) => sum + player.price, 0);
}

export function countFrom(team: FantasyTeam, index: PlayerIndex, side: FantasySide): number {
  return pickedPlayers(team, index).filter((player) => player.side === side).length;
}

/**
 * Credits free for one slot once the cheapest possible player is set aside for
 * every other open slot. Spending past this would leave the team unfinishable.
 */
export function spendableOn(team: FantasyTeam, index: PlayerIndex, slot: number): number {
  const positions = slotPositions(team.formation);
  const kept: FantasyTeam = { ...team, picks: team.picks.map((id, at) => (at === slot ? null : id)) };
  const taken = new Set(kept.picks);
  const cheapest = new Map<FantasyPosition, number[]>();
  for (const player of index.values()) {
    if (taken.has(player.id)) continue;
    cheapest.set(player.position, [...(cheapest.get(player.position) ?? []), player.price]);
  }
  for (const prices of cheapest.values()) prices.sort((a, b) => a - b);
  let reserve = 0;
  kept.picks.forEach((id, at) => {
    if (id === null && at !== slot) reserve += cheapest.get(positions[at])?.shift() ?? 0;
  });
  return fantasyBudget - creditsSpent(kept, index) - reserve;
}

export type PickBlock = "position" | "picked" | "team-limit" | "credits";

/** Why a player cannot go into a slot, or null when they can. */
export function pickBlock(team: FantasyTeam, index: PlayerIndex, slot: number, player: FantasyPlayer, spendable = spendableOn(team, index, slot)): PickBlock | null {
  if (slotPositions(team.formation)[slot] !== player.position) return "position";
  if (team.picks.includes(player.id)) return "picked";
  const leaving = team.picks[slot] ? index.get(team.picks[slot]!) : undefined;
  if (countFrom(team, index, player.side) - (leaving?.side === player.side ? 1 : 0) >= maxFromOneTeam) return "team-limit";
  if (player.price > spendable) return "credits";
  return null;
}

/** The players someone could come straight in for, by slot, when their line is already full. */
export function swapSlots(team: FantasyTeam, index: PlayerIndex, player: FantasyPlayer): number[] {
  return slotPositions(team.formation).flatMap((position, slot) => (position === player.position && team.picks[slot] !== null && pickBlock(team, index, slot, player) === null ? [slot] : []));
}

/** Armbands stay only on players who are still in the team, and never both on one. */
function settleArmbands(team: FantasyTeam): FantasyTeam {
  const captainId = team.captainId && team.picks.includes(team.captainId) ? team.captainId : null;
  const viceId = team.viceId && team.viceId !== captainId && team.picks.includes(team.viceId) ? team.viceId : null;
  return { ...team, captainId, viceId };
}

export function placePlayer(team: FantasyTeam, slot: number, playerId: string | null): FantasyTeam {
  const leaving = team.picks[slot];
  return settleArmbands({
    ...team,
    picks: team.picks.map((id, at) => (at === slot ? playerId : id)),
    // A swap hands the armband to whoever comes in.
    captainId: playerId && leaving && leaving === team.captainId ? playerId : team.captainId,
    viceId: playerId && leaving && leaving === team.viceId ? playerId : team.viceId,
  });
}

/** Giving one armband to the player wearing the other trades them over. */
export function giveArmband(team: FantasyTeam, armband: "captain" | "vice", playerId: string): FantasyTeam {
  const [mine, other] = armband === "captain" ? (["captainId", "viceId"] as const) : (["viceId", "captainId"] as const);
  return settleArmbands({ ...team, [mine]: playerId, [other]: team[other] === playerId ? team[mine] : team[other] });
}

/** Moves a team into another shape. When a line shrinks, the cheapest there drop out. */
export function changeFormation(team: FantasyTeam, index: PlayerIndex, formation: string): { team: FantasyTeam; dropped: FantasyPlayer[] } {
  const players = pickedPlayers(team, index);
  const positions = slotPositions(formation);
  const dropped: FantasyPlayer[] = [];
  const queues = new Map<FantasyPosition, FantasyPlayer[]>();
  for (const position of new Set(positions)) {
    const line = players.filter((player) => player.position === position);
    const room = positions.filter((slot) => slot === position).length;
    const leaving = new Set([...line].sort((a, b) => a.price - b.price).slice(0, Math.max(0, line.length - room)));
    dropped.push(...leaving);
    queues.set(position, line.filter((player) => !leaving.has(player)));
  }
  return { team: settleArmbands({ ...team, formation, picks: positions.map((position) => queues.get(position)?.shift()?.id ?? null) }), dropped };
}

export type TeamProblem = "players" | "credits" | "team-limit" | "position" | "captain" | "vice";

/** The first thing stopping a team from being entered, or null when it is ready. */
export function teamProblem(team: FantasyTeam, index: PlayerIndex): TeamProblem | null {
  const positions = slotPositions(team.formation);
  const players = pickedPlayers(team, index);
  if (!formations[team.formation] || team.picks.length !== teamSize || new Set(players).size !== teamSize) return "players";
  if (team.picks.some((id, slot) => index.get(id!)!.position !== positions[slot])) return "position";
  if (creditsSpent(team, index) > fantasyBudget) return "credits";
  if (countFrom(team, index, "home") > maxFromOneTeam || countFrom(team, index, "away") > maxFromOneTeam) return "team-limit";
  if (!team.captainId || !team.picks.includes(team.captainId)) return "captain";
  if (!team.viceId || team.viceId === team.captainId || !team.picks.includes(team.viceId)) return "vice";
  return null;
}

/**
 * Fills the open slots with starters the credits allow and picks any missing
 * armband. `random` makes the choice vary; the same sequence gives the same team.
 * Returns null when the players already in the team leave no legal way to finish.
 */
export function fillTeam(team: FantasyTeam, index: PlayerIndex, random: () => number): FantasyTeam | null {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    let next = team;
    const open = next.picks.flatMap((id, slot) => (id === null ? [slot] : [])).map((slot) => ({ slot, order: random() })).sort((a, b) => a.order - b.order);
    for (const { slot } of open) {
      const spendable = spendableOn(next, index, slot);
      const choices = [...index.values()].filter((player) => pickBlock(next, index, slot, player, spendable) === null);
      const starters = choices.filter((player) => player.starter);
      const from = starters.length ? starters : choices;
      if (!from.length) break;
      // Dearer players are likelier, never certain.
      const weights = from.map((player) => (player.price - 4) ** 2);
      let roll = random() * weights.reduce((sum, weight) => sum + weight, 0);
      const chosen = from.find((_, at) => (roll -= weights[at]) <= 0) ?? from[from.length - 1];
      next = placePlayer(next, slot, chosen.id);
    }
    if (next.picks.includes(null)) continue;
    const ranked = pickedPlayers(next, index).filter((player) => player.position !== "GK").sort((a, b) => b.price - a.price);
    const captainId = next.captainId ?? ranked.find((player) => player.id !== next.viceId)!.id;
    const viceId = next.viceId ?? ranked.find((player) => player.id !== captainId)!.id;
    next = { ...next, captainId, viceId };
    if (teamProblem(next, index) === null) return next;
  }
  return null;
}
