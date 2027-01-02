"use client";

import { useState } from "react";

import { Career } from "../../shared/stage/career";
import { After } from "../../shared/stage/after";
import { Lives } from "../../shared/stage/lives";
import { Confetti, Earned, Plate, Score, Trail, type TrailCoin } from "../../shared/stage/stage";
import { dailyNumberFor } from "../../daily/day";
import type { GameId } from "../../types";
import { levelEmoji, maxMistakes } from "../constants";
import { foundAlone, groupOf, judge, playerName, type ConnectionsPuzzle } from "../engine/connections";
import { connectionsXp, type ConnectionsDay } from "../state/connections-store";
import { Board, nameOf, nearLine } from "./board";
import styles from "./football-connections.module.css";

/** A finished day: the score, and the board to look back over. A name opens the player's clubs, a coin one of your fours. */
export function Result({ game, dayKey, puzzle, day, fresh }: { game: GameId; dayKey: string; puzzle: ConnectionsPuzzle; day: ConnectionsDay; fresh: boolean }) {
  const [looked, setLooked] = useState<string | null>(null);
  const [recall, setRecall] = useState<number | null>(null);
  const total = puzzle.groups.length;
  const won = day.solved.length === total;
  const found = foundAlone(day).length;
  const lives = maxMistakes - day.mistakes;
  const guess = recall === null ? null : day.guesses[recall];
  const right = guess ? judge(puzzle, guess) : null;
  // Yours first, in the order you found them.
  const rows = [...day.solved.flatMap((clubId) => puzzle.groups.filter((group) => group.clubId === clubId)), ...puzzle.groups.filter((group) => !day.solved.includes(group.clubId))];

  const coins = day.guesses.map((four, index): TrailCoin => {
    const right = judge(puzzle, four) !== null;
    return { state: right ? "hit" : "miss", label: `Guess ${index + 1}, ${four.map(playerName).join(", ")}, ${right ? "right" : "wrong"}`, onPress: () => { setRecall(index); setLooked(null); } };
  });
  const squares = day.guesses.map((four) => four.map((id) => levelEmoji[groupOf(puzzle, id)?.level ?? 0]).join("")).join("\n");

  return (
    <>
      <Plate compact gold={found === total && day.mistakes === 0}>
        {/* The score holds its place under what is being looked at, so the cards below stay still. */}
        <div className={styles.told}>
          <div data-gone={looked !== null || guess !== null || undefined}>
            <Score value={found} of={total} label={`${found} of ${total} clubs found${day.revealed.length > 0 ? `, ${day.revealed.length} revealed` : ""}`} />
            {won ? <Lives left={lives} of={maxMistakes} /> : null}
            <Earned xp={connectionsXp(day)} fresh={fresh} />
          </div>
          {looked ? (
            <span><Career playerId={looked} clubs={[groupOf(puzzle, looked)!.clubId]} large /></span>
          ) : guess ? (
            <p className={styles.recalled} role="status">
              <small>{`Guess ${recall! + 1}`}</small>
              {right ? `All four played for ${nameOf(right)}` : nearLine(puzzle, guess)}
            </p>
          ) : null}
        </div>
      </Plate>
      <Board
        lines={total}
        found={rows.map((group) => ({ group, missed: !day.solved.includes(group.clubId), revealed: day.revealed.includes(group.clubId) }))}
        looked={looked}
        marked={guess}
        onName={(id) => {
          setRecall(null);
          setLooked(looked === id ? null : id);
        }}
      />
      <After sport="football" game={game} again="Next puzzle in" share={`StatOz Connections ⚽ #${dailyNumberFor(dayKey)} ${found}/${total}${day.revealed.length > 0 ? ` · 👀 ${day.revealed.length} revealed` : ""}${won ? ` · ❤️ ${lives} left` : ""}\n${squares}`} />
      <Trail label="Your guesses" coins={[...coins, { state: "goal", label: "Your result", onPress: () => { setRecall(null); setLooked(null); } }]} reach={coins.length} shown={looked ? null : (recall ?? coins.length)} />
      {fresh && won ? <Confetti /> : null}
    </>
  );
}
