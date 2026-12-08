import { checkPassword, setSessionCookie } from '@/lib/auth';
import { one, query } from '@/lib/db';
import { audit, body, fail, handle, ok } from '@/lib/http';

const WINDOW_MIN = 15;
const MAX_FAILS = 8;

export async function POST(req: Request) {
  return handle(async () => {
    const b = await body(req);
    const email = String(b.email ?? '').trim().toLowerCase().slice(0, 200);
    const password = String(b.password ?? '');
    if (!email || !password) return fail('Enter your email and password.');

    const recent = await one<{ n: string }>(
      `SELECT count(*) AS n FROM login_attempts WHERE lower(email) = $1 AND ok = false AND at > now() - interval '${WINDOW_MIN} minutes'`,
      [email],
    );
    if (Number(recent?.n || 0) >= MAX_FAILS) return fail(`Too many tries. Wait ${WINDOW_MIN} minutes and try again.`, 429);

    const u = await one<{ id: string; password_hash: string; active: boolean; session_version: number; role: string }>(
      'SELECT id, password_hash, active, session_version, role FROM users WHERE lower(email) = $1',
      [email],
    );
    const good = !!u && u.active && (await checkPassword(password, u.password_hash));
    await query('INSERT INTO login_attempts (email, ok) VALUES ($1, $2)', [email, good]);
    if (!good || !u) return fail('That email and password don’t match an active account.', 401);

    await setSessionCookie(u.id, u.session_version);
    await audit(u.id, 'sign_in', `user:${u.id}`);
    return ok({ role: u.role });
  });
}
