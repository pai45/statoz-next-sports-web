import { addLocalCalendarDays, localDateKey } from "./state/streak-store";

type DayStatus = "upcoming" | "complete" | "pending" | "missed" | "empty";

export function streakWeek(activeDays: readonly string[], reference: Date) {
  const completed = new Set(activeDays);
  const firstCompletion = activeDays.reduce<string | undefined>((first, day) => !first || day < first ? day : first, undefined);
  const today = localDateKey(reference);
  const daysSinceMonday = (reference.getDay() + 6) % 7;
  const monday = addLocalCalendarDays(reference, -daysSinceMonday);

  return Array.from({ length: 7 }, (_, offset) => {
    const date = addLocalCalendarDays(monday, offset);
    const key = localDateKey(date);
    const isToday = key === today;
    const status: DayStatus = key > today ? "upcoming"
      : completed.has(key) ? "complete"
      : isToday ? "pending"
      : firstCompletion && key > firstCompletion ? "missed"
      : "empty";
    return { date, key, isToday, status };
  });
}
