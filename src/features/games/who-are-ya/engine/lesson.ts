import type { WhoAreYaSport } from "../constants";
import type { Tile } from "./compare";
import { clueSpecs, poolFor, type WhoAthlete } from "./pool";

/**
 * The walkthrough's practice mystery: a player everyone knows, and one guess
 * that shows a match, a close call, a miss and an arrow, and leaves few other
 * names. Two per sport, so the practice never gives away the real one.
 */
export type Lesson = { target: WhoAthlete; guess: WhoAthlete };

const lessons: Record<WhoAreYaSport, readonly { target: string; guess: string }[]> = {
  football: [
    { target: "arg-lionel-messi", guess: "bra-neymar" },
    { target: "fra-kylian-mbappe", guess: "eng-harry-kane" },
  ],
  cricket: [
    { target: "cricket-csk-ms-dhoni", guess: "cricket-rcb-virat-kohli" },
    { target: "cricket-rcb-virat-kohli", guess: "cricket-dc-kl-rahul" },
  ],
  basketball: [
    { target: "lal-lebron-james", guess: "hou-kevin-durant" },
    { target: "mia-giannis-antetokounmpo", guess: "bos-jayson-tatum" },
  ],
};

export function lessonFor(sport: WhoAreYaSport, mysteryId: string | undefined): Lesson {
  const pool = new Map(poolFor(sport).map((athlete) => [athlete.id, athlete]));
  const picked = lessons[sport].find(({ target, guess }) => target !== mysteryId && guess !== mysteryId) ?? lessons[sport].find(({ target }) => target !== mysteryId) ?? lessons[sport][0];
  const find = (id: string) => pool.get(id)!;
  return { target: find(picked.target), guess: find(picked.guess) };
}

/** The tiles of the first guess gone through one colour at a time: which tile to look at, and what it says. */
export function tourOf(sport: WhoAreYaSport, tiles: readonly Tile[]): { tile: number; text: string }[] {
  const specOf = (tile: Tile) => clueSpecs[sport].find(({ key }) => key === tile.key)!;
  const hit = tiles.findIndex(({ state }) => state === "hit");
  const near = tiles.findIndex(({ state }) => state === "near");
  // A grey tile with an arrow says the most, and an age the most plainly.
  const missed = tiles.map((tile, index) => ({ tile, index })).filter(({ tile }) => tile.state === "miss");
  const miss = (missed.find(({ tile }) => tile.key === "age") ?? missed.find(({ tile }) => tile.hint) ?? missed[0])?.index ?? -1;
  return [
    { tile: hit, text: hit < 0 ? "" : `Green is a match: same ${specOf(tiles[hit]).noun}` },
    { tile: near, text: near < 0 ? "" : `Gold is close: ${specOf(tiles[near]).close}` },
    { tile: miss, text: miss < 0 ? "" : `Grey is no match${tiles[miss].hint ? `: go ${tiles[miss].hint.toLowerCase()}` : ""}` },
  ].filter(({ tile }) => tile >= 0);
}

/** Every practice mystery, for the tests. */
export const lessonIds = lessons;
