"use client";

import { ChevronRightIcon } from "@statoz/design-system/web";
import { quizzesFor } from "@/features/games/hub/rows";
import type { GameFormat } from "@/features/games/types";
import { useProfileIdentity } from "@/features/profile/state/profile-identity";
import { gameRegistry } from "@/mocks/games";
import { Head, Key, Page, Quiet } from "@/shared/ui";

import { guideAfter } from "../data/guides";
import type { Guide } from "../types";
import { guidePictures } from "./guide-pictures";
import s from "./how-to-play.module.css";
import { TryPick } from "./try-pick";

/** Three steps, each with what it looks like, one rule, and the way to do it. */
export function HowToPlayGuide({ guide }: { guide: Guide }) {
  const { title, steps, note, go } = guide, pictures = guidePictures[guide.id], after = guideAfter(guide);
  return (
    <Page>
      <Head title={title} back="/how-to-play" backLabel="All guides" />
      {steps.length ? <ol className={s.steps}>{steps.map((step, i) => <li key={step}><b aria-hidden>{i + 1}</b><strong>{step}</strong><span className={s.bit} aria-hidden>{pictures[i]}</span></li>)}</ol> : <TryPick />}
      {note ? <p className={s.note}>{note}</p> : null}
      <div className={s.go}>
        {"href" in go ? <Key href={go.href}>{go.label}</Key> : <PlayKey format={go.format}>{go.label}</PlayKey>}
        <Quiet href={`/how-to-play/${after.id}`}>{after.title}<ChevronRightIcon size={18} aria-hidden /></Quiet>
      </div>
    </Page>
  );
}

/** The quiz of this kind in the sport they play most, or in football where theirs has none. */
function PlayKey({ format, children }: { format: GameFormat; children: string }) {
  const { primarySport } = useProfileIdentity();
  const game = [...(primarySport ? quizzesFor(primarySport) : []), ...quizzesFor("football")].find((one) => gameRegistry[one].format === format);
  return <Key href={game ? gameRegistry[game].href : "/quiz"}>{children}</Key>;
}
