import { poolFor } from "../../who-are-ya/engine/pool";
import { basketballGuessTimelines, cricketGuessTimelines, footballGuessTimelines } from "../data/timelines";
import type { GuessPlayerPuzzle } from "../types";
import type { GuessPlayerSport } from "./deck";

/**
 * The six clues as they are hung up: every club of the career, and where a
 * career has fewer than six, true facts in the places left over, the most
 * telling one last. The puzzle itself still says "no more moves" there; this
 * only decides what is shown, so the deck, the schedule and saved days are as
 * they were.
 *
 * Position, nationality and team are never among them, since those are the
 * hints that are for sale.
 */
export type HungClue =
  | { kind: "club"; topic: string; name: string; years: string; logo: string | null }
  | { kind: "fact"; topic: string; value: string };

const timelines = { football: footballGuessTimelines, cricket: cricketGuessTimelines, basketball: basketballGuessTimelines };

/** The words of a name, without "Jr." and the like. "MS Dhoni" already starts with two initials. */
const nameParts = (name: string) => name.split(/\s+/).filter((word) => !/^(jr|sr|ii|iii|iv)\.?$/i.test(word));
const initials = (parts: readonly string[]) => parts.flatMap((word) => word.split("-")).flatMap((word) => (/^\p{Lu}{2}$/u.test(word) ? [...word] : [word[0].toUpperCase()])).map((letter) => `${letter}.`).join(" ");
/** As in a crossword: "3, 8 letters". */
const lengths = (parts: readonly string[]) => `${parts.flatMap((word) => word.split("-")).map((word) => word.replace(/[^\p{L}]/gu, "").length).join(", ")} letters`;
const feet = (inches: number) => `${Math.floor(inches / 12)}'${inches % 12}"`;

/** Facts to fall back on, weakest first. */
export function factsFor(sport: GuessPlayerSport, player: { id: string; name: string; rating: number }): { topic: string; value: string }[] {
  const athlete = poolFor(sport).find((one) => one.id === player.id);
  const parts = nameParts(player.name);
  const known = athlete?.facts ?? {};
  const facts: ({ topic: string; value: string } | null)[] = [
    { topic: "Card rating", value: String(player.rating) },
    athlete?.born ? { topic: "Born", value: athlete.born.slice(0, 4) } : null,
    sport === "cricket" && known.bats ? { topic: "Bats", value: `${known.bats}-handed` } : null,
    sport === "cricket" && known.country ? { topic: "Country", value: String(known.country) } : null,
    sport === "basketball" && known.height ? { topic: "Height", value: feet(Number(known.height)) } : null,
    known.number === undefined || known.number === "" ? null : { topic: "Shirt", value: `No. ${known.number}` },
    { topic: parts.length > 1 ? "Surname" : "Name", value: lengths(parts.length > 1 ? parts.slice(1) : parts) },
    { topic: parts.length > 1 ? "Initials" : "Starts with", value: initials(parts) },
  ];
  return facts.filter((fact) => fact !== null);
}

export function clueLine(sport: GuessPlayerSport, puzzle: GuessPlayerPuzzle, player: { id: string; name: string; rating: number } | null): HungClue[] {
  const written = new Map(timelines[sport].find((line) => line.playerName === player?.name)?.career.map((spell) => [spell.clubName.toUpperCase(), spell.clubName]));
  const gaps = puzzle.clues.filter((clue) => clue.year === null).length;
  const facts = player ? factsFor(sport, player).slice(-gaps) : [];
  let used = 0;
  return puzzle.clues.map((clue): HungClue => {
    if (clue.year === null) return { kind: "fact", ...(facts[used++] ?? { topic: "Clubs", value: "No more" }) };
    const end = clue.endYear === null ? "" : clue.endYear === clue.year ? null : String(clue.endYear).slice(Math.floor(clue.endYear / 100) === Math.floor(clue.year / 100) ? 2 : 0);
    return { kind: "club", topic: String(clue.year), name: written.get(clue.value) ?? clue.value, years: end === null ? String(clue.year) : `${clue.year}–${end}`, logo: clue.logo };
  });
}
