"use client";

import { useEffect, useId, useRef, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { ChevronLeftIcon, CloseIcon } from "@statoz/design-system/web";

import styles from "./kit.module.css";

const never = () => () => {};

/** Marks the step in the browser's history that stands for an open screen. */
const mark = "statozScreen";

/**
 * A pop-up that fills the screen looks like a page, so Back has to close it and
 * not leave the page under it. Every way to close it goes through that step.
 */
function useBackCloses(on: boolean, onClose: () => void): () => void {
  const closing = useRef(onClose);
  useEffect(() => { closing.current = onClose; });
  useEffect(() => {
    if (!on) return;
    // What the router keeps there stays, so it takes the step for the same page.
    if (!window.history.state?.[mark]) window.history.pushState({ ...window.history.state, [mark]: true }, "");
    const back = () => closing.current();
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [on]);
  return () => (on && window.history.state?.[mark] ? window.history.back() : onClose());
}

/**
 * The one frame for a pop-up. It is the browser's own modal dialog, so focus
 * and Escape stay in the topmost one; on a phone it comes up from the bottom.
 */
export function Modal({ title, size = "sheet", footer, onClose, children }: {
  title: string;
  /** `dialog` for a question, `sheet` for a list, `full` for a page's worth, `screen` for something with a stage of its own: no frame, and Back closes it. */
  size?: "dialog" | "sheet" | "full" | "screen";
  /** Stays in place under what scrolls. */
  footer?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  const heading = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const hydrated = useSyncExternalStore(never, () => true, () => false);
  const screen = size === "screen", close = useBackCloses(screen, onClose);

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    const before = document.body.style.overflow;
    // The sheet itself takes the focus: a ring round its close button is not the first thing to see.
    node.setAttribute("autofocus", "");
    node.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      node.close();
      document.body.style.overflow = before;
    };
  }, [hydrated]);

  if (!hydrated) return null;
  return createPortal(
    <dialog
      ref={dialog}
      className={styles.dialog}
      tabIndex={-1}
      data-screen={screen || undefined}
      aria-labelledby={screen ? undefined : heading}
      aria-label={screen ? title : undefined}
      // Escape in a pop-up that was opened from this one arrives here too, and is not for this one.
      onCancel={(event) => { if (event.target !== event.currentTarget) return; event.preventDefault(); close(); }}
      onClick={(event) => { if (!screen && event.target === event.currentTarget) onClose(); }}
    >
      {screen ? (
        <>
          <button type="button" className={styles.leave} aria-label="Back" onClick={close}><ChevronLeftIcon size={28} aria-hidden /></button>
          {children}
        </>
      ) : (
        <div className={styles.sheet} data-size={size}>
          <header>
            <h2 id={heading}>{title}</h2>
            <button type="button" className={styles.close} aria-label="Close" onClick={onClose}><CloseIcon size={22} aria-hidden /></button>
          </header>
          <div className={styles.inside}>{children}</div>
          {footer ? <div className={styles.foot}>{footer}</div> : null}
        </div>
      )}
    </dialog>,
    document.body,
  );
}

/** What a question says, over its buttons in the footer. */
export const Ask = ({ children }: { children: ReactNode }) => <div className={styles.ask}>{children}</div>;
