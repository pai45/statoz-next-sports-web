"use client";

import { useEffect, useLayoutEffect, useRef, type MouseEvent, type ReactNode, type RefObject } from "react";

import styles from "./sheet.module.css";

const wide = "(min-width: 768px)";

/** For a button on the plate that also puts it away. */
export const closeSheet = (event: MouseEvent<HTMLElement>) => event.currentTarget.closest("dialog")?.close();

/** A plate over the page, as the calendar in Matches: it hangs under what opened it, and comes up from the bottom on a phone. */
export function Sheet({ label, anchor, onClose, children }: { label: string; anchor: RefObject<HTMLElement | null>; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const node = dialog.current, from = anchor.current?.getBoundingClientRect();
    if (!node || node.open) return;
    node.showModal();
    if (from) {
      const half = node.offsetWidth / 2 + 12;
      node.style.setProperty("--x", `${Math.max(half, Math.min(from.left + from.width / 2, window.innerWidth - half))}px`);
      node.style.setProperty("--y", `${Math.max(12, Math.min(from.bottom + 10, window.innerHeight - node.offsetHeight - 12))}px`);
    }
    node.querySelector<HTMLElement>("[aria-current]")?.focus();
  }, [anchor]);
  // It goes when what it hangs from moves away. The scroll position alone does not say so: the page can grow or shrink above.
  useEffect(() => {
    const top = () => anchor.current?.getBoundingClientRect().top ?? 0, opened = top();
    const leave = () => { if (window.matchMedia(wide).matches) dialog.current?.close(); };
    const scrolled = () => { if (Math.abs(top() - opened) > 40) leave(); };
    window.addEventListener("scroll", scrolled, { passive: true });
    window.addEventListener("resize", leave);
    return () => { window.removeEventListener("scroll", scrolled); window.removeEventListener("resize", leave); };
  }, [anchor]);

  return (
    <dialog ref={dialog} className={styles.hanging} aria-label={label} onClose={onClose} onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className={styles.sheet}><div className={styles.inside}>{children}</div></div>
    </dialog>
  );
}
