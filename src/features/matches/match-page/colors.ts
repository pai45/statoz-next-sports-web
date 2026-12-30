import type { SportTeam } from "@/domain/matches";

import { readableOnDark } from "../components/football-momentum-chart";
import type { PageColors } from "./match-page";

export type Kit = Pick<SportTeam, "color" | "secondaryColor">;

const channels = (hex: string) => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
export const apart = (one: string, other: string) => { const [a, b] = [channels(one), channels(other)]; return Math.hypot(...a.map((value, index) => value - b[index])); };
const isBlack = (hex: string) => Math.max(...channels(hex)) < 48;

/** Two reds are the same red on a graph. */
export const farEnough = 130;

/** A side's own colours that show on the dark, its main one first. */
export const kitColors = ({ color, secondaryColor = color }: Kit) => [color, secondaryColor].filter((one) => /^#[0-9a-f]{6}$/i.test(one) && !isBlack(one));

/** A side in its own main colour, or its second one where the first is black or could be taken for the other side's. */
export function sideColors({ match: { home, away } }: { match: Record<"home" | "away", Kit> }): PageColors {
  const homeKit = kitColors(home)[0] ?? "#c4ced4";
  const awayKit = kitColors(away).find((color) => apart(readableOnDark(color), readableOnDark(homeKit)) >= farEnough) ?? "#c4ced4";
  return { home: readableOnDark(homeKit), away: readableOnDark(awayKit), homeKit, awayKit };
}
