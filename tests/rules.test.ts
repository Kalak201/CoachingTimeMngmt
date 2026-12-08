import { test } from 'node:test';
import assert from 'node:assert/strict';
import { amountFor, computePay, toMinutes } from '../lib/pay';
import { checkEntryInput } from '../lib/entries';
import { normalisePayDetails } from '../lib/pay-details';
import { checkSessionInput } from '../lib/session-input';
import { normaliseSettings, DEFAULT_SETTINGS } from '../lib/settings';
import { buildInvoice, invoiceNumber } from '../lib/invoice';
import { invoicePdf } from '../lib/invoice-pdf';
import { cell, toCsv } from '../lib/csv';
import { monthRange, weekdayOf, addMonths, isDate } from '../lib/dates';

const s = (h: string) => toMinutes(h)!;
const pay = (ss: string, se: string, a: string, b: string) => computePay({ sessionStart: s(ss), sessionEnd: s(se), actualStart: s(a), actualEnd: s(b) });

test('full session is paid in full', () => {
  assert.equal(pay('09:00', '11:00', '09:00', '11:00').paidMinutes, 120);
});

test('a late start is not deducted', () => {
  const p = pay('09:00', '11:00', '09:20', '11:00');
  assert.equal(p.paidMinutes, 120);
  assert.equal(p.actualMinutes, 100);
});

test('an early finish is: paid up to the finish time', () => {
  const p = pay('09:00', '11:00', '09:00', '10:15');
  assert.equal(p.paidMinutes, 75);
  assert.equal(p.partial, true);
});

test('no overtime: staying late or arriving early pays the session only', () => {
  assert.equal(pay('09:00', '11:00', '08:30', '11:45').paidMinutes, 120);
});

test('finishing before the session starts pays nothing', () => {
  assert.equal(pay('09:00', '11:00', '07:00', '08:30').paidMinutes, 0);
});

test('amount is to the penny', () => {
  assert.equal(amountFor(120, 20), 40);
  assert.equal(amountFor(75, 20), 25);
  assert.equal(amountFor(50, 17.5), 14.58);
});

test('entry input: dates, times and order are checked', () => {
  const now = new Date('2026-12-08T12:00:00Z');
  assert.equal(checkEntryInput({ date: '2026-12-09', actualStart: '09:00', actualEnd: '10:00' }, now).ok, false, 'future date');
  assert.equal(checkEntryInput({ date: '2026-02-30', actualStart: '09:00', actualEnd: '10:00' }, now).ok, false, 'not a real date');
  assert.equal(checkEntryInput({ date: '2026-12-05', actualStart: '10:00', actualEnd: '09:00' }, now).ok, false, 'finish before start');
  assert.equal(checkEntryInput({ date: '2026-12-05', actualStart: '9am', actualEnd: '10:00' }, now).ok, false, 'bad time');
  const good = checkEntryInput({ date: '2026-12-05', actualStart: '09:00', actualEnd: '11:00', notes: '  covered   U12 ' }, now);
  assert.ok(good.ok);
  if (good.ok) assert.equal(good.input.notes, 'covered U12');
});

test('pay details are tidied and checked', () => {
  const r = normalisePayDetails({ utrNumber: '1234567890', bankSortCode: '200415', bankAccountNumber: '1234 5678' });
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.details.utrNumber, '12345 67890');
    assert.equal(r.details.bankSortCode, '20-04-15');
    assert.equal(r.details.bankAccountNumber, '12345678');
  }
  assert.equal(normalisePayDetails({ bankSortCode: '1234' }).ok, false);
  assert.equal(normalisePayDetails({ utrNumber: '123' }).ok, false);
  assert.ok(normalisePayDetails({}).ok, 'everything may be empty');
});

test('sessions need a name, venue, day and valid times', () => {
  assert.equal(checkSessionInput({ name: 'U12', venue: 'X', weekdays: [6], start: '11:00', end: '10:00' }).ok, false);
  assert.equal(checkSessionInput({ name: 'U12', venue: 'X', weekdays: [], start: '09:00', end: '10:00' }).ok, false);
  const r = checkSessionInput({ name: 'U12', venue: 'X', weekdays: [6, 6, 9, 1], start: '09:00', end: '10:30' });
  assert.ok(r.ok);
  if (r.ok) assert.deepEqual(r.input.weekdays, [1, 6]);
});

test('settings are validated', () => {
  assert.equal(normaliseSettings({ ...DEFAULT_SETTINGS, paymentTermsDays: 200 }).ok, false);
  assert.equal(normaliseSettings({ ...DEFAULT_SETTINGS, clubName: '' }).ok, false);
  const r = normaliseSettings({ ...DEFAULT_SETTINGS, invoicePrefix: 'lk-1', addressLines: 'A\n\nB' });
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.settings.invoicePrefix, 'LK1');
    assert.deepEqual(r.settings.addressLines, ['A', 'B']);
  }
});

test('dates', () => {
  assert.deepEqual(monthRange('2026-02'), { first: '2026-02-01', last: '2026-02-28' });
  assert.equal(weekdayOf('2026-12-05'), 6); // Saturday
  assert.equal(addMonths('2026-01', -1), '2025-12');
  assert.equal(isDate('2026-13-01'), false);
});

const coach = {
  id: '1f0e6d2a-0000-4000-8000-000000000001',
  name: 'Roland Test',
  email: 'r@example.com',
  jobTitle: 'Basketball Coach',
  hourlyRate: 20,
  utrNumber: '',
  bankName: 'Bank',
  bankAccountName: 'R Test',
  bankSortCode: '20-04-15',
  bankAccountNumber: '12345678',
  address: '',
};

test('invoice totals, number and dates', () => {
  const lines = [
    { date: '2026-11-07', sessionName: 'U12 Saturday', groupName: '', venue: 'Test Hall', venueCode: 'TH', actualStart: 540, actualEnd: 660, paidMinutes: 120, rate: 20, amount: 40 },
    { date: '2026-11-09', sessionName: 'Seniors', groupName: '', venue: 'Test Hall', venueCode: 'TH', actualStart: 1170, actualEnd: 1260, paidMinutes: 75, rate: 20, amount: 25 },
  ];
  const inv = buildInvoice('2026-11', DEFAULT_SETTINGS, coach, lines, new Date('2026-12-08T12:00:00Z'));
  assert.equal(inv.total, 65);
  assert.equal(inv.totalHours, 3.25);
  assert.equal(inv.issueDate, '2026-11-30', 'past month: issued on its last day');
  assert.equal(inv.dueDate, '2026-12-14');
  assert.equal(inv.number, invoiceNumber('LK', '2026-11', coach));
  assert.match(inv.number, /^LK-2026-11-ROL1F0$/);
  const current = buildInvoice('2026-12', DEFAULT_SETTINGS, coach, [], new Date('2026-12-08T12:00:00Z'));
  assert.equal(current.issueDate, '2026-12-08', 'current month: issued today');
});

test('invoice PDF builds, including many lines over several pages', async () => {
  const lines = Array.from({ length: 60 }, (_, i) => ({
    date: '2026-11-07',
    sessionName: `Session ${i} with a very long name that will need cutting down to fit — ok`,
    groupName: 'Group',
    venue: 'A venue with a long name too', venueCode: i % 2 ? 'KLC' : 'SCCS',
    actualStart: 540,
    actualEnd: 660,
    paidMinutes: 120,
    rate: 20,
    amount: 40,
  }));
  const pdf = await invoicePdf(buildInvoice('2026-11', DEFAULT_SETTINGS, { ...coach, name: 'Zoë “Test”' }, lines));
  assert.ok(pdf.length > 2000);
  assert.equal(Buffer.from(pdf.slice(0, 5)).toString(), '%PDF-');
});

test('CSV cells are quoted and spreadsheet formulas neutralised', () => {
  assert.equal(cell('a,b'), '"a,b"');
  assert.equal(cell('say "hi"'), '"say ""hi"""');
  assert.equal(cell('=HYPERLINK("x")'), `"'=HYPERLINK(""x"")"`);
  assert.equal(cell('-12.50'), '-12.50');
  assert.ok(toCsv([['a']]).startsWith('﻿'));
});

test('venue codes: worked out from the name, or the admin’s own', async () => {
  const { venueCode, codeFor, cleanVenueCode } = await import('../lib/venue-code');
  const { CLUB_TIMETABLE } = await import('../lib/club-timetable');
  assert.equal(venueCode('Kensington Leisure Centre'), 'KLC');
  assert.equal(venueCode('Kensington Leisure Centre (KLC)'), 'KLC');
  assert.equal(venueCode('St Charles Catholic Sixth Form College'), 'SCCS');
  assert.equal(venueCode('Moberly Sports Centre'), 'MSC');
  assert.equal(venueCode('Academy of Sport'), 'ACS');
  assert.equal(venueCode('Copperbox'), 'COP');
  assert.equal(codeFor('Kensington Leisure Centre', 'kens'), 'KENS');
  assert.equal(codeFor('Kensington Leisure Centre', ''), 'KLC');
  assert.equal(cleanVenueCode('a'), '');
  assert.equal(cleanVenueCode('toolong'), '');
  // Every club venue gets its own code, 3 or 4 letters.
  const names = [...new Set(CLUB_TIMETABLE.map((s) => s.venue))];
  const codes = names.map(venueCode);
  assert.equal(new Set(codes).size, names.length, `clash in ${codes.join(',')}`);
  for (const c of codes) assert.match(c, /^[A-Z]{3,4}$/);
});
