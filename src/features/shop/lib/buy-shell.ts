import { cut, type Point, type Shape } from "@/features/onboarding/engine/coin-toss";

/**
 * The gold that coins become when they are spent: a thick octagon, the shape of
 * every frame and face in the Shop, with the StatOz mark pressed into it. It is
 * drawn whole until its first crack and from then on in the pieces it will
 * break into, which fit together exactly.
 */

const thick = 0.14;

/** Flat at the top, like `--octagon`. Counter-clockwise, its corners 1 from the middle. */
export const octagon: readonly Point[] = Array.from({ length: 8 }, (_, i): Point => [Math.cos(Math.PI / 8 + (i * Math.PI) / 4), Math.sin(Math.PI / 8 + (i * Math.PI) / 4)]);

/** What the cracks run between, like the blow came in a little off the middle. */
const hearts: readonly Point[] = [[0.06, -0.05], [0.4, 0.2], [0.02, 0.45], [-0.4, 0.24], [-0.36, -0.28], [0.12, -0.5], [0.52, -0.24], [0.84, 0.18], [0.5, 0.68], [-0.14, 0.84], [-0.68, 0.56], [-0.84, -0.02], [-0.64, -0.62], [-0.1, -0.86], [0.56, -0.7]];

/** The part of a shape that is nearer to `a` than to `b`. */
function nearer(shape: readonly Point[], a: Point, b: Point): Point[] {
  const side = (p: Point) => (p[0] - (a[0] + b[0]) / 2) * (b[0] - a[0]) + (p[1] - (a[1] + b[1]) / 2) * (b[1] - a[1]);
  return shape.flatMap((p, i) => {
    const q = shape[(i + 1) % shape.length], from = side(p), to = side(q), k = from / (from - to);
    const kept: Point[] = from <= 0 ? [p] : [];
    if (from < 0 !== to < 0 && from !== to) kept.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]);
    return kept;
  });
}

export type Shard = { points: readonly Point[]; middle: Point; area: number };
export const shards: readonly Shard[] = hearts.map((heart) => {
  const points = hearts.reduce<readonly Point[]>((shape, other) => (other === heart ? shape : nearer(shape, heart, other)), octagon)
    // Two corners on top of each other have no edge to bevel.
    .filter((p, i, all) => { const q = all[(i + 1) % all.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.045; });
  let area = 0, x = 0, y = 0;
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length], part = (p[0] * q[1] - q[0] * p[1]) / 2;
    area += part; x += ((p[0] + q[0]) * part) / 3; y += ((p[1] + q[1]) * part) / 3;
  });
  return { points, middle: [x / area, y / area], area };
});

const fan = (corners: number) => Array.from({ length: corners - 2 }, (_, i) => [0, i + 1, i + 2]).flat();

/** The shapes the painter needs besides coins: number 4 is the whole of it, and its pieces come after. */
export const whole = 4;
export const shellShapes = (): Shape[] => [
  { ...cut(octagon, fan(8), thick, 0.05), face: 2 },
  ...shards.map(({ points }): Shape => ({ ...cut(points, fan(points.length), thick, 0.018), face: 2 })),
];
