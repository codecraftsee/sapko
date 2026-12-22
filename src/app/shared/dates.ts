import { differenceInCalendarDays, differenceInHours, differenceInMinutes, format, isValid, parseISO } from 'date-fns';
import { srLatn } from 'date-fns/locale/sr-Latn';

/**
 * Reads an API date: a UTC timestamp ending in `Z` or a `yyyy-mm-dd` date (local midnight).
 * An unreadable value becomes the epoch, so sorting and formatting never throw.
 */
export const parseApiDate = (iso: string): Date => {
  const date = parseISO(iso);
  return isValid(date) ? date : new Date(0);
};

/** Formats an API date or a Date with a date-fns pattern, in Serbian: `formatDate(d, 'd. MMMM yyyy.')`. */
export const formatDate = (value: string | Date, pattern: string): string =>
  format(typeof value === 'string' ? parseApiDate(value) : value, pattern, { locale: srLatn });

/** Today as `yyyy-mm-dd` in the user's time zone, the format of `<input type="date">`. */
export const todayIso = (now: Date = new Date()): string => format(now, 'yyyy-MM-dd');

/** "upravo", "pre 15 min", "pre 6 h", "juče", "pre 5 dana", then the full date after a month. */
export const relativeTime = (iso: string, now: Date = new Date()): string => {
  const date = parseApiDate(iso);
  const minutes = differenceInMinutes(now, date);
  if (minutes < 1) return 'upravo';
  if (minutes < 60) return `pre ${minutes} min`;
  const hours = differenceInHours(now, date);
  if (hours < 24) return `pre ${hours} h`;
  const days = differenceInCalendarDays(now, date);
  if (days === 1) return 'juče';
  if (days < 30) return `pre ${days} dana`;
  return formatDate(date, 'd. MMMM yyyy.');
};
