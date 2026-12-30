"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState, type CSSProperties } from "react";

import { BrandIcon, EditIcon, GroupsIcon, NoDataState, StadiumIcon } from "@statoz/design-system/web";
import { Button } from "@/design-system/components/actions/button/button";
import { fantasyBudget, fantasyEntryFee, fantasyPrizes, indexPlayers, pickedPlayers, teamSize, type FantasyContest, type FantasyPlayer } from "@/domain/fantasy";
import type { SportMatch } from "@/domain/matches";
import { useAuthSession } from "@/features/auth";
import { RivalAvatar } from "@/features/leaderboard/components/rank-parts";
import { usePlayerStanding } from "@/features/profile/state/player-standing";

import { plateName } from "../labels";
import { sameTeam, settleTeam, useFantasy } from "../state/fantasy-store";
import { FantasyPitch } from "./fantasy-pitch";
import { FantasyResults } from "./fantasy-results";
import { FantasyRules } from "./fantasy-rules";
import { LockTime } from "./lock-time";
import { Shirt } from "./shirt";
import { Stadium } from "./stadium";
import styles from "./fantasy.module.css";

/** Seen once a match, so it loads when an entered team is on screen. */
const loadFullTime = () => import("./full-time").then((file) => file.FullTime);
const FullTime = dynamic(loadFullTime);

/** The match page's fantasy view, opened from its Play tab: the invitation, then the entered team, then the points. */
export function MatchFantasyTab({ match, contest }: { match: SportMatch; contest?: FantasyContest }) {
  const session = useAuthSession();
  if (!contest) {
    return <NoDataState icon={GroupsIcon} spark={StadiumIcon} title={match.status === "scheduled" ? "Line-ups aren't out yet" : "No fantasy for this match"}
      message={match.status === "scheduled" ? "Fantasy opens when both teams are announced." : "Fantasy closes at kick-off. Pick an upcoming match to build a team."} />;
  }
  return <OpenTab match={match} contest={contest} signedIn={session.status === "authenticated"} />;
}

function OpenTab({ match, contest, signedIn }: { match: SportMatch; contest: FantasyContest; signedIn: boolean }) {
  const { entries, hydrated } = useFantasy();
  const standing = usePlayerStanding();
  const [whistle, setWhistle] = useState(false);
  const index = useMemo(() => indexPlayers(contest.players), [contest.players]);
  const entry = signedIn ? entries[match.id] : undefined;
  return <div className={styles.tab}>
    {!hydrated ? null
      : match.status === "finished" || entry?.result ? <FantasyResults match={match} contest={contest} entry={entry} />
      : entry?.team ? <Entered match={match} contest={contest} onFullTime={() => { settleTeam(match, contest, standing.displayName); setWhistle(true); }} />
      : <Invitation match={match} contest={contest} />}
    {whistle && entry?.result && entry.team ? <FullTime match={match} contest={contest} index={index} team={entry.team} result={entry.result} field={contest.rivals.length + 1} onDone={() => setWhistle(false)} /> : null}
  </div>;
}

/** The dearest starters, with both clubs shown. */
function stars(players: FantasyPlayer[]): FantasyPlayer[] {
  const dearest = players.filter((player) => player.starter).sort((a, b) => b.price - a.price);
  const [first, second] = dearest;
  const third = dearest.slice(2).find((player) => first.side !== second.side || player.side !== first.side) ?? dearest[2];
  return [second, first, third];
}

function Invitation({ match, contest }: { match: SportMatch; contest: FantasyContest }) {
  const { entries } = useFantasy();
  const [rules, setRules] = useState(false);
  const index = useMemo(() => indexPlayers(contest.players), [contest.players]);
  const shown = useMemo(() => stars(contest.players), [contest.players]);
  const draft = entries[match.id]?.draft;
  const started = draft ? pickedPlayers(draft, index).length : 0;
  return <section className={styles.invite}>
    <div className={styles.hero}>
      <Stadium home={contest.kits.home[0]} away={contest.kits.away[0]} />
      <ul aria-hidden="true">
        {shown.map((player, at) => <li key={player.id} className={styles.marker} style={{ "--near": at === 1 ? 1.25 : 1 } as CSSProperties}>
          <span className={styles.shirtWrap}><Shirt kit={contest.kits[player.side]} number={player.number} className={styles.shirt} /></span>
          <span className={styles.plate}><b>{plateName(player)}</b><small>{player.price.toFixed(1)}</small></span>
        </li>)}
      </ul>
    </div>
    <div className={styles.inviteHead}><h2>Build your XI</h2><LockTime match={match} /></div>
    <p className={styles.inviteText}>Pick {teamSize} from both teams with {fantasyBudget} credits. Real match stats score your points. <button type="button" onClick={() => setRules(true)}>How it works</button></p>
    <ol className={styles.prizes} aria-label="Prizes">
      {fantasyPrizes.map((prize, at) => <li key={prize} data-place={at + 1}><span>{["1st", "2nd", "3rd"][at]}</span><b><BrandIcon name="ozCoins" size={18} alt="" />{prize}</b></li>)}
    </ol>
    <Link className={styles.go} href={`/matches/${match.id}/fantasy`}>{started ? `Continue · ${started} of ${teamSize}` : "Build team"}</Link>
    <p className={styles.inviteFoot}><span>{fantasyEntryFee} Oz to enter</span><span className={styles.crowdIn}><span aria-hidden="true">{contest.rivals.slice(0, 4).map((rival) => <RivalAvatar key={rival.name} name={rival.name} size={24} />)}</span>{contest.rivals.length} teams in</span></p>
    <FantasyRules open={rules} onClose={() => setRules(false)} />
  </section>;
}

function Entered({ match, contest, onFullTime }: { match: SportMatch; contest: FantasyContest; onFullTime: () => void }) {
  const { entries } = useFantasy();
  useEffect(() => { void loadFullTime(); }, []);
  const index = useMemo(() => indexPlayers(contest.players), [contest.players]);
  const entry = entries[match.id];
  const team = entry.team!;
  return <section className={styles.entered}>
    <div className={styles.enteredHead}>
      <div><h2>You&apos;re in</h2><p>{sameTeam(entry.draft, team) ? `${team.formation} · ${contest.rivals.length + 1} teams in` : <em>Your last edit isn&apos;t saved</em>}</p></div>
      <LockTime match={match} />
    </div>
    <div className={styles.enteredActions}>
      <Button variant="tonal" href={`/matches/${match.id}/fantasy`} leadingIcon={<EditIcon size={16} />}>Edit</Button>
      <button type="button" className={styles.go} onClick={onFullTime}>Skip to full time</button>
    </div>
    <p className={styles.demoNote}>Demo: this match has been played, so you can see your points now. Your team locks when you skip.</p>
    <FantasyPitch match={match} contest={contest} index={index} team={team} label="Your entered team" />
  </section>;
}
