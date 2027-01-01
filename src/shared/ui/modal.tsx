"use client";

import { useEffect, useId, useRef, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { CloseIcon } from "@statoz/design-system/web";

import styles from "./kit.module.css";

const never = () => () => {};

/**
 * The one frame for a pop-up. It is the browser's own modal dialog, so focus
 * and Escape stay in the topmost one; on a phone it comes up from the bottom.
 */
export function Modal({ title, size = "sheet", footer, onClose, children }: {
  title: string;
  /** `dialog` for a question, `sheet` for a list, `full` for a page's worth. */
  size?: "dialog" | "sheet" | "full";
  /** Stays in place under what scrolls. */
  footer?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  const heading = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const hydrated = useSyncExternalStore(never, () => true, () => false);

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    const before = document.body.style.overflow;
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
      aria-labelledby={heading}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className={styles.sheet} data-size={size}>
        <header>
          <h2 id={heading}>{title}</h2>
          <button type="button" className={styles.close} aria-label="Close" onClick={onClose}><CloseIcon size={22} aria-hidden /></button>
        </header>
        <div className={styles.inside}>{children}</div>
        {footer ? <div className={styles.foot}>{footer}</div> : null}
      </div>
    </dialog>,
    document.body,
  );
}

/** What a question says, over its buttons in the footer. */
export const Ask = ({ children }: { children: ReactNode }) => <div className={styles.ask}>{children}</div>;
