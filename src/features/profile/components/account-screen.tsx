"use client";

import { useState, type ReactNode } from "react";

import { AutoAwesomeIcon, ChatBubbleIcon, EditIcon, HeadsetIcon, LockIcon, LogoutIcon, MenuBookIcon, ScheduleIcon, VerifiedUserIcon } from "@statoz/design-system/web";
import Link from "next/link";
import { loginHref, signOut, useAuthSession } from "@/features/auth";
import { clock12, clock24 } from "@/features/matches/clock-format";
import { useBrowserTimeZone } from "@/features/matches/use-browser-time-zone";
import { ClubCrest } from "@/features/onboarding/components/club-crest";
import { Bust } from "@/features/shop/components/spotlight";
import { isMuted, keepMuted } from "@/features/shop/lib/buy-sound";
import { useWorn } from "@/features/shop/hooks/use-worn";
import { clubByKey } from "@/mocks/onboarding/followable-leagues";
import { isStill, keepStill, useClock } from "@/shared/hooks";
import { Ask, Key, Modal, Quiet, Row, Title } from "@/shared/ui";

import { placeName } from "../data/time-zones";
import { longestName } from "../data/names";
import { usePassLook } from "../state/use-pass-look";
import { saveName, useIsHydrated, useProfileIdentity } from "../state/profile-identity";
import { playerDisplayName } from "../state/player-standing";
import { SmallPass } from "./pass-card";
import { Ghost, Switch, Tile } from "./parts";
import { ProfileTabPage, Two } from "./profile-page";
import { Nameplate, Plinth, Stage, Thing } from "./stage";
import s from "./account.module.css";

/** Who you are here, how the site behaves for you, and the way to us. */
export function AccountScreen() {
  const ready = useIsHydrated(), { status, email } = useAuthSession();
  return (
    <ProfileTabPage tab="account">
      {!ready || status === "hydrating" ? <Two stage={<Stage label="Loading"><Thing top={34}><span className={s.nopass} /></Thing><Plinth id="pass-wait" /></Stage>}><div className={s.waiting} aria-busy="true"><Ghost height={18} width={80} /><Ghost height={62} /><Ghost height={62} /></div></Two>
        : status === "guest" ? <Account key="guest" /> : <Account key={email} email={email} />}
    </ProfileTabPage>
  );
}

/** Without an email they are a guest, who can still set how the site behaves. Each player gets their own: a pop-up one of them opened goes when they do. */
function Account({ email }: { email?: string | null }) {
  const [open, setOpen] = useState<"name" | "out" | null>(null), member = email !== undefined;
  const { displayName, clubs } = useProfileIdentity(), mine = clubs.flatMap((key) => clubByKey(key) ?? []);
  return (
    <>
      <Two stage={member ? <MyPass email={email} /> : <NoPass />}>
        {member ? (
          <section>
            <Title>You</Title>
            <ul className={s.rows}>
              <Row mark={<Tile><EditIcon size={22} /></Tile>} title="Name" note={displayName || "Not chosen yet"} onPress={() => setOpen("name")} />
              <Row mark={mine.length ? mine.slice(0, 3).map((club) => <ClubCrest key={club.key} club={club} size={32} />) : <Tile><AutoAwesomeIcon size={22} /></Tile>} title="Clubs" note={mine.length > 2 ? `${mine[0].name} and ${mine.length - 1} more` : mine.map(({ name }) => name).join(" and ") || "Choose your first"} href="/profile/clubs" />
            </ul>
          </section>
        ) : null}
        <section>
          <Title>StatOz</Title>
          <ul className={s.rows}><Times /><Sound /><MovingLights /></ul>
        </section>
        <section>
          <Title>Help</Title>
          <ul className={s.rows}>
            <Row mark={<Tile><MenuBookIcon size={22} /></Tile>} title="How to play" href="/how-to-play" />
            <Row mark={<Tile><ChatBubbleIcon size={22} /></Tile>} title="Talk to us" href="/profile/talk-to-statoz" />
          </ul>
        </section>
        <section>
          <Title>Private</Title>
          <ul className={s.rows}>
            {member ? <Row mark={<Tile><LockIcon size={22} /></Tile>} title="Your data" href="/profile/data" /> : null}
            <Row mark={<Tile><VerifiedUserIcon size={22} /></Tile>} title="Terms and privacy" end={<span className={s.law}><a href="https://www.statoz.in/termsAndConditions" target="_blank" rel="noreferrer">Terms</a><a href="https://www.statoz.in/privacyPolicy" target="_blank" rel="noreferrer">Privacy</a></span>} />
          </ul>
        </section>
        {member ? <div className={s.leave}><Quiet onPress={() => setOpen("out")}><LogoutIcon size={20} aria-hidden />Log out</Quiet></div> : null}
      </Two>
      {open === "name" ? <NameEditor onClose={() => setOpen(null)} /> : null}
      {open === "out" ? <Modal title="Log out?" size="dialog" onClose={() => setOpen(null)} footer={<><Key onPress={signOut}>Log out</Key><Quiet onPress={() => setOpen(null)}>Stay</Quiet></>}><Ask><p>Everything will be here when you come back.</p></Ask></Modal> : null}
    </>
  );
}

function MyPass({ email }: { email: string | null }) {
  const { look } = usePassLook();
  return <Stage label="Your pass"><Thing top={34}><Link href="/profile/pass" className={s.pass} aria-label="Open your pass"><SmallPass look={look} /></Link></Thing><Plinth id="pass" /><p className={s.mail}>{email}</p></Stage>;
}
function NoPass() {
  const { avatar } = useWorn();
  return <Stage label="You"><Thing top={34}><span className={s.guest}><Bust avatarId={avatar} frameId={null} /></span></Thing><Plinth id="pass" /><div className={s.login}><Key href={loginHref("/profile/account")}>Log in</Key></div></Stage>;
}

/* ---- How the site behaves ---- */

function Times() {
  const { timeZoneId, clock } = useProfileIdentity(), zone = useBrowserTimeZone(), now = useClock();
  const time = now === null ? "" : new Intl.DateTimeFormat("en-GB", { ...(clock === "12" ? clock12 : clock24), timeZone: zone }).format(now);
  return <Row mark={<Tile><ScheduleIcon size={22} /></Tile>} title="Match times" note={`${placeName(timeZoneId)}${time ? `, now ${time}` : ""}`} href="/profile/times" />;
}

const Setting = ({ icon, title, note, on, onFlip }: { icon: ReactNode; title: string; note?: string; on: boolean; onFlip: () => void }) => <Row mark={<Tile>{icon}</Tile>} title={title} note={note} end={<Switch on={on} label={title} onFlip={onFlip} />} />;

function Sound() {
  const [on, setOn] = useState(() => !isMuted());
  return <Setting icon={<HeadsetIcon size={22} />} title="Sound" note="When you get something" on={on} onFlip={() => { keepMuted(on); setOn(!on); }} />;
}
function MovingLights() {
  const [on, setOn] = useState(() => !isStill());
  return <Setting icon={<AutoAwesomeIcon size={22} />} title="Moving lights" on={on} onFlip={() => { keepStill(on); setOn(!on); }} />;
}

/* ---- Your name ---- */

/** The plate shows it as it will be, while they type. */
function NameEditor({ onClose }: { onClose: () => void }) {
  const { displayName } = useProfileIdentity(), [name, setName] = useState(displayName), next = name.trim();
  function save() {
    if (!next) return;
    saveName(next);
    onClose();
  }
  return (
    <Modal title="Your name" size="dialog" onClose={onClose} footer={<Key disabled={!next || next === displayName} onPress={save}>Save</Key>}>
      <form className={s.naming} onSubmit={(event) => { event.preventDefault(); save(); }}>
        <Nameplate name={next || playerDisplayName} />
        <label className={s.field}><input aria-label="Your name" value={name} maxLength={longestName} autoComplete="nickname" autoCapitalize="words" spellCheck={false} enterKeyHint="done" onChange={(event) => setName(event.target.value)} /></label>
        <p role="status">{next ? "Everybody sees this name" : "You need a name"}</p>
      </form>
    </Modal>
  );
}
