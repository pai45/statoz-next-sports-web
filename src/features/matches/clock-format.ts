/** How a time is written: 19:30, or 7:30 pm. Spread it into the options of a date format. */
export type ClockFormat = Pick<Intl.DateTimeFormatOptions, 'hour' | 'minute' | 'hour12'>;
export const clock24: ClockFormat = { hour: '2-digit', minute: '2-digit', hour12: false };
export const clock12: ClockFormat = { hour: 'numeric', minute: '2-digit', hour12: true };
