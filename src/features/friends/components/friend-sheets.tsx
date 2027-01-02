"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { CopyIcon } from "@statoz/design-system/web";
import { friendFace, friendLevel, Vs } from "@/features/duels/components/parts";
import { shareResult } from "@/features/games/daily/share";
import { resolveRival } from "@/features/leaderboard/roster";
import { Oz } from "@/features/matches/match-page/covers";
import { usePlayerStanding } from "@/features/profile/state/player-standing";
import { useProfileIdentity } from "@/features/profile/state/profile-identity";
import { Face, Key, Modal, SmallKey } from "@/shared/ui";
import { normaliseTag } from "@/shared/utils";

import { askFriend, friendshipWith, useFriends } from "../state/friends-store";
import { inviteCoins, inviteLink, noteInviteSent, welcomeFriend } from "../state/referral-store";
import s from "./friends.module.css";

/** Copies, and says so for a moment. */
function useCopy(text: string): [copied: boolean, copy: () => void] {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);
  return [copied, () => void navigator.clipboard?.writeText(text).then(() => setCopied(true), () => undefined)];
}

export function AddSheet({ onClose }: { onClose: () => void }) {
  const field = useId(), friends = useFriends(), code = useProfileIdentity().playerTag ?? "";
  const [typed, setTyped] = useState("");
  const [copied, copy] = useCopy(code), input = useRef<HTMLInputElement>(null);
  // With a mouse you type at once. On a phone the keyboard waits until it is asked for.
  useEffect(() => { if (window.matchMedia("(pointer: fine)").matches) input.current?.focus(); }, []);
  const query = typed.trim(), own = code !== "" && normaliseTag(query) === normaliseTag(code);
  const found = query.length > 1 && !own ? resolveRival(query) : undefined, stands = found && friendshipWith(friends, found.name);
  return (
    <Modal title="Add a friend" onClose={onClose}>
      <div className={s.adding}>
        <label htmlFor={field}>Name or friend code</label>
        <span className={s.field} data-found={found ? true : undefined}><input ref={input} id={field} type="text" value={typed} onChange={(event) => setTyped(event.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} /></span>
        <div className={s.found} role="status">
          {found ? (
            <div><Face src={friendFace(found.name)} size={48} level={friendLevel(found.name)} /><b>{found.name}</b>{stands === "friends" ? <em>Your friend</em> : stands === "sent" ? <em>Request sent</em> : <SmallKey onPress={() => askFriend(found.name)} label={stands === "asked" ? `Accept ${found.name}` : `Send ${found.name} a friend request`}>{stands === "asked" ? "Accept" : "Add"}</SmallKey>}</div>
          ) : own ? <p>That’s your own code</p> : query.length > 2 ? <p>No one by that name</p> : null}
        </div>
        <div className={s.code}><span><small>Your code</small><b>{code}</b></span><SmallKey onPress={copy} label="Copy your code">{copied ? "Copied" : "Copy"}</SmallKey></div>
      </div>
    </Modal>
  );
}

/** An empty seat: somebody is still to take it. */
export const Seat = ({ size }: { size: number }) => (
  <span className={s.seat} style={{ width: size, height: size }}>
    <svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 22c11 0 18 8 18 20 0 8-3 15-8 19v7c11 3 25 7 29 19l3 13H8l3-13c4-12 18-16 29-19v-7c-5-4-8-11-8-19 0-12 7-20 18-20z" fill="#0a1428" /><path d="M50 22c11 0 18 8 18 20 0 8-3 15-8 19v7c11 3 25 7 29 19l3 13h-6l-3-11c-4-11-18-14-27-17V58c5-4 8-10 8-17 0-10-6-17-14-19z" fill="#2c5f9a" /></svg>
  </span>
);

/** A ticket for two: you on one side, a seat on the other, and a stub to tear. */
function TicketForTwo({ them, name, stub, run = 0 }: { them: ReactNode; name: string; stub: ReactNode; /** How often it has been sent. */ run?: number }) {
  const you = usePlayerStanding();
  return (
    <div className={s.pass}>
      <div key={run} data-sent={run ? true : undefined}>
        <span><Face src={you.avatarSrc} size={92} you level={you.level} /><b>{you.displayName}</b></span><Vs size={28} /><span>{them}<b>{name}</b></span>
      </div>
      <div>{stub}</div>
    </div>
  );
}

/** The ticket, what it is worth, and the way to send it. */
export function Invite() {
  const code = useProfileIdentity().playerTag ?? "";
  const [copied, copy] = useCopy(code), [run, setRun] = useState(0);
  async function share() {
    if (await shareResult(`Duel me on StatOz Sports: ${inviteLink(code)}`) === "failed") return;
    noteInviteSent();
    setRun(run + 1);
  }
  return (
    <div className={s.invite}>
      <TicketForTwo run={run} them={<Seat size={92} />} name="Your friend" stub={<><b>{code}</b><button type="button" aria-label="Copy your code" data-done={copied || undefined} onClick={copy}><CopyIcon size={18} aria-hidden /><span role="status">{copied ? "Copied" : "Copy"}</span></button></>} />
      <p>You get <b>{inviteCoins}<Oz /></b> when they join</p>
      <Key onPress={() => void share()}>Share</Key>
    </div>
  );
}

export const InviteSheet = ({ onClose }: { onClose: () => void }) => <Modal title="Bring a friend" onClose={onClose}><div className={s.inviteSheet}><Invite /></div></Modal>;

/** The day they join: the seat is taken and the stub pays. It is yours however you leave. */
export function JoinedSheet({ name, onClose, onDuel }: { name: string; onClose: () => void; onDuel: () => void }) {
  const leave = (next: () => void) => { next(); welcomeFriend(name); };
  return (
    <Modal title={`${name} joined`} onClose={() => leave(onClose)}>
      <div className={s.inviteSheet}>
        <div className={s.invite} data-joined>
          <TicketForTwo them={<span className={s.taken}><Seat size={92} /><Face src={friendFace(name)} size={92} /></span>} name={name} stub={<strong>+{inviteCoins}<Oz /></strong>} />
          <Key onPress={() => leave(onDuel)}>Duel {name}</Key>
        </div>
      </div>
    </Modal>
  );
}
