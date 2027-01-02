"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { CloseIcon } from "@statoz/design-system/web";
import { AuthBoundary } from "@/features/auth";
import { useDuelBook, type DuelView } from "@/features/duels/book";
import { DuelChooser } from "@/features/duels/components/duel-chooser";
import { DuelsNow } from "@/features/duels/components/duel-tickets";
import { friendFace, friendLevel, friendXp, Vs } from "@/features/duels/components/parts";
import { pastDuels, tallyWith, useDuelRecord, type PastDuel } from "@/features/duels/store";
import { Oz } from "@/features/matches/match-page/covers";
import { usePlayerStanding } from "@/features/profile/state/player-standing";
import { loadOrCreatePlayerTag, useProfileIdentity } from "@/features/profile/state/profile-identity";
import { rivalRoster } from "@/mocks/leaderboard";
import { publicAsset } from "@/shared/config";
import { useClock } from "@/shared/hooks";
import { Face, Head, Key, Page, SmallKey, Title } from "@/shared/ui";
import { formatInt } from "@/shared/utils";

import { answerRequest, cancelRequest, friendshipWith, useFriends } from "../state/friends-store";
import { inviteCoins, isAnswered, useInvites } from "../state/referral-store";
import { FriendPage } from "./friend-page";
import { AddSheet, Invite, InviteSheet, JoinedSheet, Seat } from "./friend-sheets";
import s from "./friends.module.css";

/** Who wants to be your friend, the duels you have with the ones who are, all of them as a table, and the way to bring more. `?with=` is one friend's own page. */
export function FriendsScreen({ fantasy }: { /** The matches with a fantasy team still to pick. */ fantasy: readonly string[] }) {
  return (
    <AuthBoundary intent="see your friends" message="Log in to duel your friends" returnTo="/friends">
      <Friends fantasy={fantasy} />
    </AuthBoundary>
  );
}

type Over = "add" | "invite" | "joined" | { duel: string } | null;

function Friends({ fantasy }: { fantasy: readonly string[] }) {
  const known = useFriends(), { friends } = known, book = useDuelBook(), invites = useInvites(), now = useClock() ?? 0;
  const asked = useSearchParams().get("with"), one = asked !== null && friends.includes(asked) ? asked : null;
  const [over, setOver] = useState<Over>(null);
  // A duel opened here stays to be seen. One that was over before is in that friend's list.
  const [before] = useState(() => new Set(book.filter(({ state }) => state === "over").map(({ id }) => id)));
  // Your code is on the ticket and in the sheet, so it has to exist by now.
  useEffect(() => void loadOrCreatePlayerTag(), []);
  const active = book.filter(({ id, state }) => state !== "over" || !before.has(id));
  const newcomer = isAnswered(invites, now) ? rivalRoster.findLast(({ name }) => friendshipWith(known, name) === "none")?.name : undefined;
  const shown = over ?? (newcomer && !one ? "joined" : null);
  const duel = (name: string) => setOver({ duel: name }), close = () => setOver(null);

  return (
    <>
      {one ? <FriendPage key={one} name={one} onDuel={() => duel(one)} />
        : friends.length ? <List friends={friends} active={active} onDuel={duel} onAdd={() => setOver("add")} onInvite={() => setOver("invite")} />
        : <NoFriends onAdd={() => setOver("add")} onInvite={() => setOver("invite")} />}
      {shown === "add" ? <AddSheet onClose={close} />
        : shown === "invite" ? <InviteSheet onClose={close} />
        : shown === "joined" && newcomer ? <JoinedSheet name={newcomer} onClose={close} onDuel={() => duel(newcomer)} />
        : shown && typeof shown === "object" ? <DuelChooser friend={shown.duel} fantasy={fantasy} onClose={close} /> : null}
    </>
  );
}

const Plus = ({ size }: { size: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true"><path d="M12 4v16M4 12h16" /></svg>;
/** Your own sport's ground, as behind your XP. */
const useScene = () => ({ picture: publicAsset(`/assets/backgrounds/hub/${useProfileIdentity().primarySport ?? "football"}-wide.svg`) });

function List({ friends, active, onDuel, onAdd, onInvite }: { friends: readonly string[]; active: DuelView[]; onDuel: (name: string) => void; onAdd: () => void; onInvite: () => void }) {
  return (
    <Page wide scene={useScene()}>
      <div className={s.sheet}>
        <Head title="Friends" back="/profile" backLabel="Back to your profile" end={<button type="button" className={s.add} aria-label="Add a friend" onClick={onAdd}><Plus size={20} />Add</button>} />
        <div className={s.columns}>
          <div>
            <Requests />
            {active.length > 1 ? <Title>Duels</Title> : null}
            {active.length ? <DuelsNow views={active} /> : null}
            <Table friends={friends} active={active} onDuel={onDuel} />
            <BringStrip onOpen={onInvite} />
          </div>
          <aside><Title>Bring a friend</Title><Invite /></aside>
        </div>
      </div>
    </Page>
  );
}

/** Before anybody is a friend, one of you asks and the other says yes. Who asked you comes first; then the ones you wait for. */
function Requests() {
  const { received, sent } = useFriends();
  if (!received.length && !sent.length) return null;
  return (
    <section className={s.requests}>
      <Title>Requests</Title>
      <ul>
        {received.map((name) => (
          <Asking key={name} name={name} says="Wants to be friends" yours>
            <SmallKey onPress={() => answerRequest(name, true)} label={`Accept ${name}`}>Accept</SmallKey>
            <button type="button" aria-label={`Turn down ${name}`} onClick={() => answerRequest(name, false)}><CloseIcon size={20} aria-hidden /></button>
          </Asking>
        ))}
        {sent.map(({ name }) => (
          <Asking key={name} name={name} says="Request sent">
            <button type="button" aria-label={`Cancel your request to ${name}`} onClick={() => cancelRequest(name)}>Cancel</button>
          </Asking>
        ))}
      </ul>
    </section>
  );
}

const Asking = ({ name, says, yours, children }: { name: string; says: string; /** It is for you to answer. */ yours?: boolean; children: ReactNode }) => (
  <li data-yours={yours}><Face src={friendFace(name)} size={48} level={friendLevel(name)} /><span><b>{name}</b><small>{says}</small></span>{children}</li>
);

const day = 86_400_000;

function Table({ friends, active, onDuel }: { friends: readonly string[]; active: DuelView[]; onDuel: (name: string) => void }) {
  const you = usePlayerStanding(), past = pastDuels(useDuelRecord()), { since } = useFriends(), now = useClock();
  const rows = [...friends.map((name) => ({ name, xp: friendXp(name), you: false })), { name: "You", xp: you.totalXp, you: true }].sort((a, b) => b.xp - a.xp);
  return (
    <section>
      <Title>Table</Title>
      <ol className={s.table}>
        {rows.map((row, index) => {
          const waits = row.you ? undefined : active.find(({ friend, state }) => friend === row.name && (state === "yours" || state === "reveal"));
          const record = row.you ? null : recordWith(past, row.name, now !== null && now - (since[row.name] ?? -Infinity) < day);
          return (
            <li key={row.name} data-you={row.you || undefined}>
              <i>{index + 1}</i>
              {row.you ? <div><Face src={you.avatarSrc} size={48} you level={you.level} /><b>You</b></div>
                : <Link href={`/friends?with=${encodeURIComponent(row.name)}`}><Face src={friendFace(row.name)} size={48} level={friendLevel(row.name)} /><span><b>{row.name}</b><small data-tone={record!.tone}>{record!.text}</small></span></Link>}
              <em>{formatInt(row.xp)} XP</em>
              {row.you ? <span /> : waits ? <strong>{waits.state === "yours" ? "Your turn" : "Ready"}</strong> : <SmallKey onPress={() => onDuel(row.name)} label={`Duel ${row.name}`}>Duel</SmallKey>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** Your duels with somebody, from your side. */
function recordWith(past: readonly PastDuel[], name: string, isNew: boolean): { text: string; tone?: "hit" | "miss" } {
  const { won, lost, drawn } = tallyWith(past, name);
  if (won > lost) return { text: `${won}–${lost} to you`, tone: "hit" };
  if (lost > won) return { text: `${lost}–${won} to ${name}`, tone: "miss" };
  if (won || drawn) return { text: won ? `${won}–${lost}` : `${drawn} ${drawn === 1 ? "draw" : "draws"}` };
  return isNew ? { text: "New friend", tone: "hit" } : { text: "No duels yet" };
}

/** A guest pass, torn off along its side. A computer has room for the ticket itself. */
function BringStrip({ onOpen }: { onOpen: () => void }) {
  const { avatarSrc } = usePlayerStanding();
  return (
    <button type="button" className={s.bring} onClick={onOpen}>
      <span aria-hidden><Face src={avatarSrc} size={50} you /><Seat size={50} /></span><b>Bring a friend</b><em>{inviteCoins}<Oz /></em>
    </button>
  );
}

function NoFriends({ onAdd, onInvite }: { onAdd: () => void; onInvite: () => void }) {
  const { avatarSrc } = usePlayerStanding();
  return (
    <Page scene={useScene()}>
      <Head title="Friends" back="/profile" backLabel="Back to your profile" />
      <div className={s.nobody}>
        <div><Face src={avatarSrc} size={124} you /><Vs size={30} /><button type="button" aria-label="Add a friend" onClick={onAdd}><span><Plus size={44} /></span></button></div>
        <p>Five questions. Best score wins.</p>
        <Key onPress={onAdd}>Add a friend</Key>
        <Requests />
        <BringStrip onOpen={onInvite} />
      </div>
    </Page>
  );
}
