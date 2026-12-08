import { one } from '@/lib/db';
import { ENTRY_COLUMNS, toEntry, toSession } from '@/lib/data';
import { checkEntryInput, payFor } from '@/lib/entries';
import { audit, body, fail, handle, ok, requireUser } from '@/lib/http';

async function load(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  return one(
    `SELECT ${ENTRY_COLUMNS}, e.session_id FROM entries e JOIN users u ON u.id = e.coach_id WHERE e.id = $1 AND e.deleted_at IS NULL`,
    [id],
  );
}

/**
 * Change a line's date, session, times or notes. The rate stays the one saved on the line;
 * if the session changes, its new details are copied on.
 */
export async function PATCH(req: Request, ctx: RouteContext<'/api/entries/[id]'>) {
  return handle(async () => {
    const u = await requireUser();
    const { id } = await ctx.params;
    const cur = await load(id);
    if (!cur || (u.role !== 'admin' && cur.coach_id !== u.id)) return fail('Line not found.', 404);
    const b = await body(req);
    const c = checkEntryInput(b);
    if (!c.ok) return fail(c.message);

    const sid = String(b.sessionId ?? cur.session_id);
    let sessionRow: any;
    if (sid === cur.session_id) {
      sessionRow = { start_min: cur.session_start, end_min: cur.session_end, name: cur.session_name, group_name: cur.group_name, venue: cur.venue, venue_code: cur.venue_code };
    } else {
      sessionRow = /^[0-9a-f-]{36}$/i.test(sid) ? await one('SELECT * FROM sessions WHERE id = $1 AND active', [sid]) : null;
      if (!sessionRow) return fail('Choose a session.');
    }
    const session = toSession({ ...sessionRow, id: sid, weekdays: sessionRow.weekdays || [] });
    const rate = Number(cur.rate);
    const pay = payFor(session, c.input, rate);

    const clash = await one(
      'SELECT 1 FROM entries WHERE coach_id = $1 AND session_id = $2 AND work_date = $3 AND deleted_at IS NULL AND id <> $4',
      [cur.coach_id, sid, c.input.date, id],
    );
    if (clash) return fail('That session is already on the timesheet for this date.', 409);

    const row = await one(
      `WITH upd AS (
         UPDATE entries SET session_id = $2, work_date = $3, session_name = $4, group_name = $5, venue = $6, session_start = $7,
           session_end = $8, actual_start = $9, actual_end = $10, paid_minutes = $11, amount = $12, notes = $13,
           updated_by = $14, venue_code = $15, updated_at = now()
         WHERE id = $1 RETURNING *)
       SELECT ${ENTRY_COLUMNS} FROM upd e JOIN users u ON u.id = e.coach_id`,
      [
        id,
        sid,
        c.input.date,
        session.name,
        session.groupName,
        session.venue,
        session.startMin,
        session.endMin,
        c.input.actualStart,
        c.input.actualEnd,
        pay.paidMinutes,
        pay.amount,
        c.input.notes,
        u.id,
        session.venueCode,
      ],
    );
    await audit(u.id, 'entry_update', `entry:${id}`, {
      before: { date: cur.work_date, start: cur.actual_start, end: cur.actual_end, amount: Number(cur.amount) },
      after: { date: c.input.date, start: c.input.actualStart, end: c.input.actualEnd, amount: pay.amount },
    });
    return ok({ entry: toEntry(row) });
  });
}

/** Removes a line from the timesheet. Kept in the database (marked removed) for the club's records. */
export async function DELETE(_req: Request, ctx: RouteContext<'/api/entries/[id]'>) {
  return handle(async () => {
    const u = await requireUser();
    const { id } = await ctx.params;
    const cur = await load(id);
    if (!cur || (u.role !== 'admin' && cur.coach_id !== u.id)) return fail('Line not found.', 404);
    await one('UPDATE entries SET deleted_at = now(), deleted_by = $2 WHERE id = $1', [id, u.id]);
    await audit(u.id, 'entry_remove', `entry:${id}`, { date: cur.work_date, amount: Number(cur.amount) });
    return ok({ message: 'Removed.' });
  });
}
