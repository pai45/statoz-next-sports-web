import type { WhoAreYaSport } from "../constants";
import { ageOn, clueSpecs, type ClueKey, type ClueSpec, type WhoAthlete } from "./pool";

/**
 * How one guess reads against the mystery player, clue by clue.
 *
 * `hit` is the same, `near` is close (a shared continent, league or part of the
 * team, or a number within range), `miss` is neither. Numbers also say which
 * way the mystery player lies.
 */

export type TileState = "hit" | "near" | "miss";

export type Tile = {
  key: ClueKey;
  label: string;
  value: string;
  state: TileState;
  /** For numbers that are not a match: whether the mystery player's is higher or lower. */
  arrow: "up" | "down" | null;
  /** The arrow in words: "Older", "Lower". */
  hint: string | null;
};

/** A clue's value for a player on a day; age moves with the calendar. */
function valueOf(spec: ClueSpec, athlete: WhoAthlete, dayKey: string): string | number {
  return spec.key === "age" ? ageOn(athlete.born, dayKey) : (athlete.facts[spec.key] ?? "");
}

function display(spec: ClueSpec, value: string | number): string {
  return spec.number?.format && typeof value === "number" ? spec.number.format(value) : String(value);
}

const sharedGroups = (spec: ClueSpec, guess: WhoAthlete, target: WhoAthlete) =>
  (guess.groups[spec.key] ?? []).filter((group) => target.groups[spec.key]?.includes(group));

function compareClue(spec: ClueSpec, guess: WhoAthlete, target: WhoAthlete, dayKey: string): Tile {
  const mine = valueOf(spec, guess, dayKey);
  const theirs = valueOf(spec, target, dayKey);
  const base = { key: spec.key, label: spec.label, value: display(spec, mine), arrow: null, hint: null };
  if (mine === theirs) return { ...base, state: "hit" };
  if (spec.number) {
    const up = Number(theirs) > Number(mine);
    const near = Math.abs(Number(theirs) - Number(mine)) <= spec.number.within;
    return { ...base, state: near ? "near" : "miss", arrow: up ? "up" : "down", hint: up ? spec.number.more : spec.number.less };
  }
  return { ...base, state: sharedGroups(spec, guess, target).length > 0 ? "near" : "miss" };
}

export function compareGuess(sport: WhoAreYaSport, guess: WhoAthlete, target: WhoAthlete, dayKey: string): Tile[] {
  return clueSpecs[sport].map((spec) => compareClue(spec, guess, target, dayKey));
}

/* ---- What the guesses add up to ---------------------------------------------- */

export type Known = {
  key: ClueKey;
  label: string;
  /** What is known so far, null while it is still open. */
  value: string | null;
  /** `hit` once it is certain, `near` while it is only narrowed down. */
  state: "hit" | "near" | null;
};

/** The range a number clue has been narrowed to, both ends included. */
function rangeFor(spec: ClueSpec & { number: NonNullable<ClueSpec["number"]> }, guesses: readonly WhoAthlete[], target: WhoAthlete, dayKey: string): [number, number] {
  const answer = Number(valueOf(spec, target, dayKey));
  const { within } = spec.number;
  let low = -Infinity;
  let high = Infinity;
  for (const guess of guesses) {
    const value = Number(valueOf(spec, guess, dayKey));
    const near = Math.abs(answer - value) <= within;
    if (answer === value) return [value, value];
    if (answer > value) {
      low = Math.max(low, near ? value + 1 : value + within + 1);
      if (near) high = Math.min(high, value + within);
    } else {
      high = Math.min(high, near ? value - 1 : value - within - 1);
      if (near) low = Math.max(low, value - within);
    }
  }
  return [low, high];
}

/**
 * Everything the guesses have given away, added up so the player does not have
 * to: a match is stated, a close call names what is shared, and numbers become
 * a range.
 */
export function knownSoFar(sport: WhoAreYaSport, guesses: readonly WhoAthlete[], target: WhoAthlete, dayKey: string): Known[] {
  return clueSpecs[sport].map((spec) => {
    const base = { key: spec.key, label: spec.label };
    if (spec.number) {
      const [low, high] = rangeFor({ ...spec, number: spec.number }, guesses, target, dayKey);
      if (low === high) return { ...base, value: display(spec, low), state: "hit" };
      if (low === -Infinity && high === Infinity) return { ...base, value: null, state: null };
      const value = low === -Infinity ? `Under ${display(spec, high + 1)}` : high === Infinity ? `${display(spec, low)}+` : `${display(spec, low)}–${display(spec, high)}`;
      return { ...base, value, state: "near" };
    }
    const answer = valueOf(spec, target, dayKey);
    if (guesses.some((guess) => valueOf(spec, guess, dayKey) === answer)) return { ...base, value: display(spec, answer), state: "hit" };
    const shared = [...new Set(guesses.flatMap((guess) => sharedGroups(spec, guess, target)))];
    return shared.length > 0 ? { ...base, value: shared.join(" & "), state: "near" } : { ...base, value: null, state: null };
  });
}

/** The first thing known about the mystery player that a given player does not fit, or null when they could be the answer. */
export function clueRulesOut(sport: WhoAreYaSport, player: WhoAthlete, target: WhoAthlete, guesses: readonly WhoAthlete[], dayKey: string): Known | null {
  const known = knownSoFar(sport, guesses, target, dayKey);
  const broken = clueSpecs[sport].findIndex((spec, index) => {
    if (known[index].state === null) return false;
    const value = valueOf(spec, player, dayKey);
    if (spec.number) {
      const [low, high] = rangeFor({ ...spec, number: spec.number }, guesses, target, dayKey);
      return Number(value) < low || Number(value) > high;
    }
    if (known[index].state === "hit") return value !== valueOf(spec, target, dayKey);
    return guesses.some((guess) => sharedGroups(spec, guess, target).some((group) => !player.groups[spec.key]?.includes(group)));
  });
  return broken < 0 ? null : known[broken];
}

/** Every fact about a player, for the reveal. */
export function factsOf(sport: WhoAreYaSport, athlete: WhoAthlete, dayKey: string): Known[] {
  return knownSoFar(sport, [athlete], athlete, dayKey);
}

/* ---- In words ------------------------------------------------------------------ */

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const joined = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);
const specFor = (sport: WhoAreYaSport, key: ClueKey) => clueSpecs[sport].find((spec) => spec.key === key)!;

/** One line on what a guess gave away, for anyone who cannot read the colours yet. Which way to go on age is left out once the age is certain. */
export function sentenceFor(sport: WhoAreYaSport, tiles: readonly Tile[], known: readonly Known[] = []): string {
  const hits = tiles.filter((tile) => tile.state === "hit").map((tile) => specFor(sport, tile.key).noun);
  // A shared continent or league says more than a number that happens to be close.
  const near = tiles.find((tile) => tile.state === "near" && !tile.hint) ?? tiles.find((tile) => tile.state === "near");
  const close = near ? specFor(sport, near.key) : null;
  const found =
    hits.length > 0 ? `Same ${joined(hits)}.` : !close ? "No match there." : close.number ? `Close on ${close.noun}.` : `${capital(close.close!.replace(/^(the|an?) /, ""))}.`;
  const certain = known.some((clue) => clue.key === "age" && clue.state === "hit");
  const hint = certain ? null : tiles.find((tile) => tile.key === "age")?.hint;
  return hint ? `${found} Look for someone ${hint.toLowerCase()}.` : found;
}

/** One emoji per clue, for the share line. */
export function tileEmoji(state: TileState): string {
  return state === "hit" ? "🟩" : state === "near" ? "🟨" : "⬛";
}
