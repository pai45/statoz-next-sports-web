"use client";

import { useLayoutEffect, useRef, type CSSProperties } from "react";

import { CheckIcon } from "@statoz/design-system/web";
import { armbandOf, formationRows, playerPoints, slotPositions, withArmband, type FantasyContest, type FantasyPlayer, type FantasyTeam, type PlayerIndex } from "@/domain/fantasy";
import type { SportMatch } from "@/domain/matches";

import { plateName, positionNames, teamOf } from "../labels";
import { pitchSpots, type Spot } from "../pitch-layout";
import { EmptyShirt, Shirt } from "./shirt";
import { Stadium } from "./stadium";
import styles from "./fantasy.module.css";

/** Points that stand out on the pitch. */
const bigHaul = 10;
const dropMs = 280;
const staggerMs = 38;

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Players walk to their new place when the shape changes, and drop in when they
 * join. Worked out from the layout itself, so nothing has to be measured.
 */
function useMovement(team: FantasyTeam, spots: Spot[]) {
  const pitch = useRef<HTMLElement>(null);
  const before = useRef<Map<string, Spot>>(new Map());
  useLayoutEffect(() => {
    const was = before.current;
    const now = new Map(team.picks.flatMap((id, slot) => (id ? [[id, spots[slot]] as const] : [])));
    before.current = now;
    const box = pitch.current;
    if (!box || still()) return;
    const marker = (id: string) => box.querySelector<HTMLElement>(`[data-player="${id}"]`);
    const joining = [...now.keys()].filter((id) => !was.has(id));
    // One shared length, each moving in their own part of it. Separate delays and
    // endings would make the page redraw on nearly every frame.
    const whole = (joining.length - 1) * staggerMs + dropMs;
    joining.forEach((id, at) => {
      const above = { opacity: 0, transform: "translateY(-26px) scale(1.2)" };
      const landed = { opacity: 1, transform: "none" };
      const start = at * staggerMs;
      marker(id)?.animate([above, { ...above, offset: start / whole, easing: "ease-out" }, { ...landed, offset: (start + dropMs) / whole }, landed], { duration: whole });
    });
    for (const [id, spot] of now) {
      const from = was.get(id);
      if (!from || from === spot) continue;
      const [x, y] = [((from.x - spot.x) * box.clientWidth) / 100, ((from.y - spot.y) * box.clientHeight) / 100];
      marker(id)?.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }], { duration: 460, easing: "cubic-bezier(.2,.8,.2,1)" });
    }
  }, [team.picks, spots]);
  return pitch;
}

/**
 * A team on the pitch, attack at the top. While building, every slot is a
 * button; afterwards each player shows what they scored.
 */
export function FantasyPitch({ match, contest, index, team, activeSlot, choices, showPoints = false, hidden, latest, shared, onSlot, onPlayer, label }: {
  match: SportMatch;
  contest: FantasyContest;
  index: PlayerIndex;
  team: FantasyTeam;
  activeSlot?: number | null;
  /** While someone waits to come in: the slots they could take. The rest step back. */
  choices?: number[];
  showPoints?: boolean;
  /** Players whose points are still to be called out. */
  hidden?: ReadonlySet<string>;
  /** The player whose points were just called out. */
  latest?: string;
  /** Players to tick, such as the ones a rival also picked. */
  shared?: ReadonlySet<string>;
  onSlot?: (slot: number) => void;
  onPlayer?: (player: FantasyPlayer) => void;
  label: string;
}) {
  const positions = slotPositions(team.formation);
  const spots = pitchSpots(team.formation);
  const pitch = useMovement(team, spots);

  return <section ref={pitch} className={styles.pitch} aria-label={label}>
    <Stadium home={contest.kits.home[0]} away={contest.kits.away[0]} />
    <ul className={styles.players}>
      {formationRows(team.formation).reverse().flat().map((slot) => {
        const player = team.picks[slot] ? index.get(team.picks[slot]!) : undefined;
        const { x, y, width, scale } = spots[slot];
        const place = { left: `${x}%`, top: `${y}%`, "--room": width, "--near": scale } as CSSProperties;
        const away = choices && !choices.includes(slot);
        return <li key={player?.id ?? slot} style={place} data-slot={slot} data-player={player?.id} data-dim={away || (latest && player && hidden?.has(player.id)) || undefined}>
          {player
            ? <PlayerMarker player={player} match={match} contest={contest} team={team} showPoints={showPoints} hidden={hidden?.has(player.id)} latest={latest === player.id} shared={shared?.has(player.id)}
              active={activeSlot === slot || Boolean(choices?.includes(slot))} onClick={onSlot ? () => onSlot(slot) : onPlayer ? () => onPlayer(player) : undefined} />
            : <button type="button" className={styles.marker} data-empty data-active={activeSlot === slot || undefined} onClick={() => onSlot?.(slot)} disabled={!onSlot}
              aria-label={`Add a ${positionNames[positions[slot]][0].toLowerCase()}`}>
              <span className={styles.shirtWrap}><EmptyShirt className={styles.emptyShirt} /></span>
              <span className={styles.plate} aria-hidden="true"><b>{positions[slot]}</b></span>
            </button>}
        </li>;
      })}
    </ul>
  </section>;
}

function PlayerMarker({ player, match, contest, team, showPoints, hidden, latest, shared, active, onClick }: {
  player: FantasyPlayer; match: SportMatch; contest: FantasyContest; team: FantasyTeam; showPoints: boolean; hidden?: boolean; latest: boolean; shared?: boolean; active: boolean; onClick?: () => void;
}) {
  const armband = armbandOf(team, player.id);
  const points = withArmband(playerPoints(player), armband);
  const spoken = [player.name, positionNames[player.position][0].toLowerCase(), teamOf(player, match).name, armband === "captain" ? "captain" : armband === "vice" ? "vice-captain" : "",
    hidden ? "" : showPoints ? `${points} points` : `${player.price} credits`, shared ? "also in your team" : ""].filter(Boolean).join(", ");
  const content = <>
    <span className={styles.shirtWrap} data-armband={armband ?? undefined}>
      <Shirt kit={contest.kits[player.side]} number={player.number} className={styles.shirt} />
      {armband ? <span className={styles.armband} data-armband={armband}>{armband === "captain" ? "C" : "V"}</span> : null}
      {shared ? <span className={styles.shared}><CheckIcon size={11} /></span> : null}
    </span>
    <span className={styles.plate}><b>{plateName(player)}</b>{showPoints
      ? <small key={hidden ? "wait" : "out"} data-points={hidden ? "wait" : points >= bigHaul ? "big" : points <= 0 ? "none" : "some"}>{hidden ? "–" : points}</small>
      : <small>{player.price.toFixed(1)}</small>}</span>
  </>;
  if (!onClick) return <span className={styles.marker} role="img" aria-label={spoken} data-latest={latest || undefined}>{content}</span>;
  return <button type="button" className={styles.marker} data-active={active || undefined} onClick={onClick} aria-label={spoken}>{content}</button>;
}
