"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";

import { ArrowRightIcon, GoogleMark } from "@statoz/design-system/web";
import { Quiet } from "@/shared/ui";

import { loginService } from "../login-service";
import { greet } from "../state/greeting";
import { signInLocal } from "../state/auth-session";
import type { AuthSessionSnapshot } from "../types";
import { isValidEmail, meantEmail } from "../validation";
import styles from "./login.module.css";

const digits = 6;
const resendAfter = 30;

/**
 * The whole way in: Google, or an email and the code sent to it. New and old
 * players do the same thing, and there is no password. It stands on the login
 * page and in the sheet over a game; `children` is what is said above it.
 */
export function LoginForm({ children, end, onCode, onDone }: {
  children?: ReactNode;
  /** Under the form, while it asks for an email. */
  end?: ReactNode;
  /** Told when the code is asked for, by whoever has a title of its own to change. Without it the step brings its own. */
  onCode?: (asking: boolean) => void;
  onDone: (session: AuthSessionSnapshot) => void;
}) {
  const [email, setEmail] = useState("");
  const [incomplete, setIncomplete] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const meant = meantEmail(email);

  function enter(address: string) {
    const session = signInLocal(address);
    if (!session.needsOnboarding) greet();
    onDone(session);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (meant || busy) return;
    if (!isValidEmail(email)) return setIncomplete(true);
    if (!loginService.codes) return enter(email);
    setBusy(true);
    await loginService.sendCode(email);
    setBusy(false);
    setSentTo(email.trim());
    onCode?.(true);
  }

  if (sentTo) return <CodeStep email={sentTo} titled={!onCode} onGood={() => enter(sentTo)} onBack={() => { setSentTo(null); onCode?.(false); }} />;

  return (
    <div className={styles.form} data-steps={loginService.codes || undefined}>
      {children}
      {loginService.google ? (
        <button type="button" className={styles.google} onClick={async () => enter((await loginService.withGoogle()).email)}><GoogleMark size={20} aria-hidden />Continue with Google</button>
      ) : null}
      <form noValidate onSubmit={submit}>
        <span className={styles.field} data-wrong={meant || incomplete ? true : undefined}>
          <input name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} enterKeyHint="go" aria-label="Email" aria-invalid={Boolean(meant || incomplete)} placeholder="Email" value={email} onChange={(event) => { setEmail(event.target.value); setIncomplete(false); }} />
          <button type="submit" aria-label="Continue with email" disabled={busy}><ArrowRightIcon size={22} aria-hidden /></button>
        </span>
        {meant ? <button type="button" className={styles.meant} onClick={() => setEmail(meant)}>Did you mean <b>{meant}</b>?</button>
          : incomplete ? <p className={styles.wrong} role="alert">That email looks incomplete.</p> : null}
      </form>
      <p className={styles.terms}>By continuing you agree to the <a href="https://www.statoz.in/termsAndConditions" target="_blank" rel="noreferrer">Terms</a> and <a href="https://www.statoz.in/privacyPolicy" target="_blank" rel="noreferrer">Privacy Policy</a>.</p>
      {end}
    </div>
  );
}

function CodeStep({ email, titled, onGood, onBack }: { email: string; titled: boolean; onGood: () => void; onBack: () => void }) {
  const [code, setCode] = useState("");
  const [wrong, setWrong] = useState(false);
  const [left, setLeft] = useState(resendAfter);
  const input = useRef<HTMLInputElement>(null);
  const waiting = left > 0;

  useEffect(() => input.current?.focus(), []);
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setInterval(() => setLeft((value) => value - 1), 1000);
    return () => window.clearInterval(timer);
  }, [waiting]);

  async function write(value: string) {
    const next = value.replace(/\D/g, "").slice(0, digits);
    setCode(next);
    setWrong(false);
    if (next.length < digits || next === code) return;
    if (await loginService.checkCode(email, next)) onGood();
    else setWrong(true);
  }

  return (
    <div className={styles.form} data-steps data-code>
      {titled ? <h1>Check your email</h1> : null}
      <p className={styles.sent}>We sent a 6-digit code to <b>{email}</b></p>
      <label className={styles.code} data-wrong={wrong || undefined}>
        {Array.from({ length: digits }, (_, at) => <span key={at} data-at={at === code.length || undefined} data-full={at < code.length || undefined} aria-hidden>{code[at]}</span>)}
        <input ref={input} inputMode="numeric" autoComplete="one-time-code" aria-label="6-digit code" aria-invalid={wrong} value={code} onChange={(event) => void write(event.target.value)} />
      </label>
      {wrong ? <p className={styles.wrong} role="alert">That code isn&apos;t right. Use the one in the newest email.</p> : null}
      <div className={styles.links}>
        {waiting ? <span>New code in {left}s</span> : <Quiet onPress={() => { void loginService.sendCode(email); setLeft(resendAfter); setCode(""); setWrong(false); input.current?.focus(); }}>Send a new code</Quiet>}
        <Quiet onPress={onBack}>Change email</Quiet>
      </div>
    </div>
  );
}
