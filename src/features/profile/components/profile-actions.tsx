"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronRightIcon, HeadsetIcon, LogoutIcon, MenuBookIcon, StyleIcon } from "@statoz/design-system/web";
import { signOut } from "@/features/auth";
import { Ask, Key, Modal, Quiet } from "@/shared/ui";
import styles from "./clubhouse.module.css";

export function ProfileActions() {
  const [confirming, setConfirming] = useState(false);
  const router = useRouter();
  const cancel = () => setConfirming(false);
  function logOut() {
    cancel();
    signOut();
    router.replace("/");
  }

  return (
    <>
      <Link className={styles.row} href="/quiz"><StyleIcon size={21} />Quiz<ChevronRightIcon size={20} /></Link>
      <Link className={styles.row} href="/how-to-play"><MenuBookIcon size={21} />How to play<ChevronRightIcon size={20} /></Link>
      <Link className={styles.row} href="/profile/talk-to-statoz"><HeadsetIcon size={21} />Talk to StatOz 1:1<ChevronRightIcon size={20} /></Link>
      <button className={styles.row} type="button" onClick={() => setConfirming(true)}>
        <LogoutIcon size={21} />Log out<ChevronRightIcon size={20} />
      </button>
      {confirming && (
        <Modal title="Log out of StatOz?" size="dialog" onClose={cancel}
          footer={<><Key onPress={cancel}>Stay</Key><Quiet onPress={logOut}>Log out</Quiet></>}>
          <Ask><p>Your coins and progress stay saved in this browser for next time.</p></Ask>
        </Modal>
      )}
    </>
  );
}
