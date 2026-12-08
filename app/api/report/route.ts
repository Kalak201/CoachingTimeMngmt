import { query } from '@/lib/db';
import { entriesForMonth, getSettings } from '@/lib/data';
import { isMonth, thisMonth } from '@/lib/dates';
import { invoiceNumber } from '@/lib/invoice';
import { CSV_HEADER, csvRow, toCsv } from '@/lib/csv';
import { fail, handle, ok, requireAdmin } from '@/lib/http';
import { hoursDecimal } from '@/lib/pay';

/**
 * Admin: the month across every coach. JSON totals per coach, or ?format=csv for every
 * line (for the treasurer / accounts).
 */
export async function GET(req: Request) {
  return handle(async () => {
    await requireAdmin();
    const p = new URL(req.url).searchParams;
    const month = isMonth(p.get('month')) ? p.get('month')! : thisMonth();
    if (p.get('month') && !isMonth(p.get('month'))) return fail('Choose a month.');
    const [club, entries, coaches] = await Promise.all([
      getSettings(),
      entriesForMonth(month, null),
      query<{ id: string; name: string; email: string; role: string; active: boolean; hourly_rate: string }>(
        'SELECT id, name, email, role, active, hourly_rate FROM users ORDER BY name',
      ),
    ]);
    const nameOf = new Map(coaches.map((c) => [c.id, c.name]));

    if (p.get('format') === 'csv') {
      const rows = [
        CSV_HEADER,
        ...entries.map((e) =>
          csvRow({ ...e, coachName: nameOf.get(e.coachId) || '', invoiceNumber: invoiceNumber(club.invoicePrefix, month, { id: e.coachId, name: nameOf.get(e.coachId) || '' }) }),
        ),
      ];
      return new Response(toCsv(rows), {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${club.invoicePrefix}-${month}_all-coaches.csv"`,
          'Cache-Control': 'no-store',
        },
      });
    }

    const totals = coaches
      .map((c) => {
        const mine = entries.filter((e) => e.coachId === c.id);
        const minutes = mine.reduce((s, e) => s + e.paidMinutes, 0);
        return {
          coachId: c.id,
          name: c.name,
          email: c.email,
          role: c.role,
          active: c.active,
          hourlyRate: Number(c.hourly_rate),
          sessions: mine.length,
          hours: hoursDecimal(minutes),
          amount: Math.round(mine.reduce((s, e) => s + e.amount, 0) * 100) / 100,
          invoiceNumber: invoiceNumber(club.invoicePrefix, month, c),
        };
      })
      .filter((t) => t.active || t.sessions > 0);
    const grand = {
      sessions: entries.length,
      hours: hoursDecimal(entries.reduce((s, e) => s + e.paidMinutes, 0)),
      amount: Math.round(entries.reduce((s, e) => s + e.amount, 0) * 100) / 100,
    };
    return ok({ month, totals, grand });
  });
}
