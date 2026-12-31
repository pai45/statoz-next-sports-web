"use client";

import { useEffect, useState } from "react";

import { accentVar } from "@statoz/design-system/web";
import type { Sport } from "@/domain/sports";
import { spendCoins } from "@/features/economy";
import { sportForGame, type GameEntry } from "@/mocks/games";

import { useDailyLeave } from "../../daily/components/daily-kit";
import { sportNames } from "../../daily/share";
import { Days, type DayCoin } from "../../shared/stage/days";
import { Cta, LeaderboardTool, Quiet, Say, Stage, Start } from "../../shared/stage/stage";
import { useClock } from "../../shared/state/use-clock";
import type { GameId } from "../../types";
import { extraAttemptCost, hintCost } from "../constants";
import { buyExtraAttempt, giveUp, openArchive, solveStreak, solvedCount, startRecord, submitGuess, tileOpens, tileStatusFor, unlockHint } from "../engine/archive";
import { archiveDayKeys, dayKeyFor } from "../engine/day-keys";
import { deckFor, isGuessPlayerSport, playerById, puzzleForDate, puzzleForRecord, type GuessPlayerDeck, type GuessPlayerSport } from "../engine/deck";
import { archiveFor, readGuessPlayerStore, saveArchive, settleDay, useGuessPlayerStore, useIsGuessPlayerHydrated } from "../state/guess-player-store";
import type { GuessPlayerArchive, GuessPlayerDayRecord, GuessPlayerHintType } from "../types";
import { GuessDay } from "./guess-day";

export type GuessPlayerProps = {
  game: GameId;
  entry: GameEntry;
};

/**
 * Guess the Player: a mystery figure in the tunnel and the career they had,
 * hung up one club at a time. Six guesses, and every miss opens another clue.
 *
 * Football, cricket and basketball share all of it; the sport picks the deck
 * and keys its own archive. The rules live in `engine/`, and every write goes
 * through the store.
 */
export function GuessPlayer({ game, entry }: GuessPlayerProps) {
  const sport = sportForGame(game);
  const leave = useDailyLeave(sport);
  const deck = isGuessPlayerSport(sport) ? deckFor(sport) : null;
  if (deck === null || deck.issues.length > 0) {
    return (
      <Stage sport={sport} room="guess-player" tone={accentVar(entry.accent)} phase="result" title="Guess the Player" onBack={leave} backLabel="Back to games">
        <Say note={deck?.issues[0]}>{deck ? "Today’s player couldn’t be loaded" : `Guess the Player isn’t in ${sportNames[sport].toLowerCase()} yet`}</Say>
        <Cta title="All games" onPress={leave} />
      </Stage>
    );
  }
  return <Mystery sport={sport as GuessPlayerSport} deck={deck} game={game} tone={accentVar(entry.accent)} leave={leave} />;
}

/** Where a day was opened from. From outside the game, its way back is out. */
type Origin = "home" | "past" | "outside";
type View = { screen: "home" | "past" } | { screen: "day"; dayKey: string; origin: Origin; playing: boolean; fresh: boolean };

const figure: Record<GuessPlayerSport, string> = { football: "footballer", cricket: "cricketer", basketball: "basketball player" };

function Mystery({ sport, deck, game, tone, leave }: { sport: GuessPlayerSport; deck: GuessPlayerDeck; game: GameId; tone: string; leave: () => void }) {
  const hydrated = useIsGuessPlayerHydrated();
  const archive = archiveFor(useGuessPlayerStore(), sport);
  const now = useClock();
  const todayKey = now === null ? null : dayKeyFor(now);
  const [chosen, setView] = useState<View | null>(null);
  const stage = { sport: sport as Sport, room: "guess-player", tone } as const;

  /** Opening the archive writes, and needs the browser's day. Keyed on it, so a tab left up overnight finds tomorrow's mystery. */
  useEffect(() => {
    if (todayKey === null) return;
    const moment = new Date();
    const puzzle = puzzleForDate(deck, moment);
    if (puzzle === null) return;
    // Read from storage, not from this render's copy, which this is about to replace.
    const opened = openArchive(archiveFor(readGuessPlayerStore(), sport), todayKey, puzzle, playerById(deck, puzzle.playerId)?.name ?? "", moment.getTime());
    if (opened.changed) saveArchive(sport, opened.archive);
  }, [deck, sport, todayKey]);

  const today = todayKey === null ? undefined : archive.resultsByDay[todayKey];
  if (!hydrated || now === null || todayKey === null || today === undefined) {
    return (
      <Stage {...stage} phase="play" title="Guess the Player" onBack={leave} backLabel="Back to games">
        <Say>Finding today’s player…</Say>
      </Stage>
    );
  }

  // A mystery already begun or settled has nothing to start, so it opens at once.
  const begun = today.status !== "inProgress" || today.startedAtEpochMs > 0;
  const view: View = chosen ?? (begun ? { screen: "day", dayKey: todayKey, origin: "outside", playing: today.status === "inProgress", fresh: false } : { screen: "home" });
  if (chosen === null) setView(view);

  const home = () => setView({ screen: "home" });
  const past = () => setView({ screen: "past" });
  const put = (record: GuessPlayerDayRecord) => {
    const saved = archiveFor(readGuessPlayerStore(), sport);
    saveArchive(sport, { resultsByDay: { ...saved.resultsByDay, [record.dayKey]: record } });
  };
  const openDay = (dayKey: string, origin: Origin) => {
    const record = archive.resultsByDay[dayKey];
    if (record === undefined || !tileOpens(record, dayKey === todayKey)) return;
    const started = dayKey === todayKey ? startRecord(record, now.getTime()) : null;
    if (started !== null) put(started);
    setView({ screen: "day", dayKey, origin, playing: record.status === "inProgress", fresh: false });
  };

  if (view.screen === "past") {
    const solved = solvedCount(archive);
    const streak = solveStreak(archive, todayKey);
    return (
      <Stage {...stage} phase="result" title="Last 30 days" onBack={home} backLabel="Back to Guess the Player">
        <Days days={coinsFor(archive, todayKey, now, (dayKey) => openDay(dayKey, "past"))}>
          {solved > 0 ? <Say note={streak > 1 ? `${streak} in a row` : undefined}>{solved === 1 ? "1 player solved" : `${solved} players solved`}</Say> : null}
        </Days>
      </Stage>
    );
  }

  const record = view.screen === "day" ? archive.resultsByDay[view.dayKey] : undefined;
  const puzzle = record ? puzzleForRecord(deck, record) : null;
  if (view.screen === "day" && record && puzzle) {
    const { origin } = view;
    const back = { outside: leave, past, home }[origin];
    return (
      <Stage {...stage} phase={view.playing ? "play" : "result"} title="Guess the Player" onBack={back} backLabel={{ outside: "Back to games", past: "Back to the last 30 days", home: "Back to Guess the Player" }[origin]}>
        <GuessDay
          key={view.dayKey}
          sport={sport}
          game={game}
          record={record}
          puzzle={puzzle}
          target={playerById(deck, record.legacy ? puzzle.playerId : record.playerId)}
          players={deck.players}
          today={view.dayKey === todayKey}
          streak={solveStreak(archive, view.dayKey)}
          playing={view.playing}
          fresh={view.fresh}
          onGuess={(id) => {
            const result = submitGuess(record, puzzle, id, Date.now());
            if (result === null || result.feedback === "duplicate") return null;
            put(result.record);
            if (result.settlementPending) settleDay(sport, record.dayKey);
            return result.feedback === "correct";
          }}
          onGiveUp={() => {
            const result = giveUp(record, Date.now());
            if (result === null) return;
            put(result.record);
            settleDay(sport, record.dayKey);
          }}
          // Coins go first, so a refused purchase never opens anything for free.
          onHint={(type: GuessPlayerHintType) => {
            const next = unlockHint(record, type);
            if (next === null) return false;
            const paid = spendCoins({ id: `guess-player-hint-${sport}-${record.dayKey}-${type}`, coins: hintCost, title: "GUESS THE PLAYER HINT", subtitle: type === "position" ? "POSITION" : "AFFILIATION" });
            if (paid.ok) put(next);
            return paid.ok;
          }}
          onExtraGuess={() => {
            const next = buyExtraAttempt(record);
            if (next === null) return false;
            const paid = spendCoins({ id: `guess-player-attempt-${sport}-${record.dayKey}`, coins: extraAttemptCost, title: "GUESS PLAYER EXTRA ATTEMPT", subtitle: "+1 GUESS" });
            if (paid.ok) put(next);
            return paid.ok;
          }}
          onSettled={() => setView({ ...view, playing: false, fresh: true })}
        >
          <Quiet onPress={past}>Last 30 days</Quiet>
        </GuessDay>
      </Stage>
    );
  }

  return (
    <Stage {...stage} phase="start" title="Guess the Player" onBack={leave} backLabel="Back to games" tool={<LeaderboardTool sport={sport} game={game} />}>
      <Start name={["Guess the", "Player"]} line={`Name the ${figure[sport]} from the ${sport === "football" ? "clubs" : "teams"} in their career`} action={today.status !== "inProgress" ? "See today’s player" : begun ? "Keep playing" : "Play"} onPlay={() => openDay(todayKey, "home")}>
        {Object.keys(archive.resultsByDay).length > 1 ? <Quiet onPress={past}>Last 30 days</Quiet> : null}
      </Start>
    </Stage>
  );
}

const coinStates = { solved: "won", failed: "lost", live: "today", missed: "none" } as const;
const coinLabels = { solved: "solved", failed: "not solved", live: "today’s player", missed: "not played" } as const;

function coinsFor(archive: GuessPlayerArchive, todayKey: string, now: Date, open: (dayKey: string) => void): DayCoin[] {
  return archiveDayKeys(todayKey, now)
    .reverse()
    .map((dayKey) => {
      const record = archive.resultsByDay[dayKey];
      const status = tileStatusFor(record, dayKey === todayKey);
      return { dayKey, state: coinStates[status], label: coinLabels[status], onPress: record && tileOpens(record, dayKey === todayKey) ? () => open(dayKey) : undefined };
    });
}

