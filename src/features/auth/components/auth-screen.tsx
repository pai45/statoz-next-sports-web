"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";

import { ChevronLeftIcon } from "@statoz/design-system/web";
import { publicAsset } from "@/shared/config";
import { Lights } from "@/shared/ui";

import { authHeroMedia } from "../constants";
import { sanitizeReturnTo, setupHref } from "../return-path";
import { useAuthSession } from "../state/auth-session";
import { AuthHero } from "./auth-hero";
import { LoginForm } from "./login-form";
import styles from "./login.module.css";

/** The login page: the poster, and the way in beside it. Over a page the same form is a sheet, see login-sheet.tsx. */
export function AuthScreen() {
  const router = useRouter();
  return (
    <div className={styles.door}>
      <Lights />
      <AuthHero media={authHeroMedia} className={styles.poster} />
      <button type="button" className={styles.back} aria-label="Back" onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}><ChevronLeftIcon size={28} aria-hidden /></button>
      <div className={styles.side}><Suspense><Door /></Suspense></div>
    </div>
  );
}

function Door() {
  const router = useRouter();
  const returnTo = sanitizeReturnTo(useSearchParams().get("returnTo"));
  const { status, needsOnboarding } = useAuthSession();

  // Somebody who is in already, and whoever has just come in.
  useEffect(() => {
    if (status === "authenticated") router.replace(needsOnboarding ? setupHref(returnTo) : returnTo);
  }, [needsOnboarding, returnTo, router, status]);

  if (status === "hydrating") return null;
  return (
    <LoginForm onDone={() => {}}>
      <h1>Log in or sign up</h1>
      <p className={styles.coins}>
        <span>
          {/* eslint-disable-next-line @next/next/no-img-element -- already at the size it is shown */}
          <img src={publicAsset("/assets/onboarding/coin.webp")} alt="" />
          <span><b>1,000 coins</b> to start with</span>
        </span>
      </p>
    </LoginForm>
  );
}
