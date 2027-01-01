"use client";

import { useAuthSession } from "@/features/auth";
import { useFriends } from "@/features/friends/state/friends-store";
import { todayKey } from "@/features/games/daily/day";
import { Quiet } from "@/features/games/shared/stage/stage";
import type { GameId } from "@/features/games/types";
import { avatarForName } from "@/mocks/onboarding";
import { Face } from "@/shared/ui";

import { duelIdFor, startDuel, useFriendDuels, type DuelOn } from "../store";
import s from "./duels.module.css";

/**
 * Under a quiz of today: press a face and the score you just got is your side
 * of a duel. One score does for as many friends as you like.
 */
export function DuelRow({ game }: { game: GameId }) {
  const { status } = useAuthSession();
  const { friends } = useFriends();
  const duels = useFriendDuels();
  if (status !== "authenticated" || !friends.length) return <Quiet href="/friends">Duel a friend</Quiet>;
  const on: DuelOn = { kind: "daily", game, day: todayKey() };
  const sent = friends.filter((name) => duels.some(({ id }) => id === duelIdFor(name, on)));
  return (
    <div className={s.send}>
      <p role="status">{sent.length ? `Sent. ${sent.length === 1 ? `${sent[0]}’s turn` : "Their turn"}` : "Duel a friend"}</p>
      <ul>
        {friends.map((name) => (
          <li key={name}>
            <button type="button" aria-label={`Duel ${name}`} aria-pressed={sent.includes(name)} disabled={sent.includes(name)} onClick={() => startDuel(name, on)}>
              <Face src={avatarForName(name).src} size={48} /><span>{name}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
