"use client";

import { useState } from "react";

import { DeleteIcon, CopyIcon } from "@statoz/design-system/web";
import { useRouter } from "next/navigation";
import { useAuthSession } from "@/features/auth";
import { copyPlayerData, deletePlayer } from "@/features/auth/state/auth-session";
import { useEconomy } from "@/features/economy";
import { Ask, Key, Modal, Quiet, Row } from "@/shared/ui";
import { formatInt } from "@/shared/utils";

import { finest } from "../data/medals";
import { playerDisplayName } from "../state/player-standing";
import { usePlayed } from "../state/medals";
import { useIsHydrated, useProfileIdentity } from "../state/profile-identity";
import { Ghost, Tile } from "./parts";
import { ProfileInnerPage } from "./profile-page";
import s from "./account.module.css";

/** What is kept about you, a copy of it, and the end of it. */
export function DataScreen() {
  const ready = useIsHydrated();
  return (
    <ProfileInnerPage title="Your data" back="/profile/account" backLabel="Back to your account" gate={{ intent: "see your data", message: "Log in to see your data", at: "/profile/data" }}>
      {ready ? <Data /> : <div className={s.waiting} aria-busy="true"><Ghost height={230} /><Ghost height={62} /></div>}
    </ProfileInnerPage>
  );
}

const count = (n: number, one: string, many: string) => `${formatInt(n)} ${n === 1 ? one : many}`;

function Data() {
  const { email } = useAuthSession(), { clubs } = useProfileIdentity(), { played, placed, plays } = usePlayed(), { coins } = useEconomy();
  const [saved, setSaved] = useState(false), [leaving, setLeaving] = useState(false);
  const kept = [["Email", email], ["Clubs", formatInt(clubs.length)], ["Predictions", count(played.length, "match", "matches")], ["Picks", formatInt(placed.length)], ["Quizzes", formatInt(plays.length)], ["Coins", formatInt(coins)]];

  function save() {
    const address = URL.createObjectURL(new Blob([JSON.stringify(copyPlayerData(), null, 2)], { type: "application/json" })), link = document.createElement("a");
    link.href = address; link.download = "statoz-my-data.json"; link.click();
    window.setTimeout(() => URL.revokeObjectURL(address), 10_000);
    setSaved(true);
  }
  return (
    <>
      <p className={s.lead}>What we keep</p>
      <dl className={s.kept}>{kept.map(([what, how]) => <div key={what}><dt>{what}</dt><dd>{how}</dd></div>)}</dl>
      <ul className={s.clubs}>
        <Row mark={<Tile><CopyIcon size={22} /></Tile>} title="Save a copy" note={<span role="status">{saved ? "Saved with your downloads" : "All of it, in one file"}</span>} onPress={save} />
        <Row mark={<Tile bad><DeleteIcon size={22} /></Tile>} title="Delete your account" onPress={() => setLeaving(true)} />
      </ul>
      {leaving ? <Leaving onClose={() => setLeaving(false)} /> : null}
    </>
  );
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** It cannot be taken back, so they type their own name first. */
function Leaving({ onClose }: { onClose: () => void }) {
  const router = useRouter(), { displayName } = useProfileIdentity(), { coins } = useEconomy(), { medals } = usePlayed(), [typed, setTyped] = useState("");
  const name = displayName || playerDisplayName, sure = same(typed, name), won = finest(medals).length;
  function go() {
    if (!sure) return;
    deletePlayer();
    router.replace("/profile");
  }
  return (
    <Modal title="Delete your account?" size="dialog" onClose={onClose} footer={<><Key tone="red" disabled={!sure} onPress={go}>Delete</Key><Quiet onPress={onClose}>Keep it</Quiet></>}>
      <Ask><p>{[`${formatInt(coins)} coins`, won ? count(won, "medal", "medals") : null, "your looks"].filter(Boolean).join(", ").replace(/, ([^,]*)$/, " and $1")} go for good.</p></Ask>
      <form className={s.naming} onSubmit={(event) => { event.preventDefault(); go(); }}>
        <label className={s.typed}><span>Type <b>{name}</b> to delete</span><span className={s.field}><input value={typed} autoComplete="off" autoCapitalize="off" spellCheck={false} onChange={(event) => setTyped(event.target.value)} /></span></label>
      </form>
    </Modal>
  );
}
