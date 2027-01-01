"use client";

import { useRouter } from "next/navigation";
import { useState, type CSSProperties } from "react";

import { BrandIcon } from "@statoz/design-system/web";
import { currentStreak, useStreakSnapshot } from "@/features/streaks/state/streak-store";
import { Modal, Quiet } from "@/shared/ui";

import { setupHref } from "../return-path";
import type { AuthGateRequest } from "../types";
import { LoginForm } from "./login-form";
import styles from "./login.module.css";

const shown = 5;

/** Logging in over the page, so nobody leaves the game they were in. Whoever has been here before stays right where they are. */
export function LoginSheet({ request, here, onClose }: { request: AuthGateRequest; /** The page this stands on. */ here: string; onClose: () => void }) {
  const router = useRouter();
  const [code, setCode] = useState(false);
  const days = currentStreak(useStreakSnapshot(), "overall");
  const streak = request.streak && days > 0;
  // Of a long streak, its last four days and the one to come.
  const lit = Math.min(days, shown - 1);

  return (
    <Modal title={code ? "Check your email" : streak ? `Keep your ${days}-day streak` : request.title ?? `Log in to ${request.intent}`} size="dialog" onClose={onClose}>
      <div className={styles.sheet}>
        <LoginForm
          onCode={setCode}
          end={<div className={styles.links}><Quiet onPress={onClose}>Not now</Quiet></div>}
          onDone={({ needsOnboarding }) => {
            onClose();
            if (needsOnboarding) router.push(setupHref(request.returnTo ?? here));
            else if (request.returnTo) router.push(request.returnTo);
          }}
        >
          {streak ? (
            <div className={styles.days} style={{ "--lit": lit / (shown - 1) } as CSSProperties} aria-hidden>
              {Array.from({ length: shown }, (_, at) => <span key={at} data-lit={at < lit || undefined}><BrandIcon name="streak" size={26} alt="" /></span>)}
            </div>
          ) : null}
        </LoginForm>
      </div>
    </Modal>
  );
}
