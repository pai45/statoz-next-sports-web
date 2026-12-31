"use client";

import type { ComponentProps } from "react";

import { PlayerCombobox, type ComboboxPlayer } from "../components/player-combobox";
import { Chase } from "./stage";
import styles from "./stage.module.css";

/**
 * The main button of a game that is answered with a name. Pressed, it turns
 * into the search where it stands and the names open under it, so what is
 * being asked stays in sight. A tap on a name is the answer. `gone` keeps its
 * place without it, while the last answer is looked at.
 */
export function Search<T extends ComboboxPlayer>({ gone = false, ...props }: Omit<ComponentProps<typeof PlayerCombobox<T>>, "inline"> & { gone?: boolean }) {
  return (
    <div className={styles.search} data-gone={gone || undefined}>
      <PlayerCombobox {...props} inline />
      <Chase />
    </div>
  );
}
