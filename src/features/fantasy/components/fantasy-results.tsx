"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { AdaptiveDrawer, BoltIcon, BrandIcon, CheckIcon, ChevronRightIcon, TrophyIcon } from "@statoz/design-system/web";
import {
  armbandOf, indexPlayers, playerPoints, pointsBreakdown, teamPoints, withArmband,
  type FantasyContest, type FantasyPlayer, type FantasyTeam, type PlayerIndex, type RankedEntrant,
} from "@/domain/fantasy";
import type { SportMatch } from "@/domain/matches";
import { RivalAvatar } from "@/features/leaderboard/components/rank-parts";
import { usePlayerStanding } from "@/features/profile/state/player-standing";
import { useCountUp } from "@/shared/hooks";
import { formatInt } from "@/shared/utils/format";

import { plateName, signed, teamOf } from "../labels";
import { finalTable, type FantasyEntry } from "../state/fantasy-store";
import { useWideResults } from "../use-wide";
import { FantasyPitch } from "./fantasy-pitch";
import { Shirt } from "./shirt";
import styles from "./fantasy.module.css";

const tabNames = { team: "My team", board: "Leaderboard", best: "Best XI", players: "Players" } as const;
type ResultTab = keyof typeof tabNames;

/** After full time: what the team scored, where it finished, and every player's points. */
export function FantasyResults({ match, contest, entry }: { match: SportMatch; contest: FantasyContest; entry?: FantasyEntry }) {
  const standing = usePlayerStanding();
  const wide = useWideResults();
  const team = entry?.result ? entry.team : undefined;
  const [tab, setTab] = useState<ResultTab>("team");
  const [player, setPlayer] = useState<FantasyPlayer | null>(null);
  const [rival, setRival] = useState<RankedEntrant | null>(null);
  const index = useMemo(() => indexPlayers(contest.players), [contest.players]);
  const table = useMemo(() => finalTable(contest, team, standing.displayName), [contest, team, standing.displayName]);

  // The pitch has its own column when there is room, so it needs no tab there.
  const tabs: ResultTab[] = team && !wide ? ["team", "board", "best", "players"] : ["board", "best", "players"];
  const active = tabs.includes(tab) ? tab : "board";
  const mine = useMemo(() => new Set(team?.picks.flatMap((id) => id ?? [])), [team]);
  const pitch = team ? <FantasyPitch match={match} contest={contest} index={index} team={team} showPoints onPlayer={setPlayer} label="Your team's points" /> : null;

  return <div className={styles.results}>
    {entry?.result ? <Verdict entry={entry} field={table.length} /> : null}
    <p className={styles.finalScore}>
      {/* A finished match already has its score at the top of the page. */}
      {!entry?.result ? <span>You didn&apos;t enter this match.</span> : match.status === "finished" ? <span>Final points</span> : <span>Full time <b>{match.home.shortName} {contest.score.home}–{contest.score.away} {match.away.shortName}</b></span>}
      <Link href="/leaderboard?type=fantasy&scope=season">Season board<ChevronRightIcon size={15} aria-hidden="true" /></Link>
    </p>
    <div className={styles.resultGrid} data-split={(wide && Boolean(team)) || undefined}>
      {wide ? pitch : null}
      <div>
        <div className={styles.resultTabs} role="group" aria-label="Results">
          {tabs.map((id) => <button key={id} type="button" aria-pressed={id === active} onClick={() => setTab(id)}>{tabNames[id]}</button>)}
        </div>
        {active === "team" ? pitch : active === "board" ? <Table table={table} index={index} avatarSrc={standing.avatarSrc} onOpen={setRival} />
          : active === "best" ? <div className={styles.best}>
            <p><b>{teamPoints(contest.best, index)}</b><span>highest possible points</span>{entry?.result ? <Common team={contest.best} mine={mine} /> : null}</p>
            <FantasyPitch match={match} contest={contest} index={index} team={contest.best} showPoints shared={mine} onPlayer={setPlayer} label="Best possible team" />
          </div> : <AllPlayers match={match} contest={contest} table={table} mine={mine} onOpen={setPlayer} />}
      </div>
    </div>
    <AdaptiveDrawer open={player !== null} onClose={() => setPlayer(null)} title="Points">
      {player ? <PointsSheet player={player} match={match} contest={contest} team={team} /> : null}
    </AdaptiveDrawer>
    <AdaptiveDrawer open={rival !== null} onClose={() => setRival(null)} title={rival?.name ?? "Team"}>
      {rival ? <div className={styles.rival}>
        <p><b>#{rival.rank}</b><span>{rival.points} points</span><span>{rival.spent.toFixed(1)} credits</span>{team && !rival.isUser ? <Common team={rival.team} mine={mine} /> : null}</p>
        <FantasyPitch match={match} contest={contest} index={index} team={rival.team} showPoints shared={rival.isUser ? undefined : mine} label={`${rival.name}'s team`} />
      </div> : null}
    </AdaptiveDrawer>
  </div>;
}

/** How much of a team the player also picked; the pitch ticks the same ones. */
function Common({ team, mine }: { team: FantasyTeam; mine: ReadonlySet<string> }) {
  const count = team.picks.filter((id) => id && mine.has(id)).length;
  return <span className={styles.common}><i aria-hidden="true"><CheckIcon size={10} /></i>{count} you picked</span>;
}

function Verdict({ entry, field }: { entry: FantasyEntry; field: number }) {
  const result = entry.result!;
  const points = useCountUp(result.points);
  return <section className={styles.verdict} aria-label="Your result" data-podium={result.rank <= 3 || undefined}>
    <div className={styles.verdictPoints}><b aria-hidden="true">{points}</b><span className="sr-only">{result.points}</span><small>points</small></div>
    <dl>
      <div><dt><TrophyIcon size={16} aria-hidden="true" />Rank</dt><dd>#{result.rank}<small> of {field}</small></dd></div>
      <div><dt><BrandIcon name="ozCoins" size={15} alt="" />Prize</dt><dd data-won={result.prizeOz > 0 || undefined}>{result.prizeOz ? `+${formatInt(result.prizeOz)}` : "–"}</dd></div>
      <div><dt><BoltIcon size={15} aria-hidden="true" />XP</dt><dd>+{result.xp}</dd></div>
    </dl>
  </section>;
}

function Table({ table, index, avatarSrc, onOpen }: { table: RankedEntrant[]; index: PlayerIndex; avatarSrc: string; onOpen: (entrant: RankedEntrant) => void }) {
  const captainOf = (team: FantasyTeam) => {
    const captain = team.captainId ? index.get(team.captainId) : undefined;
    return captain ? <small><i aria-hidden="true">C</i><span className="sr-only">Captain </span>{plateName(captain)} {withArmband(playerPoints(captain), "captain")}</small> : null;
  };
  return <ol className={styles.table} aria-label="Leaderboard">
    {table.map((entrant) => <li key={entrant.isUser ? "you" : entrant.name}>
      <button type="button" className={styles.tableRow} data-self={entrant.isUser || undefined} data-rank={entrant.rank} onClick={() => onOpen(entrant)} aria-label={`${entrant.rank}, ${entrant.name}, ${entrant.points} points. See the team`}>
        <span className={styles.tableRank}>{entrant.rank}</span>
        <RivalAvatar name={entrant.name} size={32} src={entrant.isUser ? avatarSrc : undefined} highlight={entrant.isUser} />
        <span className={styles.rowCopy}><strong><span>{entrant.name}</span>{entrant.isUser ? <em>YOU</em> : null}</strong>{captainOf(entrant.team)}</span>
        {entrant.prize ? <span className={styles.tablePrize}><BrandIcon name="ozCoins" size={13} alt="" />{entrant.prize}</span> : null}
        <b className={styles.tablePoints}>{entrant.points}</b>
        <ChevronRightIcon size={15} aria-hidden="true" />
      </button>
    </li>)}
  </ol>;
}

function AllPlayers({ match, contest, table, mine, onOpen }: { match: SportMatch; contest: FantasyContest; table: RankedEntrant[]; mine: ReadonlySet<string>; onOpen: (player: FantasyPlayer) => void }) {
  const rows = useMemo(() => contest.players
    .map((player) => ({ player, points: playerPoints(player), share: Math.round((table.filter((entrant) => entrant.team.picks.includes(player.id)).length / table.length) * 100) }))
    .sort((a, b) => b.points - a.points || b.share - a.share || a.player.name.localeCompare(b.player.name)), [contest.players, table]);
  return <ul className={styles.table} aria-label="Every player's points">
    {rows.map(({ player, points, share }) => <li key={player.id}>
      <button type="button" className={styles.tableRow} onClick={() => onOpen(player)}>
        <Shirt kit={contest.kits[player.side]} number={player.number} className={styles.rowShirt} />
        <span className={styles.rowCopy}><strong><span>{player.name}</span>{mine.has(player.id) ? <em>YOURS</em> : null}</strong><small>{teamOf(player, match).shortName} · {player.position} · {player.line ? `picked by ${share}%` : "did not play"}</small></span>
        <b className={styles.tablePoints}>{points}</b>
        <ChevronRightIcon size={15} aria-hidden="true" />
      </button>
    </li>)}
  </ul>;
}

function PointsSheet({ player, match, contest, team }: { player: FantasyPlayer; match: SportMatch; contest: FantasyContest; team?: FantasyTeam }) {
  const rows = pointsBreakdown(player);
  const base = playerPoints(player);
  const armband = team ? armbandOf(team, player.id) : null;
  return <div className={styles.points}>
    <header>
      <Shirt kit={contest.kits[player.side]} number={player.number} className={styles.chosenShirt} />
      <span className={styles.rowCopy}><strong>{player.name}</strong><small>{teamOf(player, match).name} · {player.line ? `${player.line.min} minutes` : "Did not play"}</small></span>
    </header>
    {rows.length ? <ul>{rows.map((row) => <li key={row.label}><span>{row.label}{row.amount ? <small>{row.amount}</small> : null}</span><b data-minus={row.points < 0 || undefined}>{signed(row.points)}</b></li>)}</ul>
      : <p>{player.line ? "Nothing scored." : "Stayed on the bench, so no points."}</p>}
    {armband ? <p className={styles.pointsArmband}><span>{armband === "captain" ? "Captain 2×" : "Vice-captain 1.5×"}</span><b>{signed(withArmband(base, armband) - base)}</b></p> : null}
    <p className={styles.pointsTotal}><span>Total</span><b>{withArmband(base, armband)}</b></p>
  </div>;
}
