"use client";

import { useEffect, useMemo, useState } from "react";

import { SyncAltIcon } from "@statoz/design-system/web";
import { Button } from "@/design-system/components/actions/button/button";
import type { Sport } from "@/domain/sports";
import { DuelRow } from "@/features/duels/components/duel-row";
import { usePrefersReducedMotion } from "@/shared/hooks";

import { DailyFrame, DailyIntro, DailyNotice, DailyResult, DailyStats } from "../../daily/components/daily-kit";
import { dailyNumberFor, todayKey } from "../../daily/day";
import { seededRandom } from "../../daily/seeded";
import { RoundMetric } from "../../quiz/components/quiz-round";
import round from "../../quiz/components/quiz-round.module.css";
import { levelEmoji, maxMistakes } from "../constants";
import { dailyConnections, groupOf, judge, playerName, type ConnectionGroup, type ConnectionsPuzzle } from "../engine/connections";
import {
  connectionsDayFor,
  connectionsXp,
  isConnectionsDone,
  submitConnectionsGuess,
  useConnectionsRecord,
  type ConnectionsDay,
} from "../state/connections-store";
import styles from "./football-connections.module.css";

/**
 * Football Connections: sixteen players, four hidden clubs. Pick four who
 * played for the same club; four wrong guesses end the day.
 *
 * A wrong four stays selected and shakes, so it can be adjusted rather than
 * rebuilt; a right four leaves the board as its club's coloured bar.
 */

const sport: Sport = "football";
const title = "Connections";

type Message = { kind: "correct" | "away" | "wrong" | "repeat"; text: string };

function usePuzzle(dayKey: string, guesses: string[][] | undefined): ConnectionsPuzzle | null {
  return useMemo(() => dailyConnections(dayKey, guesses), [dayKey, guesses]);
}

export function FootballConnections() {
  const record = useConnectionsRecord();
  const reduced = usePrefersReducedMotion();
  const [dayKey] = useState(() => todayKey());
  const day = connectionsDayFor(record, dayKey);
  const puzzle = usePuzzle(dayKey, day?.guesses);
  const [started, setStarted] = useState(false);
  const [picks, setPicks] = useState<string[]>([]);
  const [order, setOrder] = useState<string[] | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  // Bumped on each wrong guess so the same four can shake again.
  const [shake, setShake] = useState(0);
  // The board stays up after the last guess so its bar lands before the result.
  const [lingering, setLingering] = useState(false);

  useEffect(() => {
    if (!lingering) return;
    const id = window.setTimeout(() => setLingering(false), reduced ? 400 : 1400);
    return () => window.clearTimeout(id);
  }, [lingering, reduced]);

  if (!puzzle) {
    return (
      <DailyFrame sport={sport} room="connections" title={title} dayKey={dayKey}>
        <DailyNotice sport={sport}>No puzzle today.</DailyNotice>
      </DailyFrame>
    );
  }

  const done = isConnectionsDone(day);

  if (done && day && !lingering) return <Result dayKey={dayKey} puzzle={puzzle} day={day} />;

  if (!day && !started) {
    return (
      <DailyFrame sport={sport} room="connections" title={title} dayKey={dayKey}>
        <DailyIntro
          game="football-connections"
          heading="Find the four clubs"
          rule="Sixteen players, four hidden clubs. Pick four who played for the same one."
          facts={[
            { label: "Groups", value: 4 },
            { label: "Mistakes", value: maxMistakes },
            { label: "Entry", value: "Free" },
          ]}
          startLabel="Start puzzle"
          onStart={() => setStarted(true)}
        />
      </DailyFrame>
    );
  }

  const solved = (day?.solved ?? []).map((clubId) => puzzle.groups.find((group) => group.clubId === clubId)).filter((group): group is ConnectionGroup => Boolean(group));
  const mistakes = day?.mistakes ?? 0;
  const solvedIds = new Set(solved.flatMap((group) => group.playerIds));
  const remaining = (order ?? puzzle.tiles).filter((id) => !solvedIds.has(id));
  // When the day is lost, reveal the groups left unfound.
  const revealed = done ? puzzle.groups.filter((group) => !solved.includes(group)) : [];

  function toggle(id: string) {
    setMessage(null);
    setPicks((current) => (current.includes(id) ? current.filter((pick) => pick !== id) : current.length < 4 ? [...current, id] : current));
  }

  function submit() {
    if (!puzzle || picks.length !== 4) return;
    const already = day?.guesses.some((guess) => guess.length === 4 && guess.every((id) => picks.includes(id)));
    if (already) {
      setMessage({ kind: "repeat", text: "Already tried that four" });
      setShake((value) => value + 1);
      return;
    }
    const { group, bestOverlap } = judge(puzzle, picks);
    submitConnectionsGuess(dayKey, picks, group?.clubId ?? null);
    const finished = group ? (day?.solved.length ?? 0) + 1 === puzzle.groups.length : mistakes + 1 >= maxMistakes;
    if (finished) setLingering(true);
    if (group) {
      setMessage({ kind: "correct", text: `Played for ${group.label}` });
      setPicks([]);
    } else {
      setMessage(bestOverlap === 3 ? { kind: "away", text: "One away" } : { kind: "wrong", text: "Not a group" });
      setShake((value) => value + 1);
    }
  }

  return (
    <DailyFrame sport={sport} room="connections" title={title} dayKey={dayKey} live>
      <div className={styles.board}>
        {solved.length + revealed.length > 0 ? (
          <ol className={styles.groups} aria-label="Groups found">
            {[...solved, ...revealed].map((group) => (
              <GroupBar key={group.clubId} group={group} missed={revealed.includes(group)} />
            ))}
          </ol>
        ) : null}

        {!done ? (
          <ul className={styles.grid} aria-label="Players">
            {remaining.map((id) => {
              const picked = picks.includes(id);
              return (
                <li key={id}>
                  <button
                    // Re-keyed on a miss so the shake replays for the same four.
                    key={picked ? `${id}-${shake}` : id}
                    type="button"
                    className={styles.tile}
                    aria-pressed={picked}
                    data-shake={picked && shake > 0 && message !== null && message.kind !== "correct" ? true : undefined}
                    disabled={!picked && picks.length === 4}
                    onClick={() => toggle(id)}
                  >
                    {playerName(id)}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}

        <div className={styles.dock}>
          <div className={styles.status} role="status" aria-atomic="true">
            {message ? (
              <p className={styles.message} data-kind={message.kind}>
                {message.text}
              </p>
            ) : null}
          </div>
          <div className={styles.mistakes} role="img" aria-label={`${maxMistakes - mistakes} of ${maxMistakes} mistakes left`}>
            <span aria-hidden>Mistakes</span>
            {Array.from({ length: maxMistakes }, (_, index) => (
              <i key={index} aria-hidden data-spent={index >= maxMistakes - mistakes || undefined} />
            ))}
          </div>
          {!done ? (
            <div className={styles.actions}>
              <button type="button" className={styles.iconAction} aria-label="Shuffle players" title="Shuffle" onClick={() => setOrder(reshuffle(remaining))}>
                <SyncAltIcon size={20} aria-hidden />
              </button>
              <button type="button" className={styles.textAction} disabled={picks.length === 0} onClick={() => { setPicks([]); setMessage(null); }}>
                Deselect
              </button>
              <Button accent="var(--arena-accent)" disabled={picks.length !== 4} onClick={submit}>
                Submit
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </DailyFrame>
  );
}

function reshuffle(ids: string[]): string[] {
  const random = seededRandom(`${Date.now()}`);
  const out = [...ids];
  for (let index = out.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [out[index], out[swap]] = [out[swap], out[index]];
  }
  return out;
}

function GroupBar({ group, missed }: { group: ConnectionGroup; missed: boolean }) {
  return (
    <li className={styles.group} data-level={group.level} data-missed={missed || undefined}>
      <strong>{group.label}</strong>
      <span>{group.playerIds.map(playerName).join(" · ")}</span>
    </li>
  );
}

function Result({ dayKey, puzzle, day }: { dayKey: string; puzzle: ConnectionsPuzzle; day: ConnectionsDay }) {
  const won = day.solved.length === puzzle.groups.length;
  const perfect = won && day.mistakes === 0;
  const rows = day.guesses.map((guess) => guess.map((id) => levelEmoji[groupOf(puzzle, id)?.level ?? 0]).join(""));
  const shareText = [`StatOz Connections ⚽ #${dailyNumberFor(dayKey)} ${won ? `${day.mistakes} mistake${day.mistakes === 1 ? "" : "s"}` : "X"}`, ...rows].join("\n");
  const ordered = [...puzzle.groups].sort((a, b) => a.level - b.level);

  return (
    <DailyFrame sport={sport} room="connections" title={title} dayKey={dayKey}>
      <DailyResult
        sport={sport}
        heading={perfect ? "Perfect" : won ? "All four found" : "Out of mistakes"}
        nextLabel="Next puzzle in"
        shareText={shareText}
        actions={<DuelRow game="football-connections" />}
        score={
          <div className={round.scoreCard} data-perfect={perfect}>
            <p className={round.scoreCaption}>Today’s clubs</p>
            <ol className={styles.groups}>
              {ordered.map((group) => (
                <GroupBar key={group.clubId} group={group} missed={!day.solved.includes(group.clubId)} />
              ))}
            </ol>
            <div className={styles.recap} aria-label="Your guesses">
              {day.guesses.map((guess, index) => (
                <span key={index} role="img" aria-label={`Guess ${index + 1}`}>
                  {guess.map((id, tile) => (
                    <i key={tile} data-level={groupOf(puzzle, id)?.level ?? 0} />
                  ))}
                </span>
              ))}
            </div>
            <DailyStats>
              <RoundMetric label="Mistakes">{day.mistakes}</RoundMetric>
              <RoundMetric label="XP earned" tone="gold">
                +{connectionsXp(day)}
              </RoundMetric>
            </DailyStats>
          </div>
        }
      />
    </DailyFrame>
  );
}
