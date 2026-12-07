"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";

import { LightbulbIcon, Monogram } from "@statoz/design-system/web";
import type { Sport } from "@/domain/sports";
import { portraitForCard } from "@/features/packs/data/portraits";
import { publicAsset } from "@/shared/config";
import { usePrefersReducedMotion } from "@/shared/hooks";
import { sportForGame } from "@/mocks/games";

import type { GameLauncherProps } from "../../components/game-launcher";
import { DailyFrame, DailyIntro, DailyNotice, DailyResult, DailyStats } from "../../daily/components/daily-kit";
import { dailyNumberFor, todayKey } from "../../daily/day";
import { sportEmojiFor, sportNames } from "../../daily/share";
import { ArenaDialog } from "../../quiz/components/arena-shell";
import { RoundMetric } from "../../quiz/components/quiz-round";
import round from "../../quiz/components/quiz-round.module.css";
import { PlayerCombobox } from "../../shared/components/player-combobox";
import { compareGuess, tileEmoji, type Tile } from "../engine/compare";
import { maxGuesses, mysteryFor, whoAreYaXp } from "../engine/daily";
import { attributeSpecs, isWhoAreYaSport, poolFor, type WhoAreYaSport, type WhoAthlete } from "../engine/pool";
import { submitWhoAreYaGuess, useWhoAreYaRecord, whoAreYaDayFor } from "../state/who-are-ya-store";
import styles from "./who-are-ya.module.css";

/**
 * Who Are Ya: name today's mystery player in eight guesses. Every guess is a
 * player, and each comes back as a row of clue tiles saying how close it was:
 * green is a match, gold is close, and numbers point up or down.
 *
 * The colours explain themselves after a guess or two, so the key to them sits
 * behind a help button rather than on the board.
 */

const title = "Who Are Ya?";

export function WhoAreYa({ game }: GameLauncherProps) {
  const sport = sportForGame(game);
  if (!isWhoAreYaSport(sport)) return <Unsupported sport={sport} />;
  return <WhoAreYaDay game={game} sport={sport} />;
}

function Unsupported({ sport }: { sport: Sport }) {
  return (
    <DailyFrame sport={sport} title={title} dayKey={null}>
      <DailyNotice sport={sport}>Who Are Ya isn’t available for {sportNames[sport].toLowerCase()} yet.</DailyNotice>
    </DailyFrame>
  );
}

type Row = { guess: WhoAthlete; tiles: Tile[] };

function WhoAreYaDay({ game, sport }: { game: GameLauncherProps["game"]; sport: WhoAreYaSport }) {
  const record = useWhoAreYaRecord();
  // The day is fixed on open, so a game crossing midnight finishes its own puzzle.
  const [dayKey] = useState(() => todayKey());
  const pool = useMemo(() => poolFor(sport), [sport]);
  const byId = useMemo(() => new Map(pool.map((athlete) => [athlete.id, athlete])), [pool]);
  const options = useMemo(() => pool.map((athlete) => ({ ...athlete, meta: String(athlete.values.position ?? "") })), [pool]);
  const mystery = useMemo(() => mysteryFor(sport, dayKey), [sport, dayKey]);
  const day = whoAreYaDayFor(record, sport, dayKey);
  const specs = attributeSpecs[sport];
  const [started, setStarted] = useState(false);
  const [help, setHelp] = useState(false);
  // The guess made on this screen, whose tiles flip in; older rows sit still.
  const [fresh, setFresh] = useState<string | null>(null);
  // The board stays up after the last guess so its tiles finish flipping.
  const [lingering, setLingering] = useState(false);
  const reduced = usePrefersReducedMotion();
  useEffect(() => {
    if (!lingering) return;
    const id = window.setTimeout(() => setLingering(false), reduced ? 400 : 1500);
    return () => window.clearTimeout(id);
  }, [lingering, reduced]);

  const guessIds = useMemo(() => day?.guessIds ?? [], [day]);
  const guesses = guessIds.map((id) => byId.get(id)).filter((a): a is WhoAthlete => Boolean(a));
  const status = day?.status ?? "playing";
  const rows: Row[] = mystery ? guesses.map((guess) => ({ guess, tiles: compareGuess(specs, guess, mystery) })) : [];
  const excluded = useMemo(() => new Set(guessIds), [guessIds]);

  if (!mystery) {
    return (
      <DailyFrame sport={sport} title={title} dayKey={dayKey}>
        <DailyNotice sport={sport}>No mystery player today.</DailyNotice>
      </DailyFrame>
    );
  }

  if (status !== "playing" && !lingering) {
    const won = status === "won";
    const score = won ? `${rows.length}/${maxGuesses}` : `X/${maxGuesses}`;
    const shareText = [
      `StatOz Who Are Ya? ${sportEmojiFor(sport)} #${dailyNumberFor(dayKey)} ${score}`,
      ...rows.map(({ tiles }) => tiles.map((tile) => tileEmoji(tile.state)).join("")),
    ].join("\n");
    return (
      <DailyFrame sport={sport} title={title} dayKey={dayKey}>
        <DailyResult
          sport={sport}
          heading={won ? `Solved in ${rows.length}` : "Out of guesses"}
          nextLabel="Next mystery in"
          shareText={shareText}
          score={<Reveal mystery={mystery} won={won} guesses={rows.length} />}
        >
          <details className={styles.review}>
            <summary>Your guesses</summary>
            <GuessRows rows={rows} mysteryId={mystery.id} fresh={null} />
          </details>
        </DailyResult>
      </DailyFrame>
    );
  }

  if (guesses.length === 0 && !started) {
    return (
      <DailyFrame sport={sport} title={title} dayKey={dayKey}>
        <DailyIntro
          game={game}
          heading="Who are ya?"
          rule={`Name today’s mystery ${sportNames[sport].toLowerCase()} player. Every guess shows how close you are.`}
          facts={[
            { label: "Guesses", value: maxGuesses },
            { label: "Clues", value: specs.length },
            { label: "Entry", value: "Free" },
          ]}
          startLabel="Start guessing"
          onStart={() => setStarted(true)}
        />
      </DailyFrame>
    );
  }

  return (
    <DailyFrame
      sport={sport}
      title={title}
      dayKey={dayKey}
      live
      metrics={
        <RoundMetric label="Guesses">
          {guesses.length}/{maxGuesses}
        </RoundMetric>
      }
    >
      <div className={styles.board}>
        <div className={styles.searchRow}>
          <PlayerCombobox
            players={options}
            excluded={excluded}
            disabled={status !== "playing"}
            autoFocus
            label={`Guess ${guesses.length + 1} of ${maxGuesses}: search for a player`}
            onPick={(athlete) => {
              setFresh(athlete.id);
              const next = submitWhoAreYaGuess(sport, dayKey, mystery.id, athlete.id);
              if (next.status !== "playing") setLingering(true);
            }}
          />
          <button type="button" className={styles.help} aria-label="How clues work" title="How clues work" onClick={() => setHelp(true)}>
            <LightbulbIcon size={20} aria-hidden />
          </button>
        </div>
        {rows.length > 0 ? (
          <GuessRows rows={rows} mysteryId={mystery.id} fresh={fresh} />
        ) : (
          <p className={styles.empty}>Your guesses land here, newest on top.</p>
        )}
      </div>
      {help ? (
        <ArenaDialog title="How clues work" onClose={() => setHelp(false)}>
          <ul className={styles.legend}>
            <li data-state="hit">
              <span aria-hidden /> Match
            </li>
            <li data-state="near">
              <span aria-hidden /> Close: same continent or conference, a shared position, a past club, or a number within range
            </li>
            <li data-state="miss">
              <span aria-hidden /> No match. Arrows point towards the mystery player’s number.
            </li>
          </ul>
        </ArenaDialog>
      ) : null}
    </DailyFrame>
  );
}

/* ---- Rows -------------------------------------------------------------------- */

function GuessRows({ rows, mysteryId, fresh }: { rows: Row[]; mysteryId: string; fresh: string | null }) {
  return (
    <ol className={styles.rows} aria-label="Your guesses, newest first">
      {rows
        .map((row, index) => ({ ...row, number: index + 1 }))
        .reverse()
        .map(({ guess, tiles, number }) => (
          <li key={guess.id} className={styles.row} data-solved={guess.id === mysteryId || undefined} data-fresh={guess.id === fresh || undefined}>
            <p className={styles.rowName}>
              <span>{number}</span>
              {guess.name}
            </p>
            <div className={styles.tiles} style={{ "--tiles": tiles.length } as CSSProperties}>
              {tiles.map((tile, index) => (
                <TileView key={tile.key} tile={tile} index={index} />
              ))}
            </div>
          </li>
        ))}
    </ol>
  );
}

function TileView({ tile, index }: { tile: Tile; index: number }) {
  const verdict = tile.state === "hit" ? "match" : tile.state === "near" ? "close" : "no match";
  const direction = tile.arrow === "up" ? ", the mystery player’s is higher" : tile.arrow === "down" ? ", the mystery player’s is lower" : "";
  return (
    <div className={styles.tile} data-state={tile.state} style={{ "--i": index } as CSSProperties} role="img" aria-label={`${tile.label} ${tile.value}: ${verdict}${direction}`} title={`${tile.label}: ${tile.value}`}>
      <span className={styles.tileLabel}>{tile.label}</span>
      <span className={styles.tileValue}>
        {tile.value}
        {tile.arrow ? <span aria-hidden>{tile.arrow === "up" ? " ↑" : " ↓"}</span> : null}
      </span>
    </div>
  );
}

/* ---- Result ------------------------------------------------------------------ */

/** The answer, face up: the mystery player's card in place of a score. */
function Reveal({ mystery, won, guesses }: { mystery: WhoAthlete; won: boolean; guesses: number }) {
  const portrait = portraitForCard({ id: mystery.id });
  return (
    <div className={`${round.scoreCard} ${styles.reveal}`} data-won={won}>
      <div className={styles.revealArt}>
        {portrait ? (
          // eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized webp portraits
          <img src={publicAsset(portrait)} alt="" />
        ) : (
          <Monogram name={mystery.name} accent="var(--arena-accent)" size={96} />
        )}
      </div>
      <div>
        <p className={round.scoreCaption}>{won ? "Today’s mystery player" : "It was"}</p>
        <p className={styles.revealName}>{mystery.name}</p>
        <DailyStats>
          <RoundMetric label="Guesses">{won ? `${guesses}/${maxGuesses}` : `X/${maxGuesses}`}</RoundMetric>
          <RoundMetric label="XP earned" tone="gold">
            +{whoAreYaXp(won, guesses)}
          </RoundMetric>
        </DailyStats>
      </div>
    </div>
  );
}
