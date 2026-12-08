import { hashPassword, passwordProblem } from '@/lib/auth';
import { one } from '@/lib/db';
import { COACH_COLUMNS, toCoach } from '@/lib/data';
import { audit, body, fail, handle, ok, requireAdmin, text } from '@/lib/http';

/**
 * Admin edits a coach: name, email, role, rate, job title, active, or a new password.
 * A new password or deactivation signs the coach out everywhere. Accounts are never deleted.
 */
export async function PATCH(req: Request, ctx: RouteContext<'/api/coaches/[id]'>) {
  return handle(async () => {
    const admin = await requireAdmin();
    const { id } = await ctx.params;
    if (!/^[0-9a-f-]{36}$/i.test(id)) return fail('Coach not found.', 404);
    const current = await one(`SELECT ${COACH_COLUMNS} FROM users WHERE id = $1`, [id]);
    if (!current) return fail('Coach not found.', 404);
    const b = await body(req);

    const name = b.name !== undefined ? text(b.name, 80) : current.name;
    const email = b.email !== undefined ? String(b.email).trim().toLowerCase().slice(0, 200) : current.email;
    const role = b.role !== undefined ? (b.role === 'admin' ? 'admin' : 'coach') : current.role;
    const rate = b.hourlyRate !== undefined ? Number(b.hourlyRate) : Number(current.hourly_rate);
    const jobTitle = b.jobTitle !== undefined ? text(b.jobTitle, 60) || 'Basketball Coach' : current.job_title;
    const active = typeof b.active === 'boolean' ? b.active : current.active;
    if (!name) return fail('Enter the coach’s name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Enter a valid email address.');
    if (!(rate > 0 && rate <= 500)) return fail('Hourly rate: between £0.01 and £500.');

    // The club must always keep at least one active admin.
    if (current.role === 'admin' && current.active && (role !== 'admin' || !active)) {
      const others = await one<{ n: string }>(`SELECT count(*) AS n FROM users WHERE role = 'admin' AND active AND id <> $1`, [id]);
      if (Number(others?.n || 0) === 0) return fail('There must always be at least one active admin.');
    }

    let newHash: string | null = null;
    if (b.password !== undefined && b.password !== '') {
      const problem = passwordProblem(b.password);
      if (problem) return fail(problem);
      newHash = await hashPassword(String(b.password));
    }
    const signOut = !!newHash || (current.active && !active) || current.role !== role;

    const row = await one(
      `UPDATE users SET name = $2, email = $3, role = $4, hourly_rate = $5, job_title = $6, active = $7,
         password_hash = COALESCE($8, password_hash),
         session_version = session_version + CASE WHEN $9 THEN 1 ELSE 0 END,
         updated_at = now()
       WHERE id = $1 RETURNING ${COACH_COLUMNS}`,
      [id, name, email, role, Math.round(rate * 100) / 100, jobTitle, active, newHash, signOut],
    );
    await audit(admin.id, 'coach_update', `user:${id}`, {
      name,
      email,
      role,
      hourlyRate: rate,
      jobTitle,
      active,
      passwordReset: !!newHash,
    });
    return ok({ coach: toCoach(row) });
  });
}
