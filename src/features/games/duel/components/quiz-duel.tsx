"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { accentVar, CheckIcon, ShareIcon } from "@statoz/design-system/web";
import { sportOrder, type Sport } from "@/domain/sports";
import { useFriends } from "@/features/friends/state/friends-store";
import { labelFor } from "@/features/matches/components/sport-hub-tabs";
import { SportIcon } from "@/features/matches/components/sport-icon";
import { usePlayerStanding } from "@/features/profile/state/player-standing";
import { useProfileIdentity } from "@/features/profile/state/profile-identity";
import { rivalSeedByName } from "@/mocks/leaderboard";
import { avatarForName } from "@/mocks/onboarding";
import { basePath, publicAsset } from "@/shared/config";

import { shareResult, type ShareOutcome } from "../../daily/share";
import { DailyPlay } from "../../daily-quiz/components/daily-play";
import { ClockVerdict } from "../../daily-quiz/components/shot-clock";
import { dailyQuizMix, secondsPerQuestion } from "../../daily-quiz/constants";
import arena from "../../quiz/components/knowledge-arena.module.css";
import { Arena, BigScreen, Confetti, Cta, QuestionBoard, QuestionTrail, Top } from "../../quiz/components/stage";
import { ensureLoaded, poolFor } from "../../quiz/state/question-bank";
import type { TriviaQuestion } from "../../quiz/types";
import { Quiet, Score, Ways } from "../../shared/stage/stage";
import { duelLength, duelQuestions, friendMarks, isSeed, nameless, newSeed, readChallenge, rightIn, secondsIn, writeChallenge } from "../engine/duel";
import { duelId, duelResult, isDuelDone, openDuel, recordDuelAnswer, tallyAgainst, useDuels, type Duel } from "../state/duel-store";
import styles from "./quiz-duel.module.css";

/**
 * Five Questions, on the Daily Quiz's own screen: you against a friend on the same
 * five questions. `?friend=` names one from the list. `?c=` is a link somebody
 * sent, with the score to beat. `?duel=` is one from your history. Without any, you choose here.
 * With a friend, `&seed=` is the duel they asked you for and `&go=1` starts it straight away.
 */
export function QuizDuel() {
  const router = useRouter();
  const params = useSearchParams();
  const code = params.get("c");
  const incoming = useMemo(() => (code ? readChallenge(code) : null), [code]);
  const asked = params.get("friend");
  const named = asked && rivalSeedByName(asked) ? asked : null;
  const wanted = sportOrder.find((one) => one === params.get("sport")) ?? null;
  const asking = named && isSeed(params.get("seed")) ? params.get("seed") : null;
  const go = params.get("go") === "1" && named !== null;

  const duels = useDuels();
  const { friends } = useFriends();
  const me = usePlayerStanding();
  const identity = useProfileIdentity();

  const [chosenSport, setSport] = useState<Sport | null>(null);
  const [chosen, setChosen] = useState<{ friend: string | null } | null>(null);
  const [id, setId] = useState(params.get("duel") ?? (asking && duelId("friend", asking)));
  const [playing, setPlaying] = useState(() => go && !duels.some((duel) => duel.id === id && isDuelDone(duel)));
  /** Played just now, so it may be celebrated. */
  const [fresh, setFresh] = useState(false);
  /** A received link has been answered with a new duel. */
  const [moved, setMoved] = useState(false);

  const link = moved ? null : incoming;
  const friend = link ? null : chosen ? chosen.friend : named ?? (moved ? null : friends[0] ?? null);
  // A link opens the duel it was played as, and one you sent yourself opens as sent. A friend's goes on where it was left.
  const open = duels.find((duel) => duel.id === id)
    ?? (link ? duels.find((duel) => duel.id === duelId("link", link.seed) || duel.id === duelId("sent", link.seed)) : undefined)
    ?? (friend && !id ? duels.findLast((duel) => duel.kind === "friend" && duel.opponent === friend && !isDuelDone(duel)) : undefined)
    ?? null;
  const sport = open?.sport ?? link?.sport ?? chosenSport ?? wanted ?? identity.primarySport ?? "football";
  const { ready, failed, retry } = useQuestions(sport);
  const questions = useMemo(
    () => (open && ready ? duelQuestions(sport, open.seed, Object.fromEntries(dailyQuizMix.map(({ mode }) => [mode, poolFor(sport, mode)]))) : []),
    [open, ready, sport],
  );

  const started = useRef(false);
  useEffect(() => {
    if (!go || started.current) return;
    started.current = true;
    if (open || !named) return;
    const seed = asking ?? newSeed();
    openDuel({ kind: "friend", sport, seed, opponent: named, theirs: friendMarks(named, seed) });
  }, [go, open, named, asking, sport]);

  const leave = () => (window.history.length > 1 ? router.back() : router.push("/quiz"));
  const stage = { sport, room: "daily-quiz", tone: accentVar("violet") } as const;
  const them = open && open.kind !== "sent" ? open.opponent : link?.name ?? friend;
  const done = open !== null && isDuelDone(open);
  const others = [...new Set([...(named ? [named] : []), ...friends])];

  function play() {
    const seed = link?.seed ?? open?.seed ?? newSeed();
    const duel = open ?? openDuel(
      link ? { kind: "link", sport, seed, opponent: link.name, theirs: link.marks }
        : friend ? { kind: "friend", sport, seed, opponent: friend, theirs: friendMarks(friend, seed) }
        : { kind: "sent", sport, seed, opponent: "", theirs: [] },
    );
    setId(duel.id);
    setPlaying(true);
  }

  /** From a result back to the start, with nothing on it chosen again. */
  function another(next: { friend: string | null }) {
    setMoved(true);
    setSport(sport);
    setChosen(next);
    setId(null);
    setPlaying(false);
    setFresh(false);
  }

  if (code && !incoming) {
    return (
      <Arena {...stage} phase="start">
        <div className={arena.game}>
          <Top backLabel="Leave Five Questions" onBack={leave} />
          <BigScreen><p className={arena.question}>This challenge link is incomplete</p><p className={arena.line}>Ask your friend to send it again</p></BigScreen>
          <div className={arena.start}><Cta title="Start your own" onPress={() => router.replace("/challenge")} /></div>
        </div>
      </Arena>
    );
  }

  if (open && playing && questions.length === duelLength) {
    return (
      <Arena {...stage} phase="play">
        <DailyPlay
          key={open.id}
          name="Five Questions"
          title={open.kind === "sent" ? undefined : (answers) => <Running mine={answers.filter(Boolean).length} theirs={rightIn(open.theirs.slice(0, answers.length))} name={open.opponent} />}
          paid={false}
          questions={questions}
          previous={open.mine.map((answer) => answer.correct)}
          onAnswer={({ picked, correct, seconds }, index) => { setId(open.id); recordDuelAnswer(open.id, index, { picked, correct, seconds }); }}
          onLeave={leave}
          onDone={() => { setPlaying(false); setFresh(true); }}
        />
      </Arena>
    );
  }

  if (open && done) {
    const won = duelResult(open) === "won";
    return (
      <Arena {...stage} phase="result" tone={won ? "var(--ds-color-accent-gold)" : stage.tone}>
        <Result duel={open} questions={questions} fresh={fresh} duels={duels} you={me.avatarSrc} yourName={identity.displayName} onLeave={leave}
          onAgain={() => another({ friend: open.kind === "friend" ? open.opponent : null })}
          onChange={() => another({ friend: friends[0] ?? null })} />
      </Arena>
    );
  }

  const begun = open !== null && open.mine.length > 0;
  return (
    <Arena {...stage} phase="start">
      <div className={arena.game}>
        <Top backLabel="Leave Five Questions" onBack={leave} />
        <BigScreen>
          <h1 className={`${arena.logo} ${styles.name}`}>Five Questions</h1>
          <Versus you={me.avatarSrc} them={them} />
          <p className={arena.line} role="status">
            {failed ? "The questions didn’t load"
              : begun ? `Question ${open.mine.length + 1} is next`
              : link ? `${link.name} got ${rightIn(link.marks)} of ${duelLength}`
              : friend ? `Same five questions, ${secondsPerQuestion} seconds each`
              : "Play first, then send it to a friend"}
          </p>
        </BigScreen>
        <div className={`${arena.start} ${styles.setup}`}>
          {link || begun ? null : (
            <>
              {others.length ? (
                <div className={styles.opponents} role="group" aria-label="Who to challenge">
                  {others.map((name) => (
                    <button key={name} type="button" aria-pressed={friend === name} onClick={() => setChosen({ friend: name })}><Face src={avatarForName(name).src} /><span>{name}</span></button>
                  ))}
                  <button type="button" aria-pressed={friend === null} onClick={() => setChosen({ friend: null })}><Face><ShareIcon size={24} /></Face><span>Send a link</span></button>
                </div>
              ) : null}
              <div className={styles.sports} role="group" aria-label="Sport">
                {sportOrder.map((one) => (
                  <button key={one} type="button" className={arena.path} aria-pressed={one === sport} onClick={() => setSport(one)}><SportIcon sport={one} size={21} aria-hidden />{one === "motorsport" ? "F1" : labelFor(one)}</button>
                ))}
              </div>
            </>
          )}
          {failed ? <Cta title="Try again" onPress={retry} /> : <Cta title={begun ? "Keep playing" : link ? "Beat it" : "Play"} disabled={playing} onPress={play} />}
        </div>
        {begun ? <QuestionTrail total={duelLength} answers={open.mine.map((answer) => answer.correct)} at={open.mine.length} /> : null}
      </div>
    </Arena>
  );
}

/** The sport's question files, asked for once the sport is known. */
function useQuestions(sport: Sport) {
  const [state, setState] = useState<{ sport: Sport; ok: boolean } | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    void Promise.all(dailyQuizMix.map(({ mode }) => ensureLoaded(sport, mode))).then(() => {
      if (live) setState({ sport, ok: dailyQuizMix.every(({ mode, count }) => poolFor(sport, mode).length >= count) });
    });
    return () => {
      live = false;
    };
  }, [sport, attempt]);
  const here = state?.sport === sport ? state : null;
  return { ready: here?.ok === true, failed: here?.ok === false, retry: () => { setState(null); setAttempt(attempt + 1); } };
}

/* ---- The two players -------------------------------------------------------------- */

function Face({ src, children }: { src?: string; children?: ReactNode }) {
  // eslint-disable-next-line @next/next/no-img-element -- already at the size it is shown
  return <i className={styles.face} aria-hidden>{src ? <img src={publicAsset(src)} alt="" decoding="async" /> : children}</i>;
}

/** Face to face. With scores on it, the winner's side is the lit one. */
function Versus({ you, them, mine, theirs, ahead }: { you: string; them: string | null; mine?: number; theirs?: number; ahead?: "you" | "them" }) {
  return (
    <div className={styles.versus}>
      <span data-side="you" data-ahead={ahead === "you" || undefined}><Face src={you} /><b>You</b></span>
      {mine === undefined ? <em aria-hidden>VS</em> : <strong><span>{mine}</span><u aria-hidden /><span>{theirs}</span></strong>}
      <span data-side="them" data-ahead={ahead === "them" || undefined}><Face src={them && them !== nameless ? avatarForName(them).src : undefined}>?</Face><b>{them ?? nameless}</b></span>
    </div>
  );
}

const Running = ({ mine, theirs, name }: { mine: number; theirs: number; name: string }) => (
  <span className={styles.running} role="status"><span>You</span><b key={`m${mine}`}>{mine}</b><u aria-hidden /><b key={`t${theirs}`}>{theirs}</b><span>{name}</span></span>
);

/* ---- The result --------------------------------------------------------------------- */

function Result({ duel, questions, fresh, duels, you, yourName, onLeave, onAgain, onChange }: {
  duel: Duel;
  questions: TriviaQuestion[];
  fresh: boolean;
  duels: readonly Duel[];
  you: string;
  yourName: string;
  onLeave: () => void;
  onAgain: () => void;
  /** Somebody else, or another sport. */
  onChange: () => void;
}) {
  const [shown, setShown] = useState<number | null>(null);
  const [shared, setShared] = useState<ShareOutcome | null>(null);
  const hits = duel.mine.map((answer) => answer.correct);
  const mine = rightIn(duel.mine), theirs = rightIn(duel.theirs);
  const result = duelResult(duel);
  const gap = Math.abs(secondsIn(duel.mine) - secondsIn(duel.theirs));
  const { won, lost } = tallyAgainst(duels, duel.opponent);
  const other = shown === null ? undefined : duel.theirs[shown];

  async function send() {
    const url = `${window.location.origin}${basePath}/challenge?c=${encodeURIComponent(writeChallenge({ sport: duel.sport, seed: duel.seed, name: yourName, marks: duel.mine }))}`;
    setShared(await shareResult(`I got ${mine} of ${duelLength} in Five Questions, StatOz ${labelFor(duel.sport)}. Beat it: ${url}`));
  }

  return (
    <div className={arena.game}>
      <Top
        title={other ? <span className={styles.other}>{other.correct ? <CheckIcon size={16} aria-hidden /> : null}{other.correct ? `${duel.opponent} got it in ${other.seconds}s` : `${duel.opponent} missed it`}</span> : "Five Questions"}
        backLabel={shown === null ? "Leave Five Questions" : "Back to the result"}
        onBack={() => (shown === null ? onLeave() : setShown(null))}
      />
      {shown !== null && questions[shown] ? (
        <QuestionBoard question={questions[shown]} picked={duel.mine[shown].picked} settled clock={<ClockVerdict answer={{ ...duel.mine[shown], xp: 0 }} timed />} />
      ) : (
        <>
          <BigScreen>
            {result ? (
              <>
                <h2 className={`${arena.logo} ${styles.verdict}`}>{result === "won" ? "You win!" : result === "lost" ? `${duel.opponent} wins` : "Draw"}</h2>
                <Versus you={you} them={duel.opponent} mine={mine} theirs={theirs} ahead={result === "won" ? "you" : result === "lost" ? "them" : undefined} />
                <p className={arena.line}>{mine === theirs && result !== "draw" ? `${gap} ${gap === 1 ? "second" : "seconds"} faster` : duel.kind === "friend" && won + lost > 1 ? `${won}–${lost} in your duels` : null}</p>
              </>
            ) : (
              <>
                <Score value={mine} of={duelLength} label={`${mine} of ${duelLength} right`} />
                <p className={arena.line}>in {secondsIn(duel.mine)} seconds</p>
              </>
            )}
          </BigScreen>
          <div className={`${arena.after} ${styles.after}`}>
            {result
              ? <Cta title={duel.kind === "link" ? "Challenge back" : "Rematch"} onPress={onAgain} />
              : <Cta title={shared === "copied" ? "Link copied" : shared === "shared" ? "Sent" : "Send to a friend"} onPress={() => void send()} />}
            <Ways>
              {duel.kind === "link" ? null : <Quiet onPress={onChange}>New duel</Quiet>}
              <Quiet href="/friends">Friends</Quiet>
              <Quiet href={`/quiz/${duel.sport}`}>All games</Quiet>
            </Ways>
          </div>
        </>
      )}
      <QuestionTrail total={duelLength} answers={hits} at={shown ?? duelLength} onShow={questions.length ? (stop) => setShown(stop === duelLength || stop === shown ? null : stop) : undefined} />
      {fresh && result === "won" ? <Confetti /> : null}
    </div>
  );
}
