import { CheckIcon } from "@statoz/design-system/web";

import { streakWeek } from "../week";
import styles from "./streak-week.module.css";

const shortWeekday = new Intl.DateTimeFormat("en", { weekday: "short" });
const fullDate = new Intl.DateTimeFormat("en", {
  weekday: "long", month: "long", day: "numeric", year: "numeric",
});
const weekRange = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" });
const statusLabel = {
  complete: "Complete",
  pending: "Still to do",
  missed: "Missed",
  upcoming: "Upcoming",
  empty: "No activity",
} as const;

export function StreakWeek({ activeDays, reference, revealDay }: {
  activeDays: readonly string[];
  reference: Date;
  revealDay?: string;
}) {
  const days = streakWeek(activeDays, reference);
  return (
    <section className={styles.week} aria-label="This week">
      <div className={styles.heading} aria-hidden="true">
        <span>This week</span>
        <span className={styles.range}>{weekRange.formatRange(days[0].date, days[6].date)}</span>
      </div>
      <ul className={styles.days} role="list">
        {days.map(({ key, date, isToday, status }) => (
          <li key={key} className={styles.day} data-today={isToday || undefined} data-status={status}>
            <span className="sr-only">{fullDate.format(date)}{isToday ? ", today" : ""}. {statusLabel[status]}.</span>
            <span className={styles.label} aria-hidden="true">{shortWeekday.format(date)}</span>
            <span className={styles.tile} aria-hidden="true" data-reveal={revealDay === key || undefined}>
              {status === "complete" ? (
                <span className={styles.tick}><CheckIcon size={17} /></span>
              ) : <span className={styles.mark} />}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
