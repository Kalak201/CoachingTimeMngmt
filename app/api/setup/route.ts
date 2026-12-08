import { hashPassword, passwordProblem, setSessionCookie } from '@/lib/auth';
import { transaction } from '@/lib/db';
import { audit, body, fail, handle, ok, text } from '@/lib/http';

/** Creates the first admin account. Only works while the app has no accounts at all. */
export async function POST(req: Request) {
  return handle(async () => {
    const b = await body(req);
    const name = text(b.name, 80);
    const email = String(b.email ?? '').trim().toLowerCase().slice(0, 200);
    if (!name) return fail('Enter your name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Enter a valid email address.');
    const problem = passwordProblem(b.password);
    if (problem) return fail(problem);
    const hash = await hashPassword(String(b.password));

    const created = await transaction(async (c) => {
      await c.query('LOCK TABLE users IN EXCLUSIVE MODE');
      const any = await c.query('SELECT 1 FROM users LIMIT 1');
      if (any.rowCount) return null;
      const r = await c.query<{ id: string; session_version: number }>(
        `INSERT INTO users (name, email, role, password_hash) VALUES ($1, $2, 'admin', $3) RETURNING id, session_version`,
        [name, email, hash],
      );
      return r.rows[0];
    });
    if (!created) return fail('The app is already set up. Sign in instead.', 409);
    await setSessionCookie(created.id, created.session_version);
    await audit(created.id, 'setup_first_admin', `user:${created.id}`);
    return ok({}, 201);
  });
}
