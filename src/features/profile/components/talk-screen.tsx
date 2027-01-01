"use client";

import { useState } from "react";

import { CopyIcon, Glyph } from "@statoz/design-system/web";
import { useAuthSession } from "@/features/auth";
import { Key, Quiet } from "@/shared/ui";

import { supportAddress, supportMail, topicFor, topics } from "../data/topics";
import { loadOrCreatePlayerTag, useIsHydrated } from "../state/profile-identity";
import { ProfileInnerPage } from "./profile-page";
import s from "./account.module.css";

/**
 * What they want to say, and the key that puts it in an email of their own.
 * Nothing leaves from here, and the page says so: sending is theirs to do.
 */
export function TalkScreen({ topic: first }: { topic?: string }) {
  const ready = useIsHydrated(), { status } = useAuthSession();
  const [topic, setTopic] = useState(() => topicFor(first ?? "") ?? topics[0]), [words, setWords] = useState(""), [state, setState] = useState<"new" | "empty" | "opened" | "copied">("new");
  const facts = () => [...(ready && status === "authenticated" ? [`Player: ${loadOrCreatePlayerTag()}`] : []), `Browser: ${navigator.userAgent}`];
  const mail = () => supportMail(topic, words, facts());

  function open() {
    if (!words.trim()) return setState("empty");
    window.location.href = mail().href;
    setState("opened");
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(`${supportAddress}\n${mail().subject}\n\n${mail().body}`);
      setState("copied");
    } catch {
      // A browser that will not copy still has the address on the page.
    }
  }

  return (
    <ProfileInnerPage title="Talk to us" back="/profile/account" backLabel="Back to your account">
      <div className={s.topics} role="group" aria-label="What is it about?">{topics.map((one) => <button key={one.id} type="button" aria-pressed={one === topic} onClick={() => setTopic(one)}><Glyph name={one.icon} size={24} aria-hidden />{one.label}</button>)}</div>
      <label className={s.field}><textarea rows={6} aria-label="Your message" aria-invalid={state === "empty" || undefined} placeholder={topic.ask} value={words} onChange={(event) => { setWords(event.target.value); setState("new"); }} /></label>
      <div className={s.send}>
        <Key onPress={open}>Write the email</Key>
        <p role="status">{state === "empty" ? <b>Write something first</b> : state === "opened" ? <><b>Press send in your email app.</b> Did nothing open? Write to {supportAddress}.</> : state === "copied" ? <><b>Copied.</b> Paste it into an email to {supportAddress}.</> : "It opens in your email app, ready to send."}</p>
        {state === "opened" || state === "copied" ? <Quiet onPress={copy}><CopyIcon size={20} aria-hidden />Copy my message</Quiet> : null}
      </div>
    </ProfileInnerPage>
  );
}
