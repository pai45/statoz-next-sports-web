"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { Glyph, StarIcon } from "@statoz/design-system/web";
import type { PlayerCard } from "@/domain/cards";
import { useAuthSession, useRequireAuth } from "@/features/auth";
import { useEconomy } from "@/features/economy";
import { publicAsset } from "@/shared/config";
import { useFullScreenMoment, usePrefersReducedMotion } from "@/shared/hooks";

import { After } from "../../shared/stage/after";
import { buzz, useArmed } from "../../shared/stage/effects";
import { Search } from "../../shared/stage/search";
import { Burst, Confetti, Cta, Earned, Oz, Plate, Quiet, Say, Trail, Ways, type Tone, type TrailCoin } from "../../shared/stage/stage";
import type { GameId } from "../../types";
import { poolFor, portraitPath } from "../../who-are-ya/engine/pool";
import { extraAttemptCost, hintCost, maxAttempts } from "../constants";
import { effectiveWon } from "../engine/archive";
import { clueLine, type HungClue } from "../engine/clue-line";
import type { GuessPlayerSport } from "../engine/deck";
import { buildShareText } from "../engine/share";
import type { GuessPlayerDayRecord, GuessPlayerHintType, GuessPlayerPuzzle } from "../types";
import styles from "./guess-player.module.css";

/** A guess stands in the mystery's place this long before the verdict. */
const checkMs = 800;
/** A phone's keyboard has to leave first. */
const keyboardMs = 320;
/** The answer is looked at before the result. */
const lingerMs = 2100;

/** Their pictures do not look like them, so they are left out rather than shown as the answer. As in Who Are Ya. */
const wrongLikeness = new Set(["gsw-stephen-curry", "lal-luka-doncic"]);

/** The portrait is worked out, blurred, from this clue on. */
const blurFrom = 5;

export function GuessDay({ sport, game, record, puzzle, target, players, today, streak, playing, fresh, onGuess, onGiveUp, onHint, onExtraGuess, onSettled, children }: {
  sport: GuessPlayerSport;
  game: GameId;
  record: GuessPlayerDayRecord;
  puzzle: GuessPlayerPuzzle;
  target: PlayerCard | null;
  players: readonly PlayerCard[];
  today: boolean;
  streak: number;
  playing: boolean;
  /** Finished on this visit, so the result celebrates. */
  fresh: boolean;
  /** Right, wrong, or null when it was not taken. */
  onGuess: (id: string) => boolean | null;
  onGiveUp: () => void;
  onHint: (type: GuessPlayerHintType) => boolean;
  onExtraGuess: () => boolean;
  onSettled: () => void;
  /** The way to past days. */
  children: ReactNode;
}) {
  const { coins } = useEconomy();
  const requireAuth = useRequireAuth();
  const guest = useAuthSession().status === "guest";
  const reduced = usePrefersReducedMotion();
  const [checking, setChecking] = useState<{ id: string; right: boolean; clues: number; left: number; wait: number } | null>(null);
  const [word, setWord] = useState<{ text: string; note?: string; tone?: Tone } | null>(null);
  /** A guess being looked back at, once it is over. */
  const [recall, setRecall] = useState<number | null>(null);
  const quit = useArmed(onGiveUp);

  const clues = useMemo(() => clueLine(sport, puzzle, target), [sport, puzzle, target]);
  const faces = useMemo(() => new Map(poolFor(sport).filter((athlete) => !wrongLikeness.has(athlete.id)).map((athlete) => [athlete.id, { thumb: portraitPath(sport, athlete, "thumbs"), photo: portraitPath(sport, athlete, "photos") }])), [sport]);
  const nameOf = (id: string) => players.find((player) => player.id === id)?.name ?? id;
  const search = useMemo(
    () =>
      // The best known first, so a few letters find the one most people mean.
      [...players].sort((a, b) => b.rating - a.rating).map(({ id, name }) => {
        const thumb = faces.get(id)?.thumb;
        return { id, name, thumb: thumb ? publicAsset(thumb) : null };
      }),
    [players, faces],
  );

  const guesses = record.guessedPlayerIds;
  const won = effectiveWon(record);
  const over = record.status !== "inProgress";
  const finishing = playing && over && checking === null;
  const open = checking ? checking.clues : over && !playing ? 6 : finishing ? 6 : record.revealedClueCount;
  const left = record.attemptsRemaining;
  /** Nothing on the screen may give the verdict away before it falls. */
  const done = over && checking === null;

  useEffect(() => {
    if (!checking) return;
    const id = window.setTimeout(() => {
      buzz(checking.right ? "hit" : "miss");
      setChecking(null);
    }, checking.wait);
    return () => window.clearTimeout(id);
  }, [checking]);

  const settled = useRef(onSettled);
  useEffect(() => {
    settled.current = onSettled;
  });
  useEffect(() => {
    if (!finishing) return;
    const id = window.setTimeout(() => settled.current(), reduced ? 1300 : lingerMs);
    return () => window.clearTimeout(id);
  }, [finishing, reduced]);

  function guess(id: string) {
    if (checking || over) return;
    const before = record.revealedClueCount;
    const right = onGuess(id);
    if (right === null) return;
    setChecking({ id, right, clues: before, left, wait: (reduced ? 350 : checkMs) + (window.matchMedia("(pointer: coarse)").matches ? keyboardMs : 0) });
    const after = left - 1;
    setWord(right ? { text: guesses.length === 0 ? "First guess!" : `Solved in ${guesses.length + 1}!`, tone: "hit" } : { text: `Not ${nameOf(id)}`, note: after === 0 ? "Out of guesses" : `${after} ${after === 1 ? "guess" : "guesses"} left`, tone: "miss" });
  }

  const goal: TrailCoin = { state: playing ? "open" : "goal", label: "Your result", face: playing ? <StarIcon size={16} aria-hidden /> : undefined, onPress: playing ? undefined : () => setRecall(null) };
  const slots = Math.max(maxAttempts, guesses.length + (playing && left > 0 && !over ? 1 : 0));
  const trail = Array.from({ length: slots }, (_, index): TrailCoin => {
    const id = guesses[index];
    if (id === undefined) return { state: playing && !over && !checking && index === guesses.length && left > 0 ? "now" : "open", label: `Guess ${index + 1}` };
    const thumb = faces.get(id)?.thumb;
    // eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized webp portraits
    const face = thumb ? <img src={publicAsset(thumb)} alt="" draggable={false} /> : undefined;
    if (checking?.id === id) return { state: "now", label: `Guess ${index + 1}, ${nameOf(id)}`, face };
    const right = won && index === guesses.length - 1;
    return { state: right ? "hit" : "miss", label: `Guess ${index + 1}, ${nameOf(id)}, ${right ? "right" : "wrong"}`, face, onPress: playing ? undefined : () => setRecall(index) };
  });

  // Only mystery players have the large picture; a guess is up for a moment and the small one does.
  const photoOf = (id: string | undefined) => (id ? (id === target?.id ? faces.get(id)?.photo : faces.get(id)?.thumb) : undefined);
  const recalled = recall === null ? undefined : guesses[recall];
  const card = (
    <Mystery
      photo={photoOf(checking?.id ?? recalled ?? (finishing || !playing || open >= blurFrom ? target?.id : undefined))}
      look={checking ? "trying" : recalled && recalled !== target?.id ? "wrong" : finishing || !playing ? (won ? "right" : "told") : open >= blurFrom && photoOf(target?.id) ? "blurred" : "hidden"}
      misses={playing && !checking && !over ? guesses.length : 0}
      name={checking ? nameOf(checking.id) : recalled ? nameOf(recalled) : finishing || !playing ? target?.name : undefined}
    />
  );

  if (playing) {
    return (
      <>
        <div className={styles.scene} data-left>
          {card}
          <Pennants clues={clues} open={open} />
        </div>
        <Say id={`${guesses.length}-${checking !== null}-${word?.text}-${over}`} tone={checking ? undefined : over && !won ? undefined : word?.tone} note={checking || over ? undefined : (word ? word.note : "Every miss opens another clue")}>
          {checking ? `${nameOf(checking.id)}?` : over && !won ? `It was ${target?.name ?? record.targetPlayerName}` : (word?.text ?? "Who is this?")}
        </Say>
        <div className={styles.hints} data-away data-gone={done || undefined}>
          {(["position", "affiliation"] as const).map((type) => (
            <Hint
              key={type}
              label={type === "position" ? (sport === "cricket" ? "Role" : "Position") : sport === "football" ? "Country" : "Team"}
              value={record.revealedHintTypes.includes(type) ? hintValue(sport, type, target) : null}
              allowed={() => requireAuth({ intent: "use a hint" })}
              onBuy={() => {
                if (coins < hintCost) return setWord({ text: "Not enough Oz", note: `A hint costs ${hintCost} and you have ${coins}` });
                if (!onHint(type)) setWord({ text: "That didn’t go through. Try again.", tone: "miss" });
              }}
            />
          ))}
        </div>
        {left > 0 || checking || over ? (
          <Search players={search} excluded={new Set(guesses)} excludedLabel="Guessed" limit={30} gone={done} label="Guess the player" placeholder={`Guess for ${20 + (checking?.left ?? left) * 5} XP`} openPlaceholder="Type a name" noMatchText="Not in this game. Try another player." onPick={(player) => guess(player.id)} />
        ) : (
          <Cta
            title="One more guess"
            disabled={!guest && coins < extraAttemptCost}
            note={
              <span className={styles.price}>
                <Oz amount={extraAttemptCost} />{guest ? null : <> of your <Oz amount={coins} /></>}
              </span>
            }
            onPress={() => requireAuth({ intent: "guess once more" }) && setWord(onExtraGuess() ? { text: "One more guess", tone: "hit" } : { text: "That didn’t go through. Try again.", tone: "miss" })}
          />
        )}
        <Ways gone={done}>
          <Quiet armed={quit.armed} onPress={quit.press}>
            {quit.armed ? "Give up on this player?" : "Show the answer"}
          </Quiet>
        </Ways>
        <Trail label={`Guesses, ${guesses.length} of ${slots} used`} coins={[...trail, goal]} reach={Math.min(guesses.length - (checking ? 1 : 0), slots - 1)} wait={finishing ? lingerMs : null} />
        {checking || finishing ? <Hold /> : null}
      </>
    );
  }

  return (
    <>
      <div className={styles.scene} data-left data-over>
        {card}
        <Plate compact gold={won && recalled === undefined}>
          <h2 className={styles.name}>{recalled ? nameOf(recalled) : (target?.name ?? record.targetPlayerName)}</h2>
          {recalled ? (
            <p className={styles.facts}>{`Guess ${recall! + 1}`}</p>
          ) : (
            <p className={styles.facts}>
              <span>{won ? (guesses.length === 1 ? "First guess" : `Solved in ${guesses.length}`) : "Not solved"}</span>
              {won && record.xpEarned > 0 ? <Earned xp={record.xpEarned} fresh={fresh} /> : null}
              {won && streak > 1 ? <span>{streak} in a row</span> : null}
            </p>
          )}
        </Plate>
        <Pennants clues={clues} open={6} />
      </div>
      {today ? (
        <After sport={sport} game={game} again="Next player in" share={buildShareText(record, puzzle)}>
          {children}
        </After>
      ) : (
        <Ways>{children}</Ways>
      )}
      {guesses.length > 0 ? <Trail label="Your guesses" coins={[...trail, goal]} reach={won ? slots : guesses.length - 1} shown={recall ?? slots} /> : null}
      {fresh && won ? <Confetti /> : null}
    </>
  );
}

/** In the words Who Are Ya uses for a position, and the card's own for the rest. */
function hintValue(sport: GuessPlayerSport, type: GuessPlayerHintType, player: PlayerCard | null): string {
  if (player === null) return "Unknown";
  if (type === "affiliation") return player.country;
  return String(poolFor(sport).find((athlete) => athlete.id === player.id)?.facts.position ?? player.position);
}

function Hold() {
  useFullScreenMoment();
  return null;
}

/** The figure in the tunnel. A guess stands in its place while it is checked, and the player steps out of it at the end. */
function Mystery({ photo, look, misses, name }: { photo?: string; look: "hidden" | "blurred" | "trying" | "wrong" | "right" | "told"; misses: number; name?: string }) {
  const shown = photo && look !== "hidden";
  return (
    <div className={styles.mystery} data-board data-look={look}>
      <div key={`${look}-${photo ?? ""}-${misses}`} className={styles.card} data-shake={misses > 0 || undefined}>
        {shown ? (
          // eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized webp portraits
          <img src={publicAsset(photo)} alt={look === "blurred" ? "The mystery player, blurred" : ""} draggable={false} />
        ) : (
          <svg viewBox="0 0 100 118" aria-hidden>
            <path d="M50 16c-12 0-19 9-18 22 .8 11 5 18 9 22v9c-3 6-12 8-22 12C8 86 4 96 3 118h94c-1-22-5-32-16-37-10-4-19-6-22-12v-9c4-4 8.2-11 9-22 1-13-6-22-18-22Z" />
            <text x="50" y="107" textAnchor="middle">{name ? name[0] : "?"}</text>
          </svg>
        )}
      </div>
      {look === "right" ? <Burst /> : null}
    </div>
  );
}

/** The career as pennants on a line. The ones still to come say only what they are about. */
function Pennants({ clues, open }: { clues: readonly HungClue[]; open: number }) {
  return (
    <ol className={styles.line} aria-label={`Clues, ${open} of ${clues.length} open`}>
      {clues.map((clue, index) => (
        <li key={index} data-shown={index < open || undefined} data-kind={clue.kind} style={{ "--i": index } as CSSProperties}>
          <div key={String(index < open)} className={styles.pennant}>
            {index >= open ? (
              <>
                <b aria-hidden>?</b>
                <small>{clue.topic}</small>
              </>
            ) : clue.kind === "fact" ? (
              <>
                <strong>{clue.value}</strong>
                <small>{clue.topic}</small>
              </>
            ) : (
              <>
                {clue.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element -- static export, small local crests
                  <img src={publicAsset(clue.logo)} alt="" width={64} height={64} draggable={false} />
                ) : null}
                <span style={{ "--longest": Math.max(...clue.name.split(/[\s-]/).map((part) => part.length)) } as CSSProperties}>{clue.name}</span>
                <small>{clue.years}</small>
              </>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** A hint that is for sale: one press shows the price as a question, the next pays it. A guest is asked to log in first. */
function Hint({ label, value, allowed, onBuy }: { label: string; value: string | null; allowed: () => boolean; onBuy: () => void }) {
  const { armed, press } = useArmed(onBuy);
  return value === null ? (
    <button type="button" className={styles.hint} data-armed={armed || undefined} onClick={() => allowed() && press()}>
      <span>{armed ? "Buy it?" : label}</span>
      <Oz amount={hintCost} />
    </button>
  ) : (
    <p className={styles.hint} data-told>
      <Glyph name="visibility" size={15} aria-hidden />
      <span className="sr-only">{label}: </span>
      <span>{value}</span>
    </p>
  );
}
