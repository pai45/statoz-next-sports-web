"use client";

import Image from "next/image";

import type { SportMatch, SportTeam } from "@/domain/matches";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { useBrowserTimeZone } from "@/features/matches/use-browser-time-zone";
import { matchDemoAnchor } from "@/mocks/matches";
import { publicAsset } from "@/shared/config";
import { useDemoNow } from "@/shared/hooks";

import { lockCountdown } from "../lock-countdown";
import styles from "./predictions.module.css";

/** The match in one small line at the top, over the sport's own ground: the art the Quiz tab uses. */
export function QuizScene({ match, hideScore }: { match: SportMatch; /** The reveal is about to say it. */ hideScore: boolean }) {
  const race = match.sport === "motorsport";
  // The same local clock as the match page this quiz was opened from.
  const timeZone = useBrowserTimeZone();
  return (
    <section className={styles.scene} aria-label={race ? "Race summary" : "Match summary"}>
      <h1 className={styles.fixture} data-race={race || undefined}>
        {race ? null : (
          <>
            <span className="sr-only">{match.home.name} versus {match.away.name}. </span>
            <SceneTeam team={match.home} />
          </>
        )}
        <span className={styles.middle}>
          <strong>
            {race ? match.home.name
              : match.status === "scheduled" ? new Date(match.kickoff).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone })
                : hideScore ? "v" : `${shortScore(match.homeScore)} – ${shortScore(match.awayScore)}`}
          </strong>
          <SceneStatus match={match} />
        </span>
        {race ? null : <SceneTeam team={match.away} />}
      </h1>
    </section>
  );
}

export function SceneGround({ sport }: { sport: SportMatch["sport"] }) {
  return (
    <div className={styles.ground} aria-hidden="true">
      <Image src={publicAsset(`/assets/backgrounds/hub/${sport}-wide.svg`)} alt="" fill unoptimized sizes="100vw" />
    </div>
  );
}

function SceneTeam({ team }: { team: SportTeam }) {
  return (
    <span className={styles.sceneTeam} aria-hidden="true">
      <TeamBadge team={team} size={48} />
      <span>{team.name}</span>
    </span>
  );
}

/** The one clock on the screen: when the answers lock, or where the match is. */
function SceneStatus({ match }: { match: SportMatch }) {
  const now = useDemoNow(matchDemoAnchor);
  if (match.status === "finished") return <small className={styles.status}>Full time</small>;
  if (match.status === "live") {
    return <small className={styles.status} data-tone="live">Live{match.liveMinute == null ? "" : ` ${match.liveMinute}'`}</small>;
  }
  const untilLockMs = now == null ? null : Date.parse(match.kickoff) - now;
  return (
    <small className={styles.status} data-tone="lock">
      {untilLockMs != null && untilLockMs <= 0 ? "Closed" : `Locks in ${lockCountdown(untilLockMs)}`}
    </small>
  );
}

/** Cricket carries `161/5 (18/20 ov, target 156)`; the scene only has room for the runs. */
function shortScore(score: SportMatch["homeScore"]): string {
  return score == null ? "–" : String(score).replace(/\s*\(.*$/, "");
}
