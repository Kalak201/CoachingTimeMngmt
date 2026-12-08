import 'server-only';
import { one, query } from './db';
import { DEFAULT_SETTINGS, type ClubSettings } from './settings';
import { monthRange } from './dates';
import { codeFor } from './venue-code';

export async function getSettings(): Promise<ClubSettings> {
  const row = await one<{ value: Partial<ClubSettings> }>("SELECT value FROM settings WHERE key = 'club'");
  return { ...DEFAULT_SETTINGS, ...(row?.value || {}) };
}

export interface Coach {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'coach';
  hourlyRate: number;
  jobTitle: string;
  active: boolean;
  utrNumber: string;
  bankName: string;
  bankAccountName: string;
  bankSortCode: string;
  bankAccountNumber: string;
  address: string;
}

export const COACH_COLUMNS = `id, name, email, role, hourly_rate, job_title, active, utr_number, bank_name,
  bank_account_name, bank_sort_code, bank_account_number, address`;

export function toCoach(r: any): Coach {
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    role: r.role,
    hourlyRate: Number(r.hourly_rate),
    jobTitle: r.job_title,
    active: r.active,
    utrNumber: r.utr_number,
    bankName: r.bank_name,
    bankAccountName: r.bank_account_name,
    bankSortCode: r.bank_sort_code,
    bankAccountNumber: r.bank_account_number,
    address: r.address,
  };
}

export async function getCoach(id: string): Promise<Coach | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const r = await one(`SELECT ${COACH_COLUMNS} FROM users WHERE id = $1`, [id]);
  return r ? toCoach(r) : null;
}

export interface Session {
  id: string;
  name: string;
  groupName: string;
  venue: string;
  /** Code printed on invoices (the admin's own, or worked out from the venue name). */
  venueCode: string;
  /** The admin's own code; "" = automatic. */
  venueCodeSet: string;
  weekdays: number[];
  startMin: number;
  endMin: number;
  active: boolean;
}

export function toSession(r: any): Session {
  return {
    id: r.id,
    name: r.name,
    groupName: r.group_name,
    venue: r.venue,
    venueCode: codeFor(r.venue, r.venue_code),
    venueCodeSet: r.venue_code || '',
    weekdays: (r.weekdays || []).map(Number),
    startMin: Number(r.start_min),
    endMin: Number(r.end_min),
    active: r.active,
  };
}

export interface Entry {
  id: string;
  coachId: string;
  coachName?: string;
  sessionId: string;
  date: string;
  sessionName: string;
  groupName: string;
  venue: string;
  venueCode: string;
  sessionStart: number;
  sessionEnd: number;
  actualStart: number;
  actualEnd: number;
  paidMinutes: number;
  rate: number;
  amount: number;
  notes: string;
}

export const ENTRY_COLUMNS = `e.id, e.coach_id, u.name AS coach_name, e.session_id, to_char(e.work_date, 'YYYY-MM-DD') AS work_date,
  e.session_name, e.group_name, e.venue, e.venue_code, e.session_start, e.session_end, e.actual_start, e.actual_end,
  e.paid_minutes, e.rate, e.amount, e.notes`;

export function toEntry(r: any): Entry {
  return {
    id: r.id,
    coachId: r.coach_id,
    coachName: r.coach_name,
    sessionId: r.session_id,
    date: r.work_date,
    sessionName: r.session_name,
    groupName: r.group_name,
    venue: r.venue,
    // Lines logged before venue codes existed get the automatic code.
    venueCode: codeFor(r.venue, r.venue_code),
    sessionStart: Number(r.session_start),
    sessionEnd: Number(r.session_end),
    actualStart: Number(r.actual_start),
    actualEnd: Number(r.actual_end),
    paidMinutes: Number(r.paid_minutes),
    rate: Number(r.rate),
    amount: Number(r.amount),
    notes: r.notes,
  };
}

/** A month's lines, oldest first. coachId null = every coach. */
export async function entriesForMonth(month: string, coachId: string | null): Promise<Entry[]> {
  const { first, last } = monthRange(month);
  const rows = await query(
    `SELECT ${ENTRY_COLUMNS} FROM entries e JOIN users u ON u.id = e.coach_id
     WHERE e.deleted_at IS NULL AND e.work_date BETWEEN $1 AND $2 AND ($3::uuid IS NULL OR e.coach_id = $3)
     ORDER BY e.work_date, e.actual_start, u.name`,
    [first, last, coachId],
  );
  return rows.map(toEntry);
}
