"use client";

import Link from "next/link";
import type { CSSProperties, Ref } from "react";

import { Button as SharedButton, CheckIcon, type ButtonProps } from "@statoz/design-system/games";

import styles from "./button.module.css";

type SportsButtonProps = ButtonProps & {
  /** A completed action stays visible as confirmation and stops accepting input. */
  complete?: boolean;
  buttonRef?: Ref<HTMLButtonElement>;
};

export function Button({
  complete = false,
  buttonRef,
  variant = "solid",
  ...props
}: SportsButtonProps) {
  if (variant !== "solid") return <SharedButton variant={variant} {...props} />;

  const {
    children, accent = "var(--ds-color-accent-cyan)", glow, size = "md", fullWidth,
    href, prefetch, onClick, type = "button", disabled, pending, leadingIcon,
    trailingIcon, label, className,
  } = props;
  const blocked = disabled || pending || complete;
  const indicator = pending ? <span className={styles.spinner} /> : complete ? <CheckIcon size={18} /> : trailingIcon;
  const chrome = {
    className: [styles.button, className].filter(Boolean).join(" "),
    style: { "--action-accent": accent } as CSSProperties,
    "aria-label": label,
    "data-size": size,
    "data-wide": fullWidth || undefined,
    "data-glow": glow || undefined,
    "data-complete": complete || undefined,
  };

  const content = <>
    <span className={styles.plate} aria-hidden="true" />
    <span className={styles.label}>
      {leadingIcon && <span className={styles.leading} aria-hidden="true">{leadingIcon}</span>}
      <span>{children}</span>
      {indicator && <span className={styles.indicator} aria-hidden="true">{indicator}</span>}
    </span>
  </>;

  if (href && !blocked) {
    return <Link {...chrome} href={href} prefetch={prefetch} onClick={onClick}>{content}</Link>;
  }

  return (
    <button {...chrome} ref={buttonRef} type={type} onClick={onClick} disabled={blocked} aria-busy={pending || undefined}>
      {content}
    </button>
  );
}
