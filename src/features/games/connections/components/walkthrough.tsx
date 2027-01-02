"use client";

import { useState } from "react";

import { Coach, type Spot } from "../../shared/stage/coach";
import { Cta, Say } from "../../shared/stage/stage";
import { freshProgress, playerName, practicePuzzle, type Progress } from "../engine/connections";
import { Board, Clubs, nameOf } from "./board";
import { Round } from "./round";

const puzzle = practicePuzzle;
const [first] = puzzle.groups;

/**
 * A practice round on the real board: three clubs, famous players. The coach
 * points at the first four, says how to choose a club and how to have one
 * revealed, and lets go. The last four join by themselves.
 */
export function Walkthrough({ doneLabel, onDone, onOver }: { doneLabel: string; onDone: () => void; onOver: () => void }) {
  const [progress, setProgress] = useState<Progress>(freshProgress);
  const [settled, setSettled] = useState(false);
  /** Lines read so far. */
  const [read, setRead] = useState<readonly string[]>([]);
  const won = progress.solved.length === puzzle.groups.length;

  if (settled) {
    return (
      <>
        <Clubs puzzle={puzzle} progress={progress} />
        <Say note={won ? "Every day has four clubs and sixteen players" : "Four misses end a puzzle. You’ll get the next one."}>{won ? "You’ve got it" : "Out of lives"}</Say>
        <Board lines={puzzle.groups.length} found={puzzle.groups.map((group) => ({ group, missed: !progress.solved.includes(group.clubId), revealed: progress.revealed.includes(group.clubId) }))} />
        <Cta title={doneLabel} onPress={onDone} />
      </>
    );
  }

  const spotFor = (picks: readonly string[], busy: boolean): (Spot & { id?: string }) | null => {
    if (busy) return null;
    if (!read.includes("start")) return { id: "start", target: "[data-clubs]", text: "Each club has four players here. Find them", way: "next", below: true };
    if (!progress.solved.includes(first.clubId)) {
      const next = first.playerIds.find((id) => !picks.includes(id));
      if (!next) return { target: "[data-connect]", text: "Four of one club. Connect them", way: "press" };
      const text = picks.length === 0 ? `${playerName(next)} played for ${nameOf(first)}. Tap the name` : `So did ${playerName(next)}`;
      return { target: `[data-player="${next}"]`, text, way: "press", tight: true };
    }
    if (!read.includes("choose")) return { id: "choose", target: "[data-clubs]", text: "Any club next. Tap one to choose it", way: "next", below: true };
    if (!read.includes("reveal")) return { id: "reveal", target: "[data-reveal]", text: "Stuck? Reveal the club’s four. You can do it twice", way: "next" };
    return null;
  };

  return (
    <Round
      puzzle={puzzle}
      progress={progress}
      practice
      onPlay={(move) => setProgress(move)}
      onSettled={() => {
        setSettled(true);
        onOver();
      }}
      over={({ picks, busy }) => {
        const spot = spotFor(picks, busy);
        // Gone when it has nothing to say: even its idle layer takes the presses.
        return spot ? <Coach spot={spot} onNext={() => spot.id && setRead([...read, spot.id])} /> : null;
      }}
    />
  );
}
