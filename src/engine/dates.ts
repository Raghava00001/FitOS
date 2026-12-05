// Date helpers shared by every engine and screen.
//
// FitOS stores two kinds of dates:
//   - day keys ("YYYY-MM-DD") for habits, check-ins and daily totals
//   - full ISO timestamps for workout and food logs
// "Today" always means the user's local calendar day, never the UTC day,
// otherwise anything logged between local midnight and the UTC rollover
// (00:00-05:30 in India) lands on the wrong day.

const MS_PER_DAY = 1000 * 60 * 60 * 24;
const DAY_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** YYYY-MM-DD for the given moment in the device's local timezone. */
export const localDateKey = (date = new Date()) => {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
};

/** Normalizes a day key or ISO timestamp to the local day key it falls on. */
export const toLocalDayKey = (value: string) => {
  if (DAY_KEY_PATTERN.test(value)) return value;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value.slice(0, 10) : localDateKey(parsed);
};

const dayKeyToLocalMidnight = (value: string) => new Date(`${toLocalDayKey(value)}T00:00:00`);

/** Whole calendar days between two dates (day keys or timestamps), ignoring order. */
export const daysBetween = (dateA: string, dateB: string) => {
  const diff = Math.abs(dayKeyToLocalMidnight(dateA).getTime() - dayKeyToLocalMidnight(dateB).getTime());
  // Round rather than floor so DST shifts (23h / 25h days) still count as one day.
  return Math.round(diff / MS_PER_DAY);
};

/** Day key of the Monday that starts the week containing the given date. */
export const weekStartKey = (value: string) => {
  const date = dayKeyToLocalMidnight(value);
  const offsetFromMonday = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - offsetFromMonday);
  return localDateKey(date);
};

/** Day key `days` days before the given key. */
export const shiftDayKey = (value: string, days: number) => {
  const date = dayKeyToLocalMidnight(value);
  date.setDate(date.getDate() + days);
  return localDateKey(date);
};

/**
 * Day keys for a month laid out in Sunday-first weeks, padded with null to whole weeks.
 * A month needs 5 or 6 rows (a 31-day month starting on Friday or Saturday needs 6).
 */
export const monthGridDayKeys = (year: number, monthIndex: number): Array<string | null> => {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const offset = new Date(year, monthIndex, 1).getDay();
  const cellCount = Math.ceil((offset + daysInMonth) / 7) * 7;
  return Array.from({ length: cellCount }, (_, cellIndex) => {
    const day = cellIndex - offset + 1;
    return day < 1 || day > daysInMonth ? null : localDateKey(new Date(year, monthIndex, day));
  });
};
