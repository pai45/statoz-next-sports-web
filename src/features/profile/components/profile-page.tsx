"use client";

import type { CSSProperties, ReactNode } from "react";

import { AuthBoundary } from "@/features/auth";
import { useWorn } from "@/features/shop/hooks/use-worn";
import { Head, Page, TabLinks } from "@/shared/ui";

import { glowOf } from "../data/glow";
import s from "./profile-page.module.css";

export type ProfileTab = "career" | "wallet" | "account";
const tabs: readonly { id: ProfileTab; label: string; href: string }[] = [{ id: "career", label: "Career", href: "/profile" }, { id: "wallet", label: "Wallet", href: "/profile/wallet" }, { id: "account", label: "Account", href: "/profile/account" }];

/** The ground of every page of yours: lit from the left in the colour of what you wear. `glow` is another one, while you try something on. */
function Ground({ wide, label, glow, children }: { wide: boolean; label?: string; glow?: string; children: ReactNode }) {
  const { frame } = useWorn();
  return (
    <Page wide={wide} label={label}>
      <div className={s.ground} style={{ "--glow": glow ?? glowOf(frame) } as CSSProperties}>
        <span className={s.light} aria-hidden />
        {children}
      </div>
    </Page>
  );
}

/** One of the three tabs. */
export const ProfileTabPage = ({ tab, children }: { tab: ProfileTab; children: ReactNode }) => (
  <Ground wide>
    <h1 className="sr-only">Your profile</h1>
    <TabLinks label="Your profile" items={tabs} current={tab} />
    {children}
  </Ground>
);

/** What a page inside a tab asks of somebody who is not logged in. Without it the page is for everybody. */
export type Gate = { intent: string; message: string; at: string };

/** A page inside one of them. `wide` is for one with a stage beside it. */
export function ProfileInnerPage({ title, back, backLabel, wide = false, end, glow, gate, children }: { title: string; back: string; backLabel: string; wide?: boolean; end?: ReactNode; glow?: string; gate?: Gate; children: ReactNode }) {
  const page = <Ground wide={wide} glow={glow}><Head title={title} back={back} backLabel={backLabel} end={end} />{children}</Ground>;
  return gate ? <AuthBoundary intent={gate.intent} message={gate.message} returnTo={gate.at}>{page}</AuthBoundary> : page;
}

/** The stage on the left and what there is to do on the right. On a phone the stage is the top of the page, and goes with it. */
export const Two = ({ stage, children }: { stage: ReactNode; children: ReactNode }) => <div className={s.two}><div className={s.side}>{stage}</div><div className={s.col}>{children}</div></div>;
