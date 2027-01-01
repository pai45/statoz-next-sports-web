/**
 * The shutter of the Shop, as a thing with weight: it hangs in its rails, falls
 * shut and bounces, jumps when somebody knocks on it from inside, and is hauled
 * up by a motor that jerks before it runs. Nothing here draws; see
 * door-painter.ts.
 */
export type DoorState = {
  /** How far up it is, in px, and how fast it goes. */
  y: number;
  v: number;
  /** `hangs` under its own weight, is `held` by a hand, or goes `up` for good. */
  mode: "hangs" | "held" | "up";
  /** Where the hand wants it. */
  hand: number;
  /** Seconds since the motor started. */
  run: number;
};

export const shutDoor = (y = 0): DoorState => ({ y, v: 0, mode: "hangs", hand: 0, run: 0 });

/** A push from inside, in px a second. */
export function knockDoor(door: DoorState, push: number): void {
  if (door.mode === "hangs" && door.y < 2) door.v = push;
}

/** One step of it. `high` is the height of the opening: a tall door runs as long as a low one. */
export function stepDoor(door: DoorState, seconds: number, high: number): void {
  const dt = Math.min(seconds, 1 / 30);
  if (door.mode === "held") {
    const next = door.y + (door.hand - door.y) * (1 - Math.exp(-dt * 20));
    door.v = (next - door.y) / dt;
    door.y = next;
  } else if (door.mode === "up") {
    door.run += dt;
    // It takes the strain, slips, and then goes.
    const pull = door.run < 0.09 ? 1.5 : door.run < 0.17 ? -2.4 : 4.1;
    door.v = Math.min(door.v + pull * high * dt, 1.95 * high);
    if (door.run < 0.17) door.v = Math.max(door.v, -0.1 * high);
    door.y = Math.max(0, door.y + door.v * dt);
  } else {
    door.v -= 3400 * dt;
    door.y += door.v * dt;
    if (door.y <= 0) {
      door.y = 0;
      door.v = door.v < -130 ? -door.v * 0.3 : 0;
    }
  }
}

/** Nothing moves any more, so nothing has to be drawn. */
export function atRest(door: DoorState, high: number): boolean {
  if (door.mode === "up") return door.y > high;
  return door.mode === "hangs" && door.y === 0 && door.v === 0;
}
