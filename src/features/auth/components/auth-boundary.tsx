"use client";

import type { ReactNode } from "react";

import { LockIcon } from "@statoz/design-system/web";
import { Key, Medal, Page, Quiet } from "@/shared/ui";

import { loginHref } from "../return-path";
import { useAuthSession } from "../state/auth-session";

export type AuthBoundaryProps = {
  children: ReactNode;
  /** What the page is for, as in "view your profile". Read out as the page's name. */
  intent: string;
  /** What logging in gets you, in one sentence. */
  message: string;
  returnTo: string;
  fullScreen?: boolean;
};

/** A page that belongs to a player. A guest gets the way in, on the same ground as the page behind it. */
export function AuthBoundary({ children, intent, message, returnTo, fullScreen = false }: AuthBoundaryProps) {
  const session = useAuthSession();
  if (session.status === "authenticated") return children;

  const waiting = session.status === "hydrating";
  return (
    <Page center full={fullScreen} label={waiting ? "Checking your account" : `Log in to ${intent}`}>
      {waiting ? null : (
        <>
          <Medal><LockIcon size={34} /></Medal>
          <h1 style={{ font: "700 20px/1.35 var(--ds-font-body)", textWrap: "balance" }}>{message}</h1>
          <Key href={loginHref(returnTo)}>Log in</Key>
          <Quiet href="/">Back to Matches</Quiet>
        </>
      )}
    </Page>
  );
}
