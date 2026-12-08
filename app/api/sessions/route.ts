import { query } from '@/lib/db';
import { toSession } from '@/lib/data';
import { audit, body, fail, handle, ok, requireAdmin, requireUser } from '@/lib/http';
import { checkSessionInput } from '@/lib/session-input';

/** Club sessions. Everyone signed in reads them; ?all=1 (admin) includes archived ones. */
export async function GET(req: Request) {
  return handle(async () => {
    const u = await requireUser();
    const all = new URL(req.url).searchParams.get('all') === '1' && u.role === 'admin';
    const rows = await query(`SELECT * FROM sessions ${all ? '' : 'WHERE active'} ORDER BY active DESC, start_min, name`);
    return ok({ sessions: rows.map(toSession) });
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    const admin = await requireAdmin();
    const c = checkSessionInput(await body(req));
    if (!c.ok) return fail(c.message);
    const s = c.input;
    const [row] = await query(
      `INSERT INTO sessions (name, group_name, venue, venue_code, weekdays, start_min, end_min) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [s.name, s.groupName, s.venue, s.venueCode, s.weekdays, s.startMin, s.endMin],
    );
    await audit(admin.id, 'session_create', `session:${row.id}`, { ...s });
    return ok({ session: toSession(row) }, 201);
  });
}
