import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { ukDate } from './dates';
import { hhmm } from './pay';
import type { Invoice } from './invoice';

const A4 = { w: 595.28, h: 841.89 };
const M = 42; // page margin
const INK = rgb(0.06, 0.09, 0.16);
const MUTED = rgb(0.39, 0.45, 0.53);
const LINE = rgb(0.85, 0.87, 0.9);
const BRAND = rgb(0.47, 0.09, 0.2); // club maroon
const SOFT = rgb(0.97, 0.97, 0.98);

/** Helvetica only knows Latin-1 (WinAnsi): swap anything else for something it can print. */
function safe(s: string): string {
  return String(s ?? '')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/—/g, '-')
    .replace(/[^\x20-\x7E -ÿ–€£]/g, '');
}

function fit(text: string, font: PDFFont, size: number, max: number): string {
  let t = safe(text);
  if (font.widthOfTextAtSize(t, size) <= max) return t;
  while (t.length > 1 && font.widthOfTextAtSize(`${t}...`, size) > max) t = t.slice(0, -1);
  return `${t.trimEnd()}...`;
}

const gbp = (n: number) => `£${n.toFixed(2)}`;

export async function invoicePdf(inv: Invoice): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Invoice ${inv.number}`);
  doc.setAuthor(inv.coach.name);
  doc.setSubject(`${inv.club.clubName} coaching, ${ukDate(inv.periodFrom)} to ${ukDate(inv.periodTo)}`);
  const reg = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  let page: PDFPage = doc.addPage([A4.w, A4.h]);
  let y = A4.h - M;
  const write = (p: PDFPage, t: string, x: number, yy: number, size = 9, font = reg, color = INK) =>
    p.drawText(safe(t), { x, y: yy, size, font, color });
  const writeRight = (p: PDFPage, t: string, xRight: number, yy: number, size = 9, font = reg, color = INK) =>
    p.drawText(safe(t), { x: xRight - font.widthOfTextAtSize(safe(t), size), y: yy, size, font, color });

  // ---- Header: club on the left, invoice facts on the right ----
  page.drawRectangle({ x: 0, y: A4.h - 6, width: A4.w, height: 6, color: BRAND });
  write(page, inv.club.clubName, M, y - 8, 15, bold);
  let cy = y - 24;
  for (const l of inv.club.addressLines) {
    write(page, l, M, cy, 9, reg, MUTED);
    cy -= 12;
  }
  const contact = [inv.club.email, inv.club.website].filter(Boolean).join('   |   ');
  if (contact) {
    write(page, contact, M, cy, 9, reg, MUTED);
    cy -= 12;
  }

  const rx = A4.w - M;
  writeRight(page, 'INVOICE', rx, y - 10, 22, bold, BRAND);
  const facts: [string, string][] = [
    ['Invoice no.', inv.number],
    ['Invoice date', ukDate(inv.issueDate)],
    ['Payment due', ukDate(inv.dueDate)],
    ['Period', `${ukDate(inv.periodFrom)} – ${ukDate(inv.periodTo)}`],
  ];
  let fy = y - 30;
  for (const [k, v] of facts) {
    writeRight(page, v, rx, fy, 9, bold);
    writeRight(page, k, rx - bold.widthOfTextAtSize(safe(v), 9) - 10, fy, 9, reg, MUTED);
    fy -= 13;
  }
  y = Math.min(cy, fy) - 14;

  // ---- From (coach) / Bill to (club) ----
  const colW = (A4.w - 2 * M - 16) / 2;
  const boxTop = y;
  const fromLines = [
    inv.coach.name,
    inv.coach.jobTitle,
    ...inv.coach.address.split('\n').filter(Boolean),
    inv.coach.email,
    inv.coach.utrNumber ? `UTR: ${inv.coach.utrNumber}` : '',
  ].filter(Boolean);
  const billLines = [inv.club.clubName, inv.club.billToLine, ...inv.club.addressLines, inv.club.email].filter(Boolean);
  const boxH = 30 + Math.max(fromLines.length, billLines.length) * 12;
  for (const [i, title, lines] of [
    [0, 'FROM (COACH)', fromLines],
    [1, 'BILL TO', billLines],
  ] as [number, string, string[]][]) {
    const x = M + i * (colW + 16);
    page.drawRectangle({ x, y: boxTop - boxH, width: colW, height: boxH, color: SOFT, borderColor: LINE, borderWidth: 0.6 });
    write(page, title, x + 12, boxTop - 16, 7.5, bold, MUTED);
    lines.forEach((l, j) => write(page, fit(l, j === 0 ? bold : reg, 9.5, colW - 24), x + 12, boxTop - 32 - j * 12, 9.5, j === 0 ? bold : reg));
  }
  y = boxTop - boxH - 24;

  // ---- Line items ----
  const cols = [
    { label: 'DATE', w: 62, align: 'l' as const },
    // Venue is a short code (KLC); the full names are listed under the table.
    { label: 'SESSION', w: 210, align: 'l' as const },
    { label: 'VENUE', w: 44, align: 'l' as const },
    { label: 'TIMES', w: 70, align: 'l' as const },
    { label: 'HOURS', w: 40, align: 'r' as const },
    { label: 'RATE', w: 40, align: 'r' as const },
    { label: 'AMOUNT', w: 0, align: 'r' as const },
  ];
  cols[cols.length - 1].w = A4.w - 2 * M - cols.slice(0, -1).reduce((s, c) => s + c.w, 0);

  const header = (p: PDFPage, yy: number) => {
    p.drawRectangle({ x: M, y: yy - 6, width: A4.w - 2 * M, height: 20, color: INK });
    let x = M + 6;
    for (const c of cols) {
      if (c.align === 'l') write(p, c.label, x, yy, 7.5, bold, rgb(1, 1, 1));
      else writeRight(p, c.label, x + c.w - 12, yy, 7.5, bold, rgb(1, 1, 1));
      x += c.w;
    }
    return yy - 24;
  };

  write(page, `Coaching sessions (${inv.lines.length})`, M, y, 11, bold);
  y = header(page, y - 22);

  const rowH = 18;
  inv.lines.forEach((l, idx) => {
    if (y < M + 150) {
      page = doc.addPage([A4.w, A4.h]);
      y = header(page, A4.h - M - 10);
    }
    if (idx % 2 === 1) page.drawRectangle({ x: M, y: y - 6, width: A4.w - 2 * M, height: rowH, color: SOFT });
    const session = l.groupName && l.groupName !== l.sessionName ? `${l.sessionName} – ${l.groupName}` : l.sessionName;
    const cells = [ukDate(l.date), session, l.venueCode || l.venue,`${hhmm(l.actualStart)}–${hhmm(l.actualEnd)}`, l.hours.toFixed(2), gbp(l.rate), gbp(l.amount)];
    let x = M + 6;
    cells.forEach((c, i) => {
      const col = cols[i];
      if (col.align === 'l') write(page, fit(c, reg, 8.5, col.w - 8), x, y, 8.5);
      else writeRight(page, c, x + col.w - 12, y, 8.5, i === cells.length - 1 ? bold : reg);
      x += col.w;
    });
    y -= rowH;
  });
  if (!inv.lines.length) {
    write(page, 'No sessions recorded for this period.', M + 6, y, 9, reg, MUTED);
    y -= rowH;
  }
  page.drawLine({ start: { x: M, y: y + 8 }, end: { x: A4.w - M, y: y + 8 }, thickness: 0.6, color: LINE });

  // ---- Venue key (left) and totals (right), side by side ----
  const venues = new Map<string, string>();
  for (const l of inv.lines) if (l.venueCode && !venues.has(l.venueCode)) venues.set(l.venueCode, l.venue);
  const keyRows = [...venues.entries()].sort(([a], [b]) => a.localeCompare(b));
  const keyNeeds = keyRows.length ? 22 + keyRows.length * 12 : 0;
  if (y - 10 - Math.max(keyNeeds, 50) < M + 20) {
    page = doc.addPage([A4.w, A4.h]);
    y = A4.h - M - 10;
  }
  y -= 10;
  const blockTop = y;
  let ky = blockTop;
  if (keyRows.length) {
    const keyW = A4.w - 2 * M - 250;
    write(page, 'VENUES', M, ky, 7.5, bold, MUTED);
    ky -= 14;
    for (const [code, name] of keyRows) {
      write(page, code, M, ky, 8.5, bold);
      write(page, fit(name, reg, 8.5, keyW - 44), M + 40, ky, 8.5, reg, MUTED);
      ky -= 12;
    }
  }
  const tx = A4.w - M;
  writeRight(page, `${inv.totalHours.toFixed(2)} h`, tx, y, 9.5, bold);
  writeRight(page, 'Total hours', tx - 90, y, 9.5, reg, MUTED);
  y -= 22;
  page.drawRectangle({ x: tx - 230, y: y - 9, width: 230, height: 28, color: BRAND });
  writeRight(page, gbp(inv.total), tx - 12, y, 14, bold, rgb(1, 1, 1));
  write(page, 'TOTAL DUE', tx - 218, y + 1, 10, bold, rgb(1, 1, 1));
  y = Math.min(y - 40, ky - 18);

  // ---- Payment details ----
  const bank: [string, string][] = [
    ['Account name', inv.coach.bankAccountName],
    ['Bank', inv.coach.bankName],
    ['Sort code', inv.coach.bankSortCode],
    ['Account number', inv.coach.bankAccountNumber],
  ].filter(([, v]) => v) as [string, string][];
  if (y < M + 90) {
    page = doc.addPage([A4.w, A4.h]);
    y = A4.h - M - 10;
  }
  write(page, 'PAYMENT DETAILS', M, y, 7.5, bold, MUTED);
  y -= 14;
  write(page, `Bank transfer within ${inv.club.paymentTermsDays} days of the invoice date.`, M, y, 9);
  y -= 14;
  if (bank.length) {
    for (const [k, v] of bank) {
      write(page, k, M, y, 9, reg, MUTED);
      write(page, v, M + 90, y, 9, bold);
      y -= 13;
    }
  } else {
    write(page, 'Bank details not provided yet.', M, y, 9, reg, MUTED);
    y -= 13;
  }

  // ---- Footer on every page ----
  const pages = doc.getPages();
  pages.forEach((p, i) => {
    p.drawLine({ start: { x: M, y: M - 4 }, end: { x: A4.w - M, y: M - 4 }, thickness: 0.5, color: LINE });
    write(p, `${inv.number}  -  ${inv.coach.name}`, M, M - 18, 7.5, reg, MUTED);
    writeRight(p, `Page ${i + 1} of ${pages.length}`, A4.w - M, M - 18, 7.5, reg, MUTED);
  });

  return doc.save();
}
