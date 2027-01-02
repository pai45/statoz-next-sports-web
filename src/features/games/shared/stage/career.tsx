import { bingoCareerFor } from "../../football-bingo/data/careers";
import { clubName } from "./club-board";
import styles from "./career.module.css";

/** Every club of a footballer's career in order, the ones asked about picked out. */
export function Career({ playerId, clubs, large = false }: { playerId: string; clubs: readonly string[]; large?: boolean }) {
  const career = bingoCareerFor(playerId);
  if (!career) return null;
  return (
    <div className={styles.route} data-large={large || undefined} role="status">
      <p>{career.name}</p>
      <ol>
        {career.clubHistory.map((spell, index) => (
          <li key={`${spell.clubId}-${index}`} data-match={clubs.includes(spell.clubId) || undefined}>
            {clubName({ id: spell.clubId, label: spell.label })}
          </li>
        ))}
      </ol>
    </div>
  );
}
