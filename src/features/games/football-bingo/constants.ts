/**
 * Football Bingo's fixed numbers — the web port of the `kFootballBingo*`
 * constants in `models/football_bingo.dart`.
 */

/** Three by three: nine cells, three club axes each way. */
export const gridSize = 3;

/** Every daily grid opens with five lifelines. */
export const startingLifelines = 5;

/** What one more lifeline costs, in Oz Coins. */
export const lifelineCost = 25;

/** Authored days in a season. Day 201 starts the order again. */
export const campaignLength = 200;

/**
 * Bumped when the authored grids change in a way that invalidates saved
 * solutions. A stored archive on an older version starts a clean season rather
 * than attaching old answers to new data.
 */
export const contentVersion = 3;

/* ---- Presentation --------------------------------------------------------- */

/** The placed tile's lock-in animation. */
export const placementLockMs = 220;
