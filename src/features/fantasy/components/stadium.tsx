import { memo } from "react";

import { project } from "../pitch-layout";
import styles from "./fantasy.module.css";

/* The turf and its markings, worked out once from the real measurements in metres. */

const length = 105;
const breadth = 68;
const at = (x: number, y: number) => project(0.5 + x / breadth, y / length).map((value) => value.toFixed(2)).join(" ");
const path = (points: [number, number][], close = false) => `M${points.map(([x, y]) => at(x, y)).join("L")}${close ? "Z" : ""}`;
const arc = (x: number, y: number, from: number, to: number) =>
  path(Array.from({ length: 25 }, (_, step): [number, number] => {
    const angle = from + ((to - from) * step) / 24;
    return [x + 9.15 * Math.cos(angle), y + 9.15 * Math.sin(angle)];
  }));

const side = breadth / 2;
const boxEdge = Math.acos(5.5 / 9.15);
const box = (width: number, depth: number, far: boolean) => {
  const [line, edge] = far ? [length, length - depth] : [0, depth];
  return path([[-width / 2, line], [-width / 2, edge], [width / 2, edge], [width / 2, line]]);
};

const grass = path([[-side, 0], [-side, length], [side, length], [side, 0]], true);
const stripes = Array.from({ length: 6 }, (_, band) => {
  const [from, to] = [(band * 2 * length) / 12, ((band * 2 + 1) * length) / 12];
  return path([[-side, from], [-side, to], [side, to], [side, from]], true);
}).join("");
const chalk = [
  grass,
  path([[-side, length / 2], [side, length / 2]]),
  arc(0, length / 2, 0, Math.PI * 2),
  box(40.3, 16.5, false), box(18.3, 5.5, false), arc(0, 11, Math.PI / 2 - boxEdge, Math.PI / 2 + boxEdge),
  box(40.3, 16.5, true), box(18.3, 5.5, true), arc(0, length - 11, -Math.PI / 2 - boxEdge, -Math.PI / 2 + boxEdge),
].join("");

const [goalLeft, goalFoot] = project(0.5 - 4.4 / breadth, 1);
const [goalRight] = project(0.5 + 4.4 / breadth, 1);
const goalTop = goalFoot - 3.4;
const net = [
  ...Array.from({ length: 7 }, (_, line) => { const x = goalLeft + ((goalRight - goalLeft) * (line + 1)) / 8; return `M${x.toFixed(2)} ${goalTop}V${goalFoot.toFixed(2)}`; }),
  ...Array.from({ length: 3 }, (_, line) => `M${goalLeft.toFixed(2)} ${(goalTop + (3.4 * (line + 1)) / 4).toFixed(2)}H${goalRight.toFixed(2)}`),
].join("");
const frame = `M${goalLeft.toFixed(2)} ${goalFoot.toFixed(2)}V${goalTop.toFixed(2)}H${goalRight.toFixed(2)}V${goalFoot.toFixed(2)}`;

/**
 * The ground under a team: stand, advertising boards in both clubs' colours,
 * floodlights and turf. One flat drawing that stretches to its box, with no
 * filters or 3D layers, so it costs nothing to keep on screen.
 */
export const Stadium = memo(function Stadium({ home, away }: { home: string; away: string }) {
  return <div className={styles.stadium} aria-hidden="true">
    <span className={styles.crowd} />
    <span className={styles.boards} style={{ backgroundImage: `linear-gradient(90deg, ${home} 0 34%, transparent 50%, ${away} 66%)` }} />
    <svg viewBox="0 0 100 100" preserveAspectRatio="none">
      <path className={styles.grass} d={grass} />
      <path className={styles.stripes} d={stripes} />
      <path className={styles.net} d={net} />
      <path className={styles.goal} d={frame} />
      <path className={styles.chalk} d={chalk} />
    </svg>
    <span className={styles.lights} />
  </div>;
});
