import { entriesForMonth, getCoach, getSettings } from '@/lib/data';
import { isMonth } from '@/lib/dates';
import { buildInvoice } from '@/lib/invoice';
import { invoicePdf } from '@/lib/invoice-pdf';
import { CSV_HEADER, csvRow, toCsv } from '@/lib/csv';
import { fail, handle, requireUser } from '@/lib/http';

/**
 * A coach's invoice for a month: ?month=YYYY-MM&format=pdf|csv[&coachId=…].
 * Coaches get their own; the admin can get anyone's.
 */
export async function GET(req: Request) {
  return handle(async () => {
    const u = await requireUser();
    const p = new URL(req.url).searchParams;
    const month = p.get('month');
    if (!isMonth(month)) return fail('Choose a month.');
    const coachId = u.role === 'admin' && p.get('coachId') ? p.get('coachId')! : u.id;
    const coach = await getCoach(coachId);
    if (!coach) return fail('Coach not found.', 404);

    const [club, entries] = await Promise.all([getSettings(), entriesForMonth(month, coach.id)]);
    const inv = buildInvoice(month, club, coach, entries);
    const fileBase = `${inv.number}_${coach.name.replace(/[^A-Za-z0-9]+/g, '-')}`;

    if (p.get('format') === 'csv') {
      const rows = [CSV_HEADER, ...entries.map((e) => csvRow({ ...e, coachName: coach.name, invoiceNumber: inv.number }))];
      rows.push(['', '', '', '', '', '', '', '', '', 'TOTAL', inv.totalHours.toFixed(2), '', inv.total.toFixed(2), '']);
      return new Response(toCsv(rows), {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${fileBase}.csv"`,
          'Cache-Control': 'no-store',
        },
      });
    }

    const pdf = await invoicePdf(inv);
    return new Response(Buffer.from(pdf), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `${p.get('download') === '1' ? 'attachment' : 'inline'}; filename="${fileBase}.pdf"`,
        'Cache-Control': 'no-store',
      },
    });
  });
}
