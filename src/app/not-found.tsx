import type { Metadata } from "next";

import { Key, Page, Quiet } from "@/shared/ui";

import styles from "./not-found.module.css";

export const metadata: Metadata = { title: "Page not found | StatOz" };

/** An address that leads nowhere: the score is 4–0–4, and there are two ways back into the game. */
export default function NotFound() {
  return (
    <Page center full>
      <p className={styles.board} aria-hidden><b>4</b><i /><b>0</b><i /><b>4</b></p>
      <h1 className={styles.line}>This page isn’t here</h1>
      <Key href="/">Go to Matches</Key>
      <Quiet href="/quiz">Play a quiz</Quiet>
    </Page>
  );
}
