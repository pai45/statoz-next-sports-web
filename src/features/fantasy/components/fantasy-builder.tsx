"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { AdaptiveDrawer, ArrowLeftIcon, AutoAwesomeIcon, ConfirmDialog, DeleteIcon, FilterChips, LightbulbIcon, SwapHorizIcon } from "@statoz/design-system/web";
import { Button } from "@/design-system/components/actions/button/button";
import {
  changeFormation, countFrom, creditsSpent, emptyTeam, fantasyBudget, fantasyEntryFee, fillTeam, formationOrder, giveArmband, indexPlayers,
  maxFromOneTeam, pickedPlayers, placePlayer, slotPositions, swapSlots, teamProblem, teamSize,
  type FantasyContest, type FantasyPlayer, type FantasyTeam,
} from "@/domain/fantasy";
import type { SportMatch } from "@/domain/matches";
import { AuthBoundary } from "@/features/auth";
import { useEconomy } from "@/features/economy";
import { TeamBadge } from "@/features/matches/components/team-badge";
import { formatInt } from "@/shared/utils/format";

import { plateName, positionNames, seasonLine, teamOf } from "../labels";
import { discardDraft, sameTeam, saveDraft, submitTeam, useFantasy } from "../state/fantasy-store";
import { useWide } from "../use-wide";
import { FantasyPitch } from "./fantasy-pitch";
import { FantasyRules } from "./fantasy-rules";
import { LockTime } from "./lock-time";
import { PlayerList } from "./player-list";
import { Shirt } from "./shirt";
import styles from "./fantasy.module.css";

type Notice = { text: string; undo?: FantasyTeam };

export function FantasyBuilderScreen({ match, contest }: { match: SportMatch; contest: FantasyContest }) {
  return <AuthBoundary intent="play fantasy" message="Log in to save your team and enter this match." returnTo={`/matches/${match.id}/fantasy`} fullScreen>
    <Builder match={match} contest={contest} />
  </AuthBoundary>;
}

function Builder({ match, contest }: { match: SportMatch; contest: FantasyContest }) {
  const router = useRouter();
  const wide = useWide();
  const { hydrated, entries } = useFantasy();
  const { coins } = useEconomy();
  const [slot, setSlot] = useState<number | null>(null);
  // A player chosen from the list while their line is full, waiting for someone to make way.
  const [incoming, setIncoming] = useState<FantasyPlayer | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [panel, setPanel] = useState<"rules" | "armbands" | "confirm" | null>(null);

  const index = useMemo(() => indexPlayers(contest.players), [contest.players]);
  const entry = entries[match.id];
  const team = useMemo(() => entry?.draft ?? emptyTeam(), [entry]);
  const entered = entry?.team;
  const matchHref = `/matches/${match.id}#fantasy`;

  const picked = pickedPlayers(team, index);
  const left = fantasyBudget - creditsSpent(team, index);
  const open = teamSize - picked.length;
  const problem = teamProblem(team, index);
  const unsaved = entered !== undefined && !sameTeam(entered, team);
  const shapes = useRef<HTMLDivElement>(null);
  const ready = hydrated && !entry?.result;

  // Keep the chosen formation in sight in its scrolling strip.
  useEffect(() => {
    const active = shapes.current?.querySelector<HTMLElement>("[aria-selected=true]");
    const strip = active?.parentElement;
    if (active && strip) strip.scrollLeft = active.offsetLeft - strip.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2;
  }, [ready, team.formation]);

  const stage = useRef<HTMLDivElement>(null);
  const lastSlot = useRef<number | null>(null);

  // A pick can remove the very row or spot that was focused. Carry on from the
  // next open spot's list, or from the spot just filled, not the page's top.
  useEffect(() => {
    if (slot !== null) lastSlot.current = slot;
    if (document.activeElement !== document.body || lastSlot.current === null) return;
    const next = slot === null ? `[data-slot="${lastSlot.current}"] button` : "aside li button";
    stage.current?.querySelector<HTMLElement>(next)?.focus({ preventScroll: true });
  }, [slot]);

  const slotPlayer = slot === null || !team.picks[slot] ? undefined : index.get(team.picks[slot]!);

  const choices = useMemo(() => (incoming ? swapSlots(team, index, incoming) : undefined), [incoming, index, team]);

  useEffect(() => {
    if (!incoming) return;
    const cancel = (event: KeyboardEvent) => { if (event.key === "Escape") setIncoming(null); };
    window.addEventListener("keydown", cancel);
    return () => window.removeEventListener("keydown", cancel);
  }, [incoming]);

  function change(next: FantasyTeam, message?: Notice) {
    saveDraft(match.id, next);
    setNotice(message ?? null);
    setIncoming(null);
  }

  function bringOn(player: FantasyPlayer, into: number) {
    const leaving = index.get(team.picks[into]!)!;
    change(placePlayer(team, into, player.id), { text: `${plateName(player)} in for ${plateName(leaving)}.`, undo: team });
  }

  /** Straight in when only one player can make way, otherwise the pitch asks who. */
  function offer(player: FantasyPlayer) {
    const slots = swapSlots(team, index, player);
    setSlot(null);
    if (slots.length === 1) bringOn(player, slots[0]);
    else setIncoming(player);
  }

  function tapSlot(at: number) {
    if (!incoming) setSlot(at);
    else if (choices?.includes(at)) bringOn(incoming, at);
    else setIncoming(null);
  }

  function pick(into: number, player: FantasyPlayer) {
    const swapped = team.picks[into] !== null;
    const next = placePlayer(team, into, player.id);
    change(next);
    if (swapped) { setSlot(null); return; }
    // Beside the pitch the list stays put, so move on to any open slot. In a
    // sheet, finish the line being filled and then show the pitch again.
    const slots = slotPositions(next.formation);
    const after = next.picks.flatMap((id, at) => (id === null ? [at] : []));
    setSlot(slot === null ? null : after.find((at) => slots[at] === slots[into]) ?? (wide ? after[0] : undefined) ?? null);
  }

  function remove(player: FantasyPlayer) {
    const at = team.picks.indexOf(player.id);
    change(placePlayer(team, at, null));
    setSlot(at);
  }

  function shape(formation: string) {
    const { team: next, dropped } = changeFormation(team, index, formation);
    setSlot(null);
    change(next, dropped.length ? { text: `${dropped.map(plateName).join(" and ")} left out to fit ${formation}.`, undo: team } : undefined);
  }

  function fill() {
    const next = fillTeam(team, index, Math.random);
    setSlot(null);
    if (next) change(next, { text: open === teamSize ? "Team picked for you." : `${open} ${open === 1 ? "player" : "players"} added.`, undo: team });
    else setNotice({ text: "No legal team fits around these players. Take one out and try again." });
  }

  function submit() {
    setPanel(null);
    const outcome = submitTeam(match, contest);
    if (outcome === "ok") router.push(matchHref);
    else setNotice({ text: outcome === "coins" ? `You need ${fantasyEntryFee} Oz to enter.` : outcome === "closed" ? "This match is closed." : "Finish your team first." });
  }

  const list = <PlayerList key={wide ? "wide" : slot ?? "none"} match={match} contest={contest} index={index} team={team} slot={slot}
    onPick={pick} onRemove={remove} onAnyPosition={wide ? () => setSlot(null) : undefined} creditsLeft={wide ? undefined : left + (slotPlayer?.price ?? 0)}
    onSwap={offer} incoming={incoming?.id} />;
  const actions = slotPlayer ? <PlayerActions player={slotPlayer} match={match} contest={contest} team={team}
    onArmband={(armband) => change(giveArmband(team, armband, slotPlayer.id))} onRemove={() => remove(slotPlayer)} /> : null;
  const poor = !entered && coins < fantasyEntryFee;
  const named = (id: string | null) => (id && index.get(id) ? plateName(index.get(id)!) : "");
  // The line above the buttons is always there, so a message never moves the pitch.
  const hint = unsaved ? "Changes not saved yet" : open ? `${(left / open).toFixed(1)} credits for each player left`
    : problem ? "Captain scores 2×, vice-captain 1.5×"
    : poor ? `You need ${fantasyEntryFee} Oz to enter and have ${formatInt(coins)}`
    : `Captain ${named(team.captainId)} · Vice ${named(team.viceId)}`;
  const line = slot === null ? null : slotPositions(team.formation).flatMap((position, at) => (position === slotPositions(team.formation)[slot] ? [at] : []));

  const dock = <footer className={styles.dock}>
    <p className={styles.notice} role="status"><span>{incoming ? <>Who makes way for <b>{plateName(incoming)}</b>?</> : poor && !problem ? hint : notice?.text ?? hint}</span>{incoming ? <button type="button" onClick={() => setIncoming(null)}>Cancel</button> : notice?.undo ? <button type="button" onClick={() => { const { undo } = notice; if (undo) change(undo); }}>Undo</button>
      : unsaved && !notice ? <button type="button" onClick={() => { setSlot(null); discardDraft(match.id); }}>Discard</button> : null}</p>
    <div className={styles.dockActions}>
      {open ? <Button variant="tonal" onClick={fill} leadingIcon={<AutoAwesomeIcon size={16} />}>Auto-fill</Button>
        : <Button variant="tonal" onClick={() => setPanel("armbands")}>Captain</Button>}
      {open ? <Button disabled fullWidth>Pick {open} more</Button>
        : problem === "captain" || problem === "vice" ? <Button fullWidth onClick={() => setPanel("armbands")}>{problem === "captain" ? "Choose a captain" : "Choose a vice-captain"}</Button>
        : entered ? unsaved ? <Button fullWidth glow onClick={submit}>Save team</Button> : <Button fullWidth href={matchHref}>Done</Button>
        : poor ? <Button fullWidth href="/shop?tab=coins">Get coins</Button>
        : <Button fullWidth glow onClick={() => setPanel("confirm")}>Enter for {fantasyEntryFee} Oz</Button>}
    </div>
  </footer>;

  return <div className={styles.screen}>
    <header className={styles.topBar}>
      <Link href={matchHref} className={styles.back} aria-label="Back to the match"><ArrowLeftIcon size={22} aria-hidden="true" /></Link>
      <div className={styles.fixture}>
        <TeamBadge team={match.home} size={32} />
        <div><h1><span className="sr-only">Fantasy team for </span>{match.home.shortName}<small>v</small>{match.away.shortName}</h1><p><LockTime match={match} plain /></p></div>
        <TeamBadge team={match.away} size={32} />
      </div>
      <button type="button" className={styles.iconButton} onClick={() => setPanel("rules")}><LightbulbIcon size={18} aria-hidden="true" /><span>How it works</span></button>
    </header>

    {ready ? <div ref={stage} className={styles.stage}>
      <div className={styles.board}>
        <dl className={styles.status}>
          <div><dt>Credits left</dt><dd data-warn={left < 0 || undefined}>{left.toFixed(1)}</dd><span className={styles.purse} aria-hidden="true"><i style={{ transform: `scaleX(${Math.max(0, Math.min(1, left / fantasyBudget))})` }} /></span></div>
          {(["home", "away"] as const).map((side) => {
            const count = countFrom(team, index, side);
            return <div key={side} style={{ "--club": contest.kits[side][0] } as CSSProperties}><dt>{match[side].shortName}</dt><dd>{count}<small>/{maxFromOneTeam}</small></dd>
              <span className={styles.pips} aria-hidden="true">{Array.from({ length: maxFromOneTeam }, (_, at) => <i key={at} data-on={at < count || undefined} />)}</span></div>;
          })}
        </dl>
        <div ref={shapes} className={styles.shapeRow}>
          <FilterChips label="Formation" className={styles.shapes} options={formationOrder} selected={team.formation} onSelect={shape} />
          <button type="button" className={styles.iconButton} disabled={!picked.length} onClick={() => { setSlot(null); change(emptyTeam(team.formation), { text: "Team cleared.", undo: team }); }}><DeleteIcon size={16} aria-hidden="true" /><span>Clear</span></button>
        </div>
        <FantasyPitch match={match} contest={contest} index={index} team={team} activeSlot={slot} choices={choices} onSlot={tapSlot} label={`Your team, ${team.formation}`} />
        {wide ? null : dock}
      </div>
      {wide ? <aside className={styles.side} aria-label="Players">
        <div className={styles.sideScroll}>{actions}{list}</div>
        {dock}
      </aside> : null}
    </div> : hydrated ? <div className={styles.closed}><p>This match is finished.</p><Button href={matchHref}>See your points</Button></div> : null}

    {wide ? null : <AdaptiveDrawer open={slot !== null} onClose={() => setSlot(null)} title={slotPlayer ? "Change player" : slot === null || !line ? "Players" : `${positionNames[slotPositions(team.formation)[slot]][1]} ${line.filter((at) => team.picks[at]).length}/${line.length}`}>
      {slot === null ? null : <>{actions}{list}</>}
    </AdaptiveDrawer>}
    <AdaptiveDrawer open={panel === "armbands"} onClose={() => setPanel(null)} title="Captain and vice">
      {panel === "armbands" ? <ArmbandList match={match} contest={contest} players={picked} team={team} onChange={change} onDone={() => setPanel(null)} /> : null}
    </AdaptiveDrawer>
    <FantasyRules open={panel === "rules"} onClose={() => setPanel(null)} />
    <ConfirmDialog open={panel === "confirm"} title={`Enter for ${fantasyEntryFee} Oz?`} confirmLabel="Enter" cancelLabel="Not yet"
      message={`Your balance goes from ${formatInt(coins)} to ${formatInt(coins - fantasyEntryFee)} Oz. You can change your team for free until kick-off.`}
      onConfirm={submit} onCancel={() => setPanel(null)} />
  </div>;
}

function PlayerActions({ player, match, contest, team, onArmband, onRemove }: {
  player: FantasyPlayer; match: SportMatch; contest: FantasyContest; team: FantasyTeam; onArmband: (armband: "captain" | "vice") => void; onRemove: () => void;
}) {
  return <section className={styles.chosen} aria-label={player.name}>
    <div>
      <Shirt kit={contest.kits[player.side]} number={player.number} className={styles.chosenShirt} />
      <span className={styles.rowCopy}><strong>{player.name}</strong><small>{teamOf(player, match).name} · {positionNames[player.position][0]}</small><small>{seasonLine(player)}</small></span>
      <span className={styles.rowPrice}>{player.price.toFixed(1)}</span>
    </div>
    <div className={styles.chosenActions}>
      <button type="button" aria-pressed={team.captainId === player.id} onClick={() => onArmband("captain")}><b>C</b>Captain 2×</button>
      <button type="button" aria-pressed={team.viceId === player.id} onClick={() => onArmband("vice")}><b>V</b>Vice 1.5×</button>
      <button type="button" onClick={onRemove}><DeleteIcon size={15} aria-hidden="true" />Remove</button>
    </div>
    <h3 className={styles.listHeading}><SwapHorizIcon size={14} aria-hidden="true" />Swap for</h3>
  </section>;
}

function ArmbandList({ match, contest, players, team, onChange, onDone }: {
  match: SportMatch; contest: FantasyContest; players: FantasyPlayer[]; team: FantasyTeam; onChange: (team: FantasyTeam) => void; onDone: () => void;
}) {
  return <div className={styles.armbands}>
    <p>Captain scores 2×, vice-captain 1.5×.</p>
    <ul>
      {[...players].sort((a, b) => b.price - a.price).map((player) => <li key={player.id}>
        <Shirt kit={contest.kits[player.side]} number={player.number} className={styles.rowShirt} />
        <span className={styles.rowCopy}><strong>{player.name}</strong><small>{teamOf(player, match).shortName} · {seasonLine(player, 2)}</small></span>
        <button type="button" data-armband="captain" aria-pressed={team.captainId === player.id} aria-label={`Make ${player.name} captain`} onClick={() => onChange(giveArmband(team, "captain", player.id))}>C</button>
        <button type="button" data-armband="vice" aria-pressed={team.viceId === player.id} aria-label={`Make ${player.name} vice-captain`} onClick={() => onChange(giveArmband(team, "vice", player.id))}>V</button>
      </li>)}
    </ul>
    <div className={styles.sheetFoot}><Button fullWidth disabled={!team.captainId || !team.viceId} onClick={onDone}>Done</Button></div>
  </div>;
}
