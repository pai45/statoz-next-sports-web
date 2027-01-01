"use client";

import dynamic from "next/dynamic";
import { Fragment } from "react";

import { useAuthSession } from "@/features/auth/state/auth-session";

/** They read every record there is, so they are fetched after the page they stand on. */
const LevelWatch = dynamic(() => import("./level-watch").then(({ LevelWatch }) => LevelWatch), { ssr: false });
const MedalWatch = dynamic(() => import("./medal-watch").then(({ MedalWatch }) => MedalWatch), { ssr: false });

export function LevelHost() {
  const { status, email } = useAuthSession();
  return status === "authenticated" ? <Fragment key={email}><LevelWatch /><MedalWatch /></Fragment> : null;
}
