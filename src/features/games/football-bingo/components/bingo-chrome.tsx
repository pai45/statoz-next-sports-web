"use client";

import Image from "next/image";
import { useEffect, useRef, type ReactNode } from "react";
import { ArrowLeftIcon } from "@statoz/design-system/web";
import { publicAsset } from "@/shared/config";

import styles from "./football-bingo.module.css";

export function BingoFrame({ title, subtitle, onBack, backLabel, children }: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  backLabel?: string;
  children: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const canGoBack = onBack !== undefined;

  useEffect(() => {
    if (canGoBack) heading.current?.focus({ preventScroll: true });
  }, [title, canGoBack]);

  return (
    <section className={styles.frame}>
      <div className={styles.backdrop} aria-hidden="true">
        <Image src={publicAsset("/assets/backgrounds/hub/football-wide.svg")} fill alt="" sizes="100vw" unoptimized />
      </div>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          {onBack && (
            <button type="button" className={styles.back} onClick={onBack} aria-label={backLabel}>
              <ArrowLeftIcon size={20} aria-hidden="true" />
            </button>
          )}
          <div>
            {subtitle && <p>{subtitle}</p>}
            <h1 ref={heading} tabIndex={-1}>{title}</h1>
          </div>
        </div>
      </header>
      {children}
    </section>
  );
}
