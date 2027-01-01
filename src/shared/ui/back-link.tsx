"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { ChevronLeftIcon } from "@statoz/design-system/web";

import styles from "./kit.module.css";

/** Whether the page before this one is ours too. A browser that cannot say gets the fixed address. */
const cameFromHere = () => Boolean((window as { navigation?: { canGoBack?: boolean } }).navigation?.canGoBack);

/** Back to where you came from, or to `href` for somebody who opened the page directly. */
export function BackLink({ href, label = "Go back" }: { href: string; label?: string }) {
  const router = useRouter();
  return (
    <Link
      href={href}
      className={styles.back}
      aria-label={label}
      onClick={(event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || !cameFromHere()) return;
        event.preventDefault();
        router.back();
      }}
    >
      <ChevronLeftIcon size={28} aria-hidden />
    </Link>
  );
}
