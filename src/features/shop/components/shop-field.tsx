import type { Ref } from "react";

import { CloseIcon, SearchIcon } from "@statoz/design-system/web";

import styles from "./shop.module.css";

/** A search that filters what is below it as you type. */
export function ShopField({ value, placeholder, onChange, onClose, closeLabel, input }: { value: string; placeholder: string; onChange: (value: string) => void; onClose: () => void; closeLabel: string; input?: Ref<HTMLInputElement> }) {
  return (
    <div className={styles.find}>
      <SearchIcon size={20} aria-hidden />
      <input ref={input} type="text" inputMode="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false}
        value={value} placeholder={placeholder} aria-label={placeholder}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => { if (event.key === "Escape") onClose(); if (event.key === "Enter") event.currentTarget.blur(); }} />
      <button type="button" onClick={onClose} aria-label={closeLabel}><CloseIcon size={20} aria-hidden /></button>
    </div>
  );
}
