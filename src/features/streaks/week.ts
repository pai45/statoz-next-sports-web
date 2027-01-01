import { addLocalCalendarDays, localDateFromKey, localDateKey } from "./state/streak-store";

export type DayStatus = "upcoming" | "complete" | "pending" | "missed" | "empty";

export type StreakDay = {
  date: Date;
  key: string;
  isToday: boolean;
  status: DayStatus;
  /** The day after it was played too and stands next to it, so the chain runs on. A row ends on Sunday, a month on its last day. */
  joined: boolean;
};

const earliest = (activeDays: readonly string[]) => activeDays.reduce<string | undefined>((first, day) => (!first || day < first ? day : first), undefined);
const weekdayFromMonday = (date: Date) => (date.getDay() + 6) % 7;

function reader(activeDays: readonly string[], reference: Date): (date: Date) => StreakDay {
  const completed = new Set(activeDays);
  const firstCompletion = earliest(activeDays);
  const today = localDateKey(reference);
  return (date) => {
    const key = localDateKey(date);
    const isToday = key === today;
    const status: DayStatus = key > today ? "upcoming"
      : completed.has(key) ? "complete"
      : isToday ? "pending"
      : firstCompletion && key > firstCompletion ? "missed"
      : "empty";
    return { date, key, isToday, status, joined: status === "complete" && date.getDay() !== 0 && completed.has(localDateKey(addLocalCalendarDays(date, 1))) };
  };
}

export function streakWeek(activeDays: readonly string[], reference: Date): StreakDay[] {
  const read = reader(activeDays, reference);
  const monday = addLocalCalendarDays(reference, -weekdayFromMonday(reference));
  return Array.from({ length: 7 }, (_, offset) => read(addLocalCalendarDays(monday, offset)));
}

/** A month of days, `back` months before the one `reference` is in, and how many weekdays stand empty before the first. */
export function streakMonth(activeDays: readonly string[], reference: Date, back = 0): { first: Date; lead: number; days: StreakDay[] } {
  const read = reader(activeDays, reference);
  const first = new Date(reference.getFullYear(), reference.getMonth() - back, 1, 12);
  const length = new Date(first.getFullYear(), first.getMonth() + 1, 0, 12).getDate();
  const days = Array.from({ length }, (_, offset) => read(addLocalCalendarDays(first, offset)));
  days[length - 1].joined = false;
  return { first, lead: weekdayFromMonday(first), days };
}

/** How many months back the calendar has anything to show. */
export function monthsOnRecord(activeDays: readonly string[], reference: Date): number {
  const key = earliest(activeDays);
  const first = key ? localDateFromKey(key) : null;
  if (!first) return 0;
  return Math.max(0, (reference.getFullYear() - first.getFullYear()) * 12 + reference.getMonth() - first.getMonth());
}
