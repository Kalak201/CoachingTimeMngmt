import { checkPassword, hashPassword, passwordProblem, setSessionCookie } from '@/lib/auth';
import { one } from '@/lib/db';
import { COACH_COLUMNS, toCoach } from '@/lib/data';
import { audit, body, fail, handle, ok, requireUser } from '@/lib/http';
import { normalisePayDetails } from '@/lib/pay-details';

/** My profile, rate and invoice details. */
export async function GET() {
  return handle(async () => {
    const u = await requireUser();
    const row = await one(`SELECT ${COACH_COLUMNS} FROM users WHERE id = $1`, [u.id]);
    return ok({ me: toCoach(row) });
  });
}

/** Save my invoice details (UTR, address, bank), or change my password. */
export async function PUT(req: Request) {
  return handle(async () => {
    const u = await requireUser();
    const b = await body(req);

    if (b.newPassword !== undefined) {
      const row = await one<{ password_hash: string }>('SELECT password_hash FROM users WHERE id = $1', [u.id]);
      if (!row || !(await checkPassword(String(b.currentPassword ?? ''), row.password_hash))) return fail('Your current password isn’t right.');
      const problem = passwordProblem(b.newPassword);
      if (problem) return fail(problem);
      const updated = await one<{ session_version: number }>(
        'UPDATE users SET password_hash = $2, session_version = session_version + 1, updated_at = now() WHERE id = $1 RETURNING session_version',
        [u.id, await hashPassword(String(b.newPassword))],
      );
      // Signed out on every other device; stays signed in here.
      await setSessionCookie(u.id, updated!.session_version);
      await audit(u.id, 'password_change', `user:${u.id}`);
      return ok({ message: 'Password changed.' });
    }

    const c = normalisePayDetails(b);
    if (!c.ok) return fail(c.message);
    const d = c.details;
    const row = await one(
      `UPDATE users SET utr_number = $2, bank_name = $3, bank_account_name = $4, bank_sort_code = $5, bank_account_number = $6,
         address = $7, updated_at = now() WHERE id = $1 RETURNING ${COACH_COLUMNS}`,
      [u.id, d.utrNumber, d.bankName, d.bankAccountName, d.bankSortCode, d.bankAccountNumber, d.address],
    );
    // Bank details themselves are not copied into the log.
    await audit(u.id, 'pay_details_update', `user:${u.id}`, { fields: Object.keys(d).filter((k) => (d as any)[k]) });
    return ok({ me: toCoach(row), message: 'Saved.' });
  });
}
