import type { IsoDay } from './types';

// Calendar-day arithmetic in UTC, so results don't depend on the viewer's time zone.

const DAY = 86_400_000;

export function toDay(d: Date): IsoDay {
  return d.toISOString().slice(0, 10);
}

export function today(): IsoDay {
  // The founder's calendar day in Munich, not UTC.
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' }).format(new Date());
}

export function addDays(day: IsoDay, n: number): IsoDay {
  return toDay(new Date(Date.parse(day) + n * DAY));
}

/** b minus a, in whole days. */
export function daysBetween(a: IsoDay, b: IsoDay): number {
  return Math.round((Date.parse(b) - Date.parse(a)) / DAY);
}

/** "Sat 12 Dec" */
export function formatDay(day: IsoDay): string {
  return new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(
    new Date(day),
  );
}

/** "12 Dec 2026" */
export function formatLongDay(day: IsoDay): string {
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(day),
  );
}

/** "14 Nov" */
export function formatShortDay(day: IsoDay): string {
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(day));
}

/** Relative label for something N days after an event: "Week 1", "Week 3", "Month 2". */
export function relativeLabel(days: number): string {
  if (days <= 21) return `Week ${Math.max(1, Math.ceil(days / 7))}`;
  return `Month ${Math.ceil(days / 30)}`;
}
