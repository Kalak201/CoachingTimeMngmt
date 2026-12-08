import { ukDate } from './dates';
import { hhmm, hoursDecimal } from './pay';

/** One CSV cell: quoted when needed; formula-looking text is neutralised for spreadsheets. */
export function cell(v: unknown): string {
  let s = v === null || v === undefined ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: unknown[][]): string {
  // BOM so Excel opens £ and accents correctly.
  return `﻿${rows.map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`;
}

export interface CsvLine {
  invoiceNumber?: string;
  coachName: string;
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

export const CSV_HEADER = [
  'Invoice',
  'Coach',
  'Date',
  'Session',
  'Group',
  'Venue',
  'Venue code',
  'Session start',
  'Session end',
  'Actual start',
  'Actual finish',
  'Paid hours',
  'Rate (GBP/h)',
  'Amount (GBP)',
  'Notes',
];

/** Totals row lined up under Paid hours and Amount. */
export function csvTotalRow(hours: number, amount: number): unknown[] {
  const row: unknown[] = CSV_HEADER.map(() => '');
  row[CSV_HEADER.indexOf('Paid hours') - 1] = 'TOTAL';
  row[CSV_HEADER.indexOf('Paid hours')] = hours.toFixed(2);
  row[CSV_HEADER.indexOf('Amount (GBP)')] = amount.toFixed(2);
  return row;
}

export function csvRow(l: CsvLine): unknown[] {
  return [
    l.invoiceNumber || '',
    l.coachName,
    ukDate(l.date),
    l.sessionName,
    l.groupName,
    l.venue,
    l.venueCode,
    hhmm(l.sessionStart),
    hhmm(l.sessionEnd),
    hhmm(l.actualStart),
    hhmm(l.actualEnd),
    hoursDecimal(l.paidMinutes).toFixed(2),
    l.rate.toFixed(2),
    l.amount.toFixed(2),
    l.notes,
  ];
}
