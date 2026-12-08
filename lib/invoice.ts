import { addDays, monthRange, todayLondon, ukDate } from './dates';
import { hoursDecimal } from './pay';
import type { ClubSettings } from './settings';

export interface InvoiceCoach {
  id: string;
  name: string;
  email: string;
  jobTitle: string;
  hourlyRate: number;
  utrNumber: string;
  bankName: string;
  bankAccountName: string;
  bankSortCode: string;
  bankAccountNumber: string;
  address: string;
}

export interface InvoiceLineInput {
  date: string;
  sessionName: string;
  groupName: string;
  venue: string;
  /** Short code printed in the venue column; the full names are listed under the table. */
  venueCode: string;
  actualStart: number;
  actualEnd: number;
  paidMinutes: number;
  rate: number;
  amount: number;
}

export interface Invoice {
  number: string;
  issueDate: string;
  dueDate: string;
  periodFrom: string;
  periodTo: string;
  club: ClubSettings;
  coach: InvoiceCoach;
  lines: (InvoiceLineInput & { hours: number })[];
  totalHours: number;
  totalMinutes: number;
  total: number;
}

/** "LK-2026-11-ROLA" style: club prefix, month, first letters of the coach's name + id. */
export function invoiceNumber(prefix: string, month: string, coach: { id: string; name: string }): string {
  const letters = coach.name.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3).padEnd(3, 'X');
  return `${prefix}-${month}-${letters}${coach.id.replace(/-/g, '').slice(0, 3).toUpperCase()}`;
}

export function buildInvoice(month: string, club: ClubSettings, coach: InvoiceCoach, lines: InvoiceLineInput[], now = new Date()): Invoice {
  const { first, last } = monthRange(month);
  const today = todayLondon(now);
  // Issued on the last day of the month, or today if the month isn't over yet.
  const issueDate = today < last ? today : last;
  const withHours = lines.map((l) => ({ ...l, hours: hoursDecimal(l.paidMinutes) }));
  const totalMinutes = lines.reduce((s, l) => s + l.paidMinutes, 0);
  const total = Math.round(lines.reduce((s, l) => s + l.amount, 0) * 100) / 100;
  return {
    number: invoiceNumber(club.invoicePrefix, month, coach),
    issueDate,
    dueDate: addDays(issueDate, club.paymentTermsDays),
    periodFrom: first,
    periodTo: last,
    club,
    coach,
    lines: withHours,
    totalHours: hoursDecimal(totalMinutes),
    totalMinutes,
    total,
  };
}

export const fmtDate = ukDate;
