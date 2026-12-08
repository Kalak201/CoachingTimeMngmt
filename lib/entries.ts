import { isDate, todayLondon } from './dates';
import { amountFor, computePay, toMinutes } from './pay';

export interface EntryInput {
  date: string;
  actualStart: number;
  actualEnd: number;
  notes: string;
}

/** Checks a timesheet line typed by a coach. Pay itself is always worked out on the server. */
export function checkEntryInput(raw: any, now = new Date()): { ok: true; input: EntryInput } | { ok: false; message: string } {
  const date = String(raw?.date ?? '');
  if (!isDate(date)) return { ok: false, message: 'Choose the date of the session.' };
  if (date > todayLondon(now)) return { ok: false, message: 'You can’t log a session that hasn’t happened yet.' };
  if (date < '2020-01-01') return { ok: false, message: 'That date is too far back.' };
  const actualStart = toMinutes(raw?.actualStart);
  const actualEnd = toMinutes(raw?.actualEnd);
  if (actualStart === null) return { ok: false, message: 'Enter the time you started, e.g. 09:00.' };
  if (actualEnd === null) return { ok: false, message: 'Enter the time you finished, e.g. 11:00.' };
  if (actualEnd <= actualStart) return { ok: false, message: 'The finish time must be after the start time.' };
  const notes = String(raw?.notes ?? '').replace(/\s+/g, ' ').trim().slice(0, 300);
  return { ok: true, input: { date, actualStart, actualEnd, notes } };
}

/** The pay figures stored on a line. */
export function payFor(session: { startMin: number; endMin: number }, input: { actualStart: number; actualEnd: number }, rate: number) {
  const pay = computePay({ sessionStart: session.startMin, sessionEnd: session.endMin, actualStart: input.actualStart, actualEnd: input.actualEnd });
  return { ...pay, amount: amountFor(pay.paidMinutes, rate) };
}
