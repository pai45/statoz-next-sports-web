import { formationRows, slotPositions } from "@/domain/fantasy";

/**
 * Where things sit on the pitch, seen from behind our own goal.
 *
 * `across` runs 0–1 from the left touchline to the right, `up` 0–1 from our
 * goal line to theirs. Both come out as percentages of the pitch box, so the
 * drawing and the players share one camera at any size.
 */

/** How much further away their goal line is than ours. */
const recede = 0.51;
const nearWidth = 112;
/** Our goal line sits just out of frame; theirs leaves room for the stand. */
const nearY = 101;
const farY = 8;
const drop = (nearY - farY) / (1 - 1 / (1 + recede));

const distance = (up: number) => 1 + recede * up;

export function project(across: number, up: number): [x: number, y: number] {
  return [50 + ((across - 0.5) * nearWidth) / distance(up), nearY - drop + drop / distance(up)];
}

export type Spot = {
  x: number;
  y: number;
  /** The room between neighbours, for the name plate. */
  width: number;
  /** Shirts further away are a little smaller. */
  scale: number;
};

const rowsUp: Record<number, number[]> = { 4: [0.085, 0.31, 0.56, 0.83], 5: [0.0816, 0.233, 0.4087, 0.615, 0.8605] };
/** How far the outermost player stands from the middle, by how many share the line. */
const reach = [0, 0, 0.18, 0.31, 0.4, 0.43];

function layOut(formation: string): Spot[] {
  const positions = slotPositions(formation);
  const rows = formationRows(formation);
  return rows.flatMap((row, line) => {
    const up = rowsUp[rows.length][line];
    const half = Math.min((reach[row.length] * nearWidth) / distance(up), 40);
    const gap = row.length > 1 ? (half * 2) / (row.length - 1) : 30;
    return row.map((slot, at) => {
      const side = row.length > 1 ? (at / (row.length - 1)) * 2 - 1 : 0;
      // Full-backs step up and wingers drop off, so a line reads as a team, not a queue.
      // Five rows need all the height there is.
      const outside = rows.length === 4 && row.length > 2 && Math.abs(side) === 1;
      const step = !outside ? 0 : positions[slot] === "FWD" ? 2 : positions[slot] === "DEF" ? -2 : 0;
      return { x: 50 + side * half, y: project(0.5, up)[1] + step, width: Math.min(gap, 30), scale: 1.1 - 0.22 * up };
    });
  });
}

const layouts = new Map<string, Spot[]>();

/** One spot per slot, in `picks` order. */
export function pitchSpots(formation: string): Spot[] {
  const known = layouts.get(formation);
  if (known) return known;
  const made = layOut(formation);
  layouts.set(formation, made);
  return made;
}
