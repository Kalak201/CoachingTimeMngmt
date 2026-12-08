import { hashPassword, passwordProblem } from '@/lib/auth';
import { query } from '@/lib/db';
import { COACH_COLUMNS, toCoach } from '@/lib/data';
import { audit, body, fail, handle, ok, requireAdmin, text } from '@/lib/http';

export async function GET() {
  return handle(async () => {
    await requireAdmin();
    const rows = await query(`SELECT ${COACH_COLUMNS} FROM users ORDER BY active DESC, name`);
    return ok({ coaches: rows.map(toCoach) });
  });
}

/** Adds a coach (or another admin) with a starting password the admin passes on. */
export async function POST(req: Request) {
  return handle(async () => {
    const admin = await requireAdmin();
    const b = await body(req);
    const name = text(b.name, 80);
    const email = String(b.email ?? '').trim().toLowerCase().slice(0, 200);
    const role = b.role === 'admin' ? 'admin' : 'coach';
    const rate = Number(b.hourlyRate);
    const jobTitle = text(b.jobTitle, 60) || 'Basketball Coach';
    if (!name) return fail('Enter the coach’s name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Enter a valid email address.');
    if (!(rate > 0 && rate <= 500)) return fail('Hourly rate: between £0.01 and £500.');
    const problem = passwordProblem(b.password);
    if (problem) return fail(problem);
    const [row] = await query(
      `INSERT INTO users (name, email, role, password_hash, hourly_rate, job_title) VALUES ($1, $2, $3, $4, $5, $6) RETURNING ${COACH_COLUMNS}`,
      [name, email, role, await hashPassword(String(b.password)), Math.round(rate * 100) / 100, jobTitle],
    );
    await audit(admin.id, 'coach_create', `user:${row.id}`, { name, email, role, hourlyRate: rate });
    return ok({ coach: toCoach(row) }, 201);
  });
}
