"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";

import { BrandIcon, CopyIcon } from "@statoz/design-system/web";
import { inviteLink, noteInviteSent } from "@/features/friends/state/referral-store";
import { shareResult } from "@/features/games/daily/share";
import { currentStreak, useStreakSnapshot } from "@/features/streaks/state/streak-store";
import { usePrefersReducedMotion } from "@/shared/hooks";
import { Key, Quiet } from "@/shared/ui";
import { formatInt } from "@/shared/utils";

import { hanging, type MedalId } from "../data/medals";
import { answersRun } from "../history/record";
import { loadOrCreatePlayerTag, useIsHydrated, useProfileIdentity } from "../state/profile-identity";
import { usePassLook } from "../state/use-pass-look";
import { PassFront } from "./pass-card";
import { Ghost } from "./parts";
import { ProfileInnerPage } from "./profile-page";
import s from "./pass.module.css";

/** Your pass: it leans to where you point, a press turns it over, and it can be sent to anybody. */
export function PassScreen() {
  const ready = useIsHydrated();
  return (
    <ProfileInnerPage title="Your pass" back="/profile" backLabel="Back to your profile" gate={{ intent: "see your pass", message: "Log in to get your pass", at: "/profile/pass" }}>
      {ready ? <Pass /> : <div className={s.desk} aria-busy="true"><Ghost height={452} width={300} /></div>}
    </ProfileInnerPage>
  );
}

function Pass() {
  const { look, played } = usePassLook(), { pins, playerTag } = useProfileIdentity(), calm = usePrefersReducedMotion();
  const streak = currentStreak(useStreakSnapshot(), "overall"), { right, of } = answersRun(played.played);
  const card = useRef<HTMLButtonElement>(null), [turned, setTurned] = useState(false), [said, setSaid] = useState<string | null>(null);
  const tag = playerTag ?? "";
  useEffect(() => { loadOrCreatePlayerTag(); }, []);
  useEffect(() => {
    if (!said) return;
    const timer = window.setTimeout(() => setSaid(null), 2200);
    return () => window.clearTimeout(timer);
  }, [said]);

  /** It leans up to nine degrees, and the light runs over it with that. */
  function lean(event: PointerEvent) {
    if (calm || event.pointerType === "touch") return;
    const box = card.current!.getBoundingClientRect(), x = (event.clientX - box.left) / box.width - 0.5, y = (event.clientY - box.top) / box.height - 0.5;
    card.current!.style.setProperty("--ry", `${(x * 18).toFixed(1)}deg`); card.current!.style.setProperty("--rx", `${(-y * 12).toFixed(1)}deg`); card.current!.style.setProperty("--shine", `${Math.round(50 - x * 90)}%`);
  }
  const settle = () => { for (const name of ["--rx", "--ry", "--shine"]) card.current?.style.removeProperty(name); };

  async function share() {
    const how = await shareResult(`${look.name}, level ${look.level} on StatOz\n${inviteLink(tag)}`);
    if (how !== "failed") noteInviteSent();
    setSaid(how === "copied" ? "Link copied" : null);
  }
  async function copy() {
    try { await navigator.clipboard.writeText(tag); setSaid("Code copied"); } catch { setSaid("Copying is off in this browser"); }
  }
  const have = (id: MedalId) => played.medals.find((medal) => medal.id === id)?.have ?? 0;
  // Three numbers that are something, in this order. Somebody new has the first three as they are.
  const all = [{ count: of ? Math.round((100 * right) / of) : 0, sign: "%", label: "right" }, { count: streak, label: "day streak" }, { count: have("solve"), label: "solved" }, { count: have("call"), label: "picks won" }, { count: have("rival"), label: "duels won" }, { count: have("days"), label: "matches" }];
  const numbers = [...all].sort((a, b) => Number(b.count > 0) - Number(a.count > 0)).slice(0, 3).map(({ count, sign = "", label }) => ({ value: `${formatInt(count)}${sign}`, label }));

  return (
    <div className={s.desk}>
      <button ref={card} type="button" className={s.pass} data-turned={turned || undefined} aria-label={turned ? `Your code is ${tag}. Turn back` : `${look.name}, level ${look.level}. Turn your pass over`} onClick={() => setTurned(!turned)} onPointerMove={lean} onPointerLeave={settle}>
        <span className={s.side}><PassFront look={look} medals={hanging(played.medals, pins)} numbers={numbers} /><i className={s.shine} /></span>
        <span className={s.side} data-back>
          <span className={s.code}><BrandIcon name="logo" size={72} alt="StatOz" /><span>Add me on StatOz</span><b>{tag}</b></span><i className={s.shine} />
        </span>
      </button>
      <div className={s.keys}>
        <Key onPress={() => void share()}>Share</Key>
        <Quiet onPress={() => void copy()}><CopyIcon size={18} aria-hidden />Copy my code</Quiet>
        <p role="status">{said}</p>
      </div>
    </div>
  );
}
