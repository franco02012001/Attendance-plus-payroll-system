import { isWorkday } from '../../common/dates';

export function minutesInZone(instant: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(instant);
  const hour = Number(parts.find((part) => part.type === 'hour')?.value ?? 0);
  const minute = Number(parts.find((part) => part.type === 'minute')?.value ?? 0);
  return hour * 60 + minute;
}

export function minutesBetween(clockIn: Date, clockOut: Date): number {
  return Math.max(Math.round((clockOut.getTime() - clockIn.getTime()) / 60000), 0);
}

export function attendanceStatus(
  clockIn: Date,
  schedule: { startTime: string; graceMinutes: number },
  timeZone: string,
): 'present' | 'late' {
  const [hour, minute] = schedule.startTime.split(':').map(Number);
  const allowed = hour * 60 + minute + schedule.graceMinutes;
  return minutesInZone(clockIn, timeZone) > allowed ? 'late' : 'present';
}

export function onWorkday(date: string, workDays: readonly number[]): boolean {
  return isWorkday(date, workDays);
}
