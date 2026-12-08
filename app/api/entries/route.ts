import { one } from '@/lib/db';
import { ENTRY_COLUMNS, entriesForMonth, toEntry, toSession } from '@/lib/data';
import { isMonth, thisMonth } from '@/lib/dates';
import { checkEntryInput, payFor } from '@/lib/entries';
import { audit, body, fail, handle, ok, requireUser } from '@/lib/http';

/** A month's timesheet. Coaches see their own; the admin can pass coachId (or "all"). */
export async function GET(req: Request) {
  return handle(async () => {
    const u = await requireUser();
    const p = new URL(req.url).searchParams;
    const month = isMonth(p.get('month')) ? p.get('month')! : thisMonth();
    let coachId: string | null = u.id;
    if (u.role === 'admin') {
      const asked = p.get('coachId');
      coachId = asked === 'all' ? null : asked && /^[0-9a-f-]{36}$/i.test(asked) ? asked : u.id;
    }
    return ok({ month, entries: await entriesForMonth(month, coachId) });
  });
}

/** Log a session. Pay is worked out here from the session times and the coach's rate. */
export async function POST(req: Request) {
  return handle(async () => {
    const u = await requireUser();
    const b = await body(req);
    const coachId = u.role === 'admin' && typeof b.coachId === 'string' && b.coachId ? b.coachId : u.id;
    const c = checkEntryInput(b);
    if (!c.ok) return fail(c.message);

    const coach = await one<{ id: string; hourly_rate: string; active: boolean }>('SELECT id, hourly_rate, active FROM users WHERE id = $1', [
      /^[0-9a-f-]{36}$/i.test(coachId) ? coachId : '00000000-0000-0000-0000-000000000000',
    ]);
    if (!coach || !coach.active) return fail('Coach not found.', 404);
    const sid = String(b.sessionId ?? '');
    const sRow = /^[0-9a-f-]{36}$/i.test(sid) ? await one('SELECT * FROM sessions WHERE id = $1 AND active', [sid]) : null;
    if (!sRow) return fail('Choose a session.');
    const session = toSession(sRow);
    const rate = Number(coach.hourly_rate);
    const pay = payFor(session, c.input, rate);

    const clash = await one(
      'SELECT 1 FROM entries WHERE coach_id = $1 AND session_id = $2 AND work_date = $3 AND deleted_at IS NULL',
      [coach.id, session.id, c.input.date],
    );
    if (clash) return fail('That session is already on the timesheet for this date. Edit it instead.', 409);

    const row = await one(
      `WITH ins AS (
         INSERT INTO entries (coach_id, session_id, work_date, session_name, group_name, venue, session_start, session_end,
           actual_start, actual_end, paid_minutes, rate, amount, notes, created_by, updated_by, venue_code)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $15, $16) RETURNING *)
       SELECT ${ENTRY_COLUMNS} FROM ins e JOIN users u ON u.id = e.coach_id`,
      [
        coach.id,
        session.id,
        c.input.date,
        session.name,
        session.groupName,
        session.venue,
        session.startMin,
        session.endMin,
        c.input.actualStart,
        c.input.actualEnd,
        pay.paidMinutes,
        rate,
        pay.amount,
        c.input.notes,
        u.id,
        session.venueCode,
      ],
    );
    await audit(u.id, 'entry_create', `entry:${row!.id}`, { coachId: coach.id, date: c.input.date, sessionId: session.id, amount: pay.amount });
    return ok({ entry: toEntry(row) }, 201);
  });
}
