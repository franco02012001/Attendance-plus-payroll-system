/** Inclusive calendar-day count. YYYY-MM-DD strings sort and compare in order. */
export const MAX_PERIOD_DAYS = 62;

export function dayCount(from: string, to: string): number {
  return eachDate(from, to).length;
}

export function eachDate(from: string, to: string): string[] {
  if (to < from) return [];
  const dates: string[] = [];
  const cursor = new Date(`${from}T00:00:00.000Z`);
  const end = new Date(`${to}T00:00:00.000Z`);
  while (cursor <= end) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
}

/** 0 is Sunday, matching `Date#getUTCDay`, so schedules need no translation. */
export function weekday(date: string): number {
  return new Date(`${date}T00:00:00.000Z`).getUTCDay();
}

export function isWorkday(date: string, workDays: readonly number[]): boolean {
  return workDays.includes(weekday(date));
}

export function countWorkdays(from: string, to: string, workDays: readonly number[]): number {
  return eachDate(from, to).filter((date) => isWorkday(date, workDays)).length;
}

/** en-CA prints YYYY-MM-DD, the same form stored on attendance and leave. */
export function workDate(instant: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(instant);
}
