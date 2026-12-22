import { formatDate, parseApiDate, relativeTime, todayIso } from './dates';

/** An API timestamp (UTC, `Z`) for a moment given in the test machine's local time. */
const api = (...parts: [number, number, number, number?, number?, number?]): string =>
  new Date(parts[0], parts[1], parts[2], parts[3] ?? 0, parts[4] ?? 0, parts[5] ?? 0).toISOString();

describe('date helpers', () => {
  it('reads API timestamps and dates', () => {
    expect(parseApiDate('2026-12-10T10:00:00Z').toISOString()).toBe('2026-12-10T10:00:00.000Z');
    expect(parseApiDate('2026-12-10T10:00:00+01:00').toISOString()).toBe('2026-12-10T09:00:00.000Z');
    // A plain date is that day at local midnight, so it never shows as the day before.
    expect(parseApiDate('2026-11-03').getDate()).toBe(3);
    expect(parseApiDate('not a date').getTime()).toBe(0);
  });

  it('formats dates in Serbian', () => {
    expect(formatDate('2026-11-03', 'd.M.yyyy.')).toBe('3.11.2026.');
    expect(formatDate(new Date(2026, 11, 22), 'd. MMMM yyyy.')).toBe('22. decembar 2026.');
    expect(formatDate(api(2026, 2, 5, 12), 'd. MMMM')).toBe('5. mart');
  });

  it('formats today as a local yyyy-mm-dd date', () => {
    expect(todayIso(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
    expect(todayIso(new Date(2026, 11, 31, 0, 5))).toBe('2026-12-31');
  });

  it('describes how long ago something happened', () => {
    const now = new Date(2026, 11, 10, 12, 0);
    expect(relativeTime(api(2026, 11, 10, 11, 59, 40), now)).toBe('upravo');
    expect(relativeTime(api(2026, 11, 10, 11, 45), now)).toBe('pre 15 min');
    expect(relativeTime(api(2026, 11, 10, 6), now)).toBe('pre 6 h');
    expect(relativeTime(api(2026, 11, 9, 10), now)).toBe('juče');
    expect(relativeTime(api(2026, 11, 5, 12), now)).toBe('pre 5 dana');
    expect(relativeTime(api(2026, 9, 1, 12), now)).toBe('1. oktobar 2026.');
  });

  it('says "juče" for the previous calendar day, not for anything about a day old', () => {
    const morning = new Date(2026, 11, 10, 10, 0);
    // 23:00 last night is 11 hours ago: still counted in hours.
    expect(relativeTime(api(2026, 11, 9, 23), morning)).toBe('pre 11 h');
    // 08:00 two days ago is 50 hours ago, but two calendar days.
    expect(relativeTime(api(2026, 11, 8, 8), morning)).toBe('pre 2 dana');
  });
});
