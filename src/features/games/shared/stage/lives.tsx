import { Glyph } from "@statoz/design-system/web";

import styles from "./lives.module.css";

/** The lives of a game, the spent ones dark. */
export function Lives({ left, of }: { left: number; of: number }) {
  return (
    <span className={styles.lives} role="img" aria-label={`${left} ${left === 1 ? "life" : "lives"} left`}>
      {Array.from({ length: of }, (_, index) => (
        <i key={index} data-spent={index >= left || undefined}>
          <Glyph name="favorite" size={17} aria-hidden />
        </i>
      ))}
    </span>
  );
}
