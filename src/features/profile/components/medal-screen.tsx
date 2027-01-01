"use client";

import { useState, type CSSProperties } from "react";

import { useAuthSession } from "@/features/auth";
import { Key, Quiet } from "@/shared/ui";

import { hanging, medalById, metalName, metals, titleOf, type MedalId } from "../data/medals";
import { usePlayed } from "../state/medals";
import { useNextMatch } from "../state/next-up";
import { matchName } from "../history/record";
import { pinMedal, saveTitle, useIsHydrated, useProfileIdentity } from "../state/profile-identity";
import { MedalArt } from "./medal-art";
import { Ghost } from "./parts";
import { ProfileInnerPage, Two } from "./profile-page";
import { Plinth, Stage, Thing } from "./stage";
import s from "./medals.module.css";

/** One medal: what it is made of now, how much is left to the next metal, and the one thing to do about it. */
export function MedalScreen({ id }: { id: MedalId }) {
  const ready = useIsHydrated();
  return (
    <ProfileInnerPage wide title={medalById(id)!.name} back="/profile/medals" backLabel="Back to your medals">
      {ready ? <Medal id={id} /> : <Two stage={<Stage label="Loading"><Thing top={6}><Ghost height={196} width={184} /></Thing><Plinth id="medal-wait" /></Stage>}><div className={s.waiting} aria-busy="true"><Ghost height={28} width={220} /><Ghost height={90} /><Ghost height={56} /></div></Two>}
    </ProfileInnerPage>
  );
}

const count = (n: number) => n.toLocaleString("en-GB");

function Medal({ id }: { id: MedalId }) {
  const { medals } = usePlayed(), { title, pins } = useProfileIdentity(), { status } = useAuthSession(), next = useNextMatch(), [said, setSaid] = useState("");
  const medal = medals.find((one) => one.id === id)!, { tier, left, steps, many, one, share, todo, group } = medal;
  const worn = titleOf(medals, title)?.id === id, hung = hanging(medals, pins).slice(0, 2).some((other) => other.id === id);
  // A match by its own name is a better reason than "a match".
  const go = group === "Predictions" && next ? { label: `Predict ${matchName(next.match)}`, href: `/matches/${next.match.id}/predict/${next.quiz.id}` } : todo;
  return (
    <div className={s.one}>
      <Two stage={<Stage label={medal.name}><Thing top={6}><MedalArt medal={medal} size={184} /></Thing><Plinth id="medal" /><p className={s.metal}>{tier ? metalName(tier) : "Not won yet"}</p></Stage>}>
        <p className={s.left}>{left ? <>{count(left)} more {left === 1 ? one : many}</> : <>All of it is yours</>}</p>
        <p className={s.for}>{left ? `for ${metals[tier + 1]}` : `${count(medal.have)} ${many}`}</p>
        <ol className={s.steps} style={{ "--way": (tier ? tier - 1 + share : 0) / 3 } as CSSProperties}>
          {steps.map((step, i) => <li key={step} data-have={i < tier || undefined} data-next={i === tier || undefined}><MedalArt medal={{ ...medal, tier: (i < tier ? i + 1 : 0) as typeof tier, share: 0 }} size={56} ribbon={false} /><b><span className="sr-only">{metalName(i + 1)}: </span>{count(step)}</b></li>)}
        </ol>
        <div className={s.do}>
          <Key href={go.href}>{go.label}</Key>
          {tier && status === "authenticated" ? (
            <div>
              {worn ? <p>Your title</p> : <Quiet onPress={() => { saveTitle(id); setSaid(`${medal.name} is your title`); }}>Wear as title</Quiet>}
              {hung ? <p>On your stage</p> : <Quiet onPress={() => { pinMedal(id, hanging(medals, pins).map((other) => other.id)); setSaid("It hangs on your stage"); }}>Hang on stage</Quiet>}
            </div>
          ) : null}
          <p className="sr-only" role="status">{said}</p>
        </div>
      </Two>
    </div>
  );
}
