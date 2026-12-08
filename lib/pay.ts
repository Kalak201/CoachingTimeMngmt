/**
 * Coach pay for one practice session.
 *
 * Club rule (same as the London Knights club app):
 * - The actual start / finish times are always shown exactly as entered.
 * - Pay is the session length. No overtime: never more than the session,
 *   however long the coach stays.
 * - A late start never cuts pay (pay counts from the session start).
 * - An early finish does: pay stops at the actual finish time.
 */

export interface PayInput {
  /** Scheduled session, minutes after midnight. */
  sessionStart: number;
  sessionEnd: number;
  /** Actual times, minutes after midnight. */
  actualStart: number;
  actualEnd: number;
}

export interface PayResult {
  /** Minutes actually between start and finish (shown as entered). */
  actualMinutes: number;
  /** Minutes paid (never more than the session length). */
  paidMinutes: number;
  /** True when the coach didn't cover the whole session. */
  partial: boolean;
  sessionMinutes: number;
}

export function computePay({ sessionStart, sessionEnd, actualStart, actualEnd }: PayInput): PayResult {
  const sessionMinutes = Math.max(0, sessionEnd - sessionStart);
  const actualMinutes = Math.max(0, actualEnd - actualStart);
  // Counted from the session start (late start not deducted) to the finish, capped at the session end.
  const paidMinutes =
    actualEnd > actualStart ? Math.max(0, Math.min(sessionMinutes, Math.min(actualEnd, sessionEnd) - sessionStart)) : 0;
  return { actualMinutes, paidMinutes, partial: paidMinutes < sessionMinutes, sessionMinutes };
}

/** "HH:MM" → minutes after midnight; null if not a valid time. */
export function toMinutes(value: string | undefined | null): number | null {
  const m = String(value || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

/** Minutes after midnight → "HH:MM". */
export function hhmm(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** Duration as "1h 30m" (or "45m"). */
export function duration(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (!h) return `${r}m`;
  return r ? `${h}h ${r}m` : `${h}h`;
}

/** Hours as a decimal, e.g. 90 → 1.5. */
export function hoursDecimal(minutes: number): number {
  return Math.round((minutes / 60) * 100) / 100;
}

/** Pounds, to the penny. */
export function amountFor(paidMinutes: number, ratePerHour: number): number {
  return Math.round((paidMinutes / 60) * ratePerHour * 100) / 100;
}

export function money(amount: number): string {
  return `£${amount.toFixed(2)}`;
}
