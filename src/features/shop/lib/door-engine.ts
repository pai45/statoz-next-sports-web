import { atRest, knockDoor, shutDoor, stepDoor, type DoorState } from "./door";
import { drawFront, type DoorPaint, type FrontPlan } from "./door-painter";

/** Runs the door and draws it, for as long as it moves and no longer. */
export class DoorEngine {
  private door: DoorState = shutDoor();
  private bolts = 0;
  private boltsTo = 0;
  private time = 0;
  private last = 0;
  private frame = 0;
  private plan: FrontPlan | null = null;
  private paint: DoorPaint | null = null;

  /** `onMove` hears how far up the door is; what hangs on it has to go along. */
  constructor(private readonly ink: CanvasRenderingContext2D, private readonly glow: string, private readonly onMove: (y: number) => void) {}

  fit(plan: FrontPlan, paint: DoorPaint) { this.plan = plan; this.paint = paint; this.draw(); }
  knock(push: number) { knockDoor(this.door, push); this.wake(); }
  /** A hand has it. Gripped, its bolts are off. */
  hold(y: number) { if (this.door.mode === "up") return; this.door.mode = "held"; this.door.hand = y; this.boltsTo = 1; this.wake(); }
  letGo() { if (this.door.mode !== "held") return; this.door.mode = "hangs"; this.boltsTo = 0; this.wake(); }
  unlock() { this.boltsTo = 1; this.wake(); }
  raise() { this.door.mode = "up"; this.door.run = 0; this.door.v = Math.max(0, this.door.v); this.wake(); }
  fall() { if (!this.plan) return; this.door = shutDoor(this.plan.door.h + 40); this.bolts = this.boltsTo = 1; this.boltsTo = 0; this.wake(); }
  stop() { cancelAnimationFrame(this.frame); this.frame = 0; }

  private wake() {
    if (this.frame) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.step);
  }
  private readonly step = (now: number) => {
    const seconds = Math.max(0.001, (now - this.last) / 1000), high = this.plan?.door.h ?? 0;
    this.last = now; this.time += seconds;
    stepDoor(this.door, seconds, high);
    const way = this.boltsTo - this.bolts;
    this.bolts = Math.abs(way) < 0.02 ? this.boltsTo : this.bolts + way * (1 - Math.exp(-seconds * 18));
    this.draw();
    this.onMove(this.door.y);
    this.frame = atRest(this.door, high + 60) && this.bolts === this.boltsTo ? 0 : requestAnimationFrame(this.step);
  };
  private draw() {
    if (this.plan && this.paint) drawFront(this.ink, this.plan, this.paint, this.glow, { y: this.door.y, v: this.door.v, bolts: this.bolts, time: this.time });
  }
}
