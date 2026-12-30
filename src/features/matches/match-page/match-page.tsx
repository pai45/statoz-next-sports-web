"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState, type ComponentType, type KeyboardEvent, type RefObject } from "react";

import type { FantasyContest } from "@/domain/fantasy";
import type { MatchDetailScoreboard, SportMatch } from "@/domain/matches";
import { predictionFor, usePredictions } from "@/features/predictions/state/prediction-store";
import { useOpenQuiz } from "@/features/predictions/state/use-open-quiz";
import { quizMarkerFor } from "@/mocks/matches";

import { reportColors } from "../components/football-momentum-chart";
import { TeamBadge } from "../components/team-badge";
import { tabOfView, type MatchPageTab, type MatchView } from "../stats-presentation";
import type { MatchDetailData } from "../types";
import { FullBoard } from "./board";
import { useKickoff } from "./hero";
import { Back, css } from "./parts";
import { PlayTab } from "./play-tab";
import { useMatchView } from "./use-match-view";
import { yourMatch, yourQuiz, type YourAnswer } from "./your-match";
import { YourMatchStrip } from "./your-match-strip";
import s from "./match-page.module.css";

/** A screen of its own, opened from Play, so it is not downloaded with the page. */
const FantasyView = dynamic(() => import("@/features/fantasy/components/match-fantasy-tab").then((file) => file.MatchFantasyTab));

export type TabProps = { match: SportMatch; scoreboard: MatchDetailScoreboard };
export type HeaderProps = TabProps & { answers: YourAnswer[]; innerRef: RefObject<HTMLElement | null> };
export type PageColors = { home: string; away: string; homeKit: string; awayKit: string };

/** What a sport brings to the page: its header, how it tells the match, and its numbers. */
export type SportParts = {
  Header: ComponentType<HeaderProps>;
  MatchTab: ComponentType<TabProps>;
  StatsTab: ComponentType<TabProps>;
  /** The first tab's name where "Match" does not fit. */
  matchLabel?: string;
  /** The header in one line, for the bar that stays when it has scrolled away. */
  slim?: ComponentType<TabProps>;
  colors?: (props: TabProps) => PageColors;
};

export type MatchPageProps = {
  match: SportMatch;
  detail: MatchDetailData;
  fantasy?: FantasyContest;
  /** Where to go from a match that can no longer be played. */
  next?: SportMatch;
};

const viewTitles: Partial<Record<MatchView, string>> = { fantasy: "Fantasy", tops: "Leaderboard" };
const teamColors = ({ match }: TabProps): PageColors => ({ ...reportColors(match), homeKit: match.home.color, awayKit: match.away.color });

/**
 * One match, in any sport: its score over its own graph, how your answers are
 * doing, then three tabs. The first tells the story, Play holds everything to
 * play, Stats holds the numbers.
 */
export function MatchPage({ match, detail, fantasy, next, parts }: MatchPageProps & { parts: SportParts }) {
  const { scoreboard } = detail;
  const { Header, MatchTab, StatsTab, matchLabel = "Match", slim: Slim, colors: colorsOf = teamColors } = parts;
  const tabs: Array<{ id: MatchPageTab; label: string }> = [{ id: "match", label: matchLabel }, { id: "play", label: "Play" }, { id: "stats", label: "Stats" }];
  const colors = useMemo(() => colorsOf({ match, scoreboard }), [colorsOf, match, scoreboard]);
  const predictions = usePredictions();
  const yours = useMemo(() => {
    const marker = quizMarkerFor(match);
    return yourMatch(detail.quizzes.map((quiz) => yourQuiz(match, quiz, predictionFor(predictions, match.id, quiz.id), marker)));
  }, [match, detail.quizzes, predictions]);
  const decided = useMemo(() => yours.quizzes.flatMap((entry) => entry.answers.filter((answer) => answer.mark === "right" || answer.mark === "wrong").map((answer) => ({ ...answer, id: `${entry.quiz.id}.${answer.id}` }))), [yours]);
  const { view, show, close } = useMatchView(match);
  const [, setNotice] = useState<string | null>(null);
  const openQuiz = useOpenQuiz(match, setNotice);
  const kickoff = useKickoff(match);
  const tab = tabOfView(view);

  const hero = useRef<HTMLElement>(null);
  const bar = useRef<HTMLElement>(null);
  const [slim, setSlim] = useState(false);
  useEffect(() => {
    if (!hero.current) return;
    const watch = new IntersectionObserver(([entry]) => setSlim(!entry.isIntersecting), { rootMargin: "-120px 0px 0px" });
    watch.observe(hero.current);
    return () => watch.disconnect();
  }, []);

  /** Another tab starts at its top, not wherever the last one was scrolled to. */
  const go = (next: MatchView) => {
    show(next);
    const top = bar.current?.parentElement?.querySelector<HTMLElement>("[data-body]")?.getBoundingClientRect().top;
    const height = bar.current?.getBoundingClientRect().bottom ?? 0;
    if (top != null && top < height) window.scrollBy({ top: top - height - 12, behavior: "instant" });
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = tabs[(tabs.findIndex((entry) => entry.id === tab) + step + tabs.length) % tabs.length];
    go(next.id);
    document.getElementById(`match-tab-${next.id}`)?.focus();
  };

  const title = viewTitles[view];
  return (
    <div className={s.page} data-match-page data-sport={match.sport} data-state={match.status} style={css({ "--home": colors.home, "--away": colors.away, "--home-kit": colors.homeKit, "--away-kit": colors.awayKit })}>
      <Header match={match} scoreboard={scoreboard} answers={decided} innerRef={hero} />
      <YourMatchStrip match={match} next={next} yours={yours} hydrated={predictions.hydrated} onPlayTab={tab === "play"} onPlay={() => go("play")} onReveal={openQuiz} />
      <nav ref={bar} className={s.bar} aria-label="Match sections" data-slim={slim || undefined}>
        <div className={s.barInner}>
          <span className={s.slimScore} aria-hidden="true">
            {Slim ? <Slim match={match} scoreboard={scoreboard} /> : (
              <>
                <TeamBadge team={match.home} size={26} />
                <b>{match.status === "scheduled" ? kickoff.time : `${match.homeScore} – ${match.awayScore}`}</b>
                <TeamBadge team={match.away} size={26} />
              </>
            )}
          </span>
          <div className={s.tabs} role="tablist" onKeyDown={onKeyDown}>
            {tabs.map((entry) => (
              <button key={entry.id} id={`match-tab-${entry.id}`} type="button" role="tab" aria-selected={tab === entry.id} aria-controls="match-panel" tabIndex={tab === entry.id ? 0 : -1} onClick={() => go(entry.id)}>{entry.label}</button>
            ))}
          </div>
        </div>
      </nav>
      <div className={s.body} data-body>
        <div id="match-panel" role="tabpanel" aria-labelledby={`match-tab-${tab}`}>
          {title ? (
            <>
              <div className={s.inside}><button type="button" className={s.back} aria-label="Back to Play" onClick={close}><Back /></button><h2>{title}</h2></div>
              {view === "fantasy" ? <FantasyView match={match} contest={fantasy} /> : <FullBoard match={match} detail={detail} yours={yours} />}
            </>
          ) : view === "match" ? <MatchTab match={match} scoreboard={scoreboard} />
            : view === "stats" ? <StatsTab match={match} scoreboard={scoreboard} />
            : <PlayTab match={match} detail={detail} yours={yours} fantasy={fantasy} toPicks={view === "picks"} onShow={go} />}
        </div>
      </div>
    </div>
  );
}
