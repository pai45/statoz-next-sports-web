"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useId, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { createPortal } from "react-dom";

import { BrandIcon, CloseIcon } from "@statoz/design-system/web";
import { currentStreak, useStreakSnapshot } from "@/features/streaks/state/streak-store";
import { publicAsset } from "@/shared/config";
import { Key, Quiet } from "@/shared/ui";

import { isLogin, loginHref } from "../return-path";
import { startCardShow, type CardShow } from "../signing/card-show";
import { cardStand, carryCard, putCardDown } from "../state/signed-card";
import type { AuthGateRequest } from "../types";
import { PlayerCard } from "./player-card";
import styles from "./login-sheet.module.css";

const shown = 5;

/**
 * What a guest gets who presses something that needs an account: their own card
 * to sign. Signing it, or the key, leads to the login page, and the card flies
 * there with them. It stays open over the change of page, so whoever opens it
 * has to outlive that page.
 */
export function LoginSheet({ request, onClose }: { request: AuthGateRequest; onClose: () => void }) {
  const router = useRouter();
  const arrived = isLogin(usePathname());
  const heading = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const show = useRef<CardShow | null>(null);
  const [going, setGoing] = useState(false);
  // Where they were, with the tab they had open. The address changes under this, so it is read once.
  const [href] = useState(() => loginHref(request.returnTo ?? `${window.location.pathname}${window.location.search}${window.location.hash}`));
  const days = currentStreak(useStreakSnapshot(), "overall");
  const streak = request.streak && days > 0;
  // Of a long streak, its last four days and the one to come.
  const lit = Math.min(days, shown - 1);

  const go = () => {
    if (going || !show.current) return;
    setGoing(true);
    show.current.go();
    carryCard(show.current.ink());
    router.push(href);
  };
  const signed = useEffectEvent(go);
  const close = () => { if (!going) show.current?.close(onClose); };

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    const before = document.body.style.overflow;
    // The pop-up itself takes the focus: a ring round its close button is not the first thing to see.
    node.setAttribute("autofocus", "");
    node.showModal();
    document.body.style.overflow = "hidden";
    const running = startCardShow(node, { still: window.matchMedia("(prefers-reduced-motion: reduce)").matches, onSigned: () => signed() });
    show.current = running;
    running.enter();
    return () => {
      running.free();
      show.current = null;
      node.close();
      document.body.style.overflow = before;
    };
  }, []);

  useEffect(() => router.prefetch(href), [href, router]);

  const landed = useEffectEvent(() => {
    putCardDown();
    // The page shows its own card first, so there is never a moment without one.
    requestAnimationFrame(() => requestAnimationFrame(onClose));
  });
  useEffect(() => {
    if (!going || !arrived) return;
    let frame = 0, looks = 0;
    const look = () => {
      const stand = cardStand();
      if (stand || ++looks > 60) show.current?.land(stand, () => landed());
      else frame = requestAnimationFrame(look);
    };
    look();
    return () => cancelAnimationFrame(frame);
  }, [arrived, going]);

  const beside = (event: MouseEvent) => { if (event.target instanceof HTMLElement && (event.target === event.currentTarget || event.target.dataset.part === "dim")) close(); };

  return createPortal(
    <dialog ref={dialog} className={styles.dialog} tabIndex={-1} aria-labelledby={heading} onCancel={(event) => { event.preventDefault(); close(); }} onClick={beside}>
      <div className={styles.dim} data-part="dim" />
      <i className={styles.beam} data-part="beam" /><i className={styles.beam} data-part="beam-lit" />
      <i className={styles.flash} data-part="flash" /><i className={styles.flash} data-part="flash" /><i className={styles.flash} data-part="flash" />
      <div className={styles.sheet} data-part="sheet">
        <div className={styles.slot} data-part="slot" />
        <div className={styles.words}>
          <h2 id={heading}>{streak ? `Sign your card to keep your ${days}-day streak` : request.title ?? `Sign your card to ${request.intent}`}</h2>
          {streak ? (
            <div className={styles.days} style={{ "--lit": lit / (shown - 1) } as CSSProperties} aria-hidden>
              {Array.from({ length: shown }, (_, at) => <span key={at} data-lit={at < lit || undefined}><BrandIcon name="streak" size={26} alt="" /></span>)}
            </div>
          ) : (
            <p className={styles.coins}>
              {/* eslint-disable-next-line @next/next/no-img-element -- already at the size it is shown */}
              <img src={publicAsset("/assets/onboarding/coin.webp")} alt="" />
              <span><b>1,000 coins</b> for signing up</span>
            </p>
          )}
          <div className={styles.key} data-part="key"><Key onPress={go}><i data-part="fill" /><span>Log in or sign up</span></Key></div>
          <Quiet onPress={close}>Not now</Quiet>
        </div>
        <button type="button" className={styles.close} aria-label="Close" onClick={close}><CloseIcon size={22} aria-hidden /></button>
      </div>
      <div className={styles.holder} data-part="holder">
        <div className={styles.shade} data-part="shade" />
        <PlayerCard unsigned />
      </div>
    </dialog>,
    document.body,
  );
}
