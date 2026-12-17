import type { ServiceItem } from './service.types';

export const RENEWAL_WARNING_DAYS = 15;
const DAY_MS = 86_400_000;

export function localDateKey(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function calendarDay(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null;
  return date.getTime() / DAY_MS;
}

export function isValidRenewalDate(value: string): boolean {
  return calendarDay(value) !== null;
}

// Compare calendar dates in the user's timezone, without DST or UTC-midnight drift.
export function renewalDaysRemaining(value?: string | null, now = new Date()): number | null {
  if (!value) return null;
  const day = calendarDay(value.includes('T') ? value.split('T')[0] : value);
  const today = calendarDay(localDateKey(now));
  return day === null || today === null ? null : day - today;
}

export function needsRenewal(service: Pick<ServiceItem, 'status' | 'renewalDate'>, now = new Date(), withinDays = RENEWAL_WARNING_DAYS): boolean {
  const days = renewalDaysRemaining(service.renewalDate, now);
  return service.status !== 'cancelled' && days !== null && days <= withinDays;
}
