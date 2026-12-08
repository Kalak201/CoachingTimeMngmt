import { one } from '@/lib/db';
import { toSession } from '@/lib/data';
import { audit, body, fail, handle, ok, requireAdmin } from '@/lib/http';
import { checkSessionInput } from '@/lib/session-input';

/**
 * Edit a session, or archive / restore it ({ active }). Sessions are never deleted: past
 * timesheet lines keep their own copy of the session details either way.
 */
export async function PATCH(req: Request, ctx: RouteContext<'/api/sessions/[id]'>) {
  return handle(async () => {
    const admin = await requireAdmin();
    const { id } = await ctx.params;
    if (!/^[0-9a-f-]{36}$/i.test(id)) return fail('Session not found.', 404);
    const b = await body(req);

    if (typeof b.active === 'boolean' && Object.keys(b).length === 1) {
      const row = await one('UPDATE sessions SET active = $2, updated_at = now() WHERE id = $1 RETURNING *', [id, b.active]);
      if (!row) return fail('Session not found.', 404);
      await audit(admin.id, b.active ? 'session_restore' : 'session_archive', `session:${id}`);
      return ok({ session: toSession(row) });
    }

    const c = checkSessionInput(b);
    if (!c.ok) return fail(c.message);
    const s = c.input;
    const row = await one(
      `UPDATE sessions SET name = $2, group_name = $3, venue = $4, weekdays = $5, start_min = $6, end_min = $7, venue_code = $8, updated_at = now()
       WHERE id = $1 RETURNING *`,
      [id, s.name, s.groupName, s.venue, s.weekdays, s.startMin, s.endMin, s.venueCode],
    );
    if (!row) return fail('Session not found.', 404);
    await audit(admin.id, 'session_update', `session:${id}`, { ...s });
    return ok({ session: toSession(row) });
  });
}
