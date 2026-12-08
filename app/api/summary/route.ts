import { query } from '@/lib/db';
import { getSettings } from '@/lib/data';
import { addMonths, thisMonth } from '@/lib/dates';
import { invoiceNumber } from '@/lib/invoice';
import { handle, ok, requireUser } from '@/lib/http';
import { hoursDecimal } from '@/lib/pay';

/** Month-by-month totals for one coach (last 12 months, newest first): the invoice list. */
export async function GET(req: Request) {
  return handle(async () => {
    const u = await requireUser();
    const asked = new URL(req.url).searchParams.get('coachId');
    const coachId = u.role === 'admin' && asked && /^[0-9a-f-]{36}$/i.test(asked) ? asked : u.id;
    const now = thisMonth();
    const from = `${addMonths(now, -11)}-01`;
    const [rows, club, coach] = await Promise.all([
      query<{ month: string; sessions: string; minutes: string; amount: string }>(
        `SELECT to_char(work_date, 'YYYY-MM') AS month, count(*) AS sessions, sum(paid_minutes) AS minutes, sum(amount) AS amount
         FROM entries WHERE coach_id = $1 AND deleted_at IS NULL AND work_date >= $2 GROUP BY 1`,
        [coachId, from],
      ),
      getSettings(),
      query<{ id: string; name: string }>('SELECT id, name FROM users WHERE id = $1', [coachId]),
    ]);
    const byMonth = new Map(rows.map((r) => [r.month, r]));
    const months = Array.from({ length: 12 }, (_, i) => addMonths(now, -i)).map((m) => {
      const r = byMonth.get(m);
      return {
        month: m,
        sessions: Number(r?.sessions || 0),
        hours: hoursDecimal(Number(r?.minutes || 0)),
        amount: Math.round(Number(r?.amount || 0) * 100) / 100,
        invoiceNumber: coach[0] ? invoiceNumber(club.invoicePrefix, m, coach[0]) : '',
      };
    });
    return ok({ coachId, months });
  });
}
