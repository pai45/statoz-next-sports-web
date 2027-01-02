"use client";

import { useEffect, useEffectEvent, useState, type ReactNode } from "react";

import { Glyph } from "@statoz/design-system/web";
import { useFullScreenMoment, usePrefersReducedMotion } from "@/shared/hooks";

import { buzz, useArmed } from "../../shared/stage/effects";
import { Lives } from "../../shared/stage/lives";
import { Cta, Quiet, Say, Ways, type Tone } from "../../shared/stage/stage";
import { maxMistakes, xpPerGroup } from "../constants";
import { alreadyTried, closest, connect, foundAlone, groupOf, isOver, judge, reshuffled, reveal, revealsLeft, type ConnectionGroup, type ConnectionsPuzzle, type Progress } from "../engine/connections";
import { Board, Clubs, nameOf, nearLine } from "./board";
import styles from "./football-connections.module.css";

/** `brief` makes way for the next club's question by itself. */
type Word = { text: string; note?: string; tone?: Tone; brief?: boolean };
/** Four that belong together: the string pulls tight, they line up, and they become one row. */
type Join = { group: ConnectionGroup; step: "tie" | "line-up" };

const stepMs = { tie: 520, "line-up": 440 };
/** The last four have nowhere else to go, so they join by themselves after this. */
const lastFourMs = 1100;
/** How long a found club is cheered before the next one is asked for. */
const briefMs = 1700;
/** The full board stays up this long before the result. */
const lingerMs = 1900;

/** What to do about a wrong four, by how many were right. */
const swap = ["", undefined, "Swap two of them", "Swap one of them"] as const;

/**
 * One puzzle being played. The day's and the practice round's are both this, so
 * what is learnt in practice is exactly what is played.
 */
export function Round({ puzzle, progress, practice = false, onPlay, onSettled, over }: {
  puzzle: ConnectionsPuzzle;
  progress: Progress;
  /** Earns nothing. */
  practice?: boolean;
  onPlay: (move: (now: Progress) => Progress) => void;
  /** It is over, and has been looked at. */
  onSettled: () => void;
  /** Laid over the whole screen: the practice round's coach. */
  over?: (round: { picks: readonly string[]; busy: boolean }) => ReactNode;
}) {
  const reduced = usePrefersReducedMotion();
  const [aim, setAim] = useState<string | null>(null);
  const [picks, setPicks] = useState<readonly string[]>([]);
  const [order, setOrder] = useState<readonly string[]>(puzzle.tiles);
  const [join, setJoin] = useState<Join | null>(null);
  const [landed, setLanded] = useState<string | null>(null);
  const [shake, setShake] = useState(0);
  const [word, setWord] = useState<Word | null>(null);

  const ended = isOver(puzzle, progress);
  // The four on their way to their row are still players on the board.
  const shown: Progress = join ? { ...progress, solved: progress.solved.filter((clubId) => clubId !== join.group.clubId), revealed: progress.revealed.filter((clubId) => clubId !== join.group.clubId) } : progress;
  const found = shown.solved.flatMap((clubId) => puzzle.groups.filter((group) => group.clubId === clubId));
  const left = order.filter((id) => !shown.solved.includes(groupOf(puzzle, id)!.clubId));
  const tiles = join?.step === "line-up" ? [...picks, ...left.filter((id) => !picks.includes(id))] : left;
  const lastFour = !ended && !join && found.length === puzzle.groups.length - 1;
  const busy = join !== null || lastFour || ended;
  const open = puzzle.groups.filter((group) => !shown.solved.includes(group.clubId));
  const asked = join?.group ?? (ended ? undefined : (open.find((group) => group.clubId === aim) ?? open[0]));

  function put(four: readonly string[]) {
    const group = judge(puzzle, four);
    onPlay((now) => connect(puzzle, now, four));
    if (group) {
      buzz("hit");
      setWord(null);
      setJoin({ group, step: "tie" });
      return;
    }
    buzz("miss");
    setShake(shake + 1);
    const out = progress.mistakes + 1 >= maxMistakes;
    setWord({ tone: "miss", text: out ? "Out of lives" : nearLine(puzzle, four, asked?.clubId), note: out ? undefined : swap[closest(puzzle, four).count] });
  }

  /** The club's four step forward by themselves and join. */
  function show(group: ConnectionGroup) {
    onPlay((now) => reveal(puzzle, now, group.clubId));
    setWord(null);
    setLanded(null);
    setPicks(group.playerIds);
    setJoin({ group, step: "tie" });
  }

  function press(id: string) {
    if (busy) return;
    if (!picks.includes(id) && picks.length === 4) {
      setWord({ text: "That’s four already", note: "Tap one to take it off" });
      return;
    }
    setWord(null);
    setLanded(null);
    setPicks(picks.includes(id) ? picks.filter((pick) => pick !== id) : [...picks, id]);
  }

  const step = useEffectEvent(() => {
    if (!join) return;
    if (join.step === "tie" && !reduced) return setJoin({ ...join, step: "line-up" });
    setJoin(null);
    setPicks([]);
    setLanded(join.group.clubId);
    const given = progress.revealed.includes(join.group.clubId);
    const own = foundAlone(progress).length;
    if (progress.solved.length < puzzle.groups.length) setWord({ brief: true, tone: given ? undefined : "hit", text: given ? `${nameOf(join.group)}’s four` : `${nameOf(join.group)}!`, note: practice ? undefined : given ? "No XP for this one" : `+${xpPerGroup} XP` });
    else setWord({ tone: "hit", text: own < puzzle.groups.length ? "All done!" : progress.mistakes === 0 ? "All found, no mistakes!" : "All found!", note: practice || given ? undefined : `+${xpPerGroup} XP` });
  });
  useEffect(() => {
    if (!join) return;
    const id = window.setTimeout(() => step(), stepMs[join.step]);
    return () => window.clearTimeout(id);
  }, [join]);

  useEffect(() => {
    if (!word?.brief) return;
    const id = window.setTimeout(() => setWord(null), briefMs);
    return () => window.clearTimeout(id);
  }, [word]);

  const finish = useEffectEvent(() => {
    setPicks(left);
    put(left);
  });
  useEffect(() => {
    if (!lastFour) return;
    const id = window.setTimeout(() => finish(), lastFourMs);
    return () => window.clearTimeout(id);
  }, [lastFour]);

  const settle = useEffectEvent(onSettled);
  const settling = ended && !join;
  useEffect(() => {
    if (!settling) return;
    const id = window.setTimeout(() => settle(), lingerMs);
    return () => window.clearTimeout(id);
  }, [settling]);

  const tried = picks.length === 4 && alreadyTried(progress, picks);
  return (
    <>
      <p className={styles.lives}>
        <Lives left={maxMistakes - progress.mistakes} of={maxMistakes} />
      </p>
      <Clubs
        puzzle={puzzle}
        progress={shown}
        aim={asked?.clubId}
        onAim={busy ? undefined : (clubId) => {
          setAim(clubId);
          setWord(null);
        }}
      />
      <div className={styles.ask}>
        <Say id={`${progress.guesses.length}-${asked?.clubId}-${word?.text}`} tone={word?.tone} note={word?.note}>
          {word?.text ?? (asked ? `Which four played for ${nameOf(asked)}?` : "")}
        </Say>
      </div>
      <Board
        lines={puzzle.groups.length}
        found={found.map((group) => ({ group, revealed: shown.revealed.includes(group.clubId), fresh: landed === group.clubId }))}
        tiles={tiles}
        picks={picks}
        string={join ? (join.step === "tie" ? "tied" : "cut") : "loose"}
        shake={shake}
        stopped={ended}
        onTile={press}
      />
      <div className={styles.connect} data-gone={busy || undefined} data-connect>
        <Cta title={picks.length < 4 ? `Pick ${4 - picks.length}${picks.length === 0 ? " players" : " more"}` : tried ? "Already tried" : "Connect"} disabled={busy || picks.length < 4 || tried} onPress={() => put(picks)} />
      </div>
      <Ways gone={busy}>
        {picks.length > 0 ? <Quiet onPress={() => { setPicks([]); setWord(null); }}>Clear</Quiet> : <Quiet onPress={() => setOrder(reshuffled(order))}>Shuffle</Quiet>}
        {asked && revealsLeft(progress) > 0 ? <Reveal key={asked.clubId} club={nameOf(asked)} left={revealsLeft(progress)} onReveal={() => show(asked)} /> : null}
      </Ways>
      {ended ? <Hold /> : null}
      {over?.({ picks, busy })}
    </>
  );
}

/** For the club that is lit. Asks once more, because there are only two and it gives up the XP. */
function Reveal({ club, left, onReveal }: { club: string; left: number; onReveal: () => void }) {
  const { armed, press } = useArmed(onReveal);
  return (
    <span className={styles.reveal} data-reveal>
      <Quiet armed={armed} onPress={press}>
        <Glyph name="visibility" size={17} aria-hidden />
        {armed ? "Sure? No XP for it" : `Reveal ${club}`}
        {armed ? null : <small>{left} left</small>}
      </Quiet>
    </span>
  );
}

function Hold() {
  useFullScreenMoment();
  return null;
}
