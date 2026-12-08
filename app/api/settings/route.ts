import { query } from '@/lib/db';
import { getSettings } from '@/lib/data';
import { audit, body, fail, handle, ok, requireAdmin, requireUser } from '@/lib/http';
import { normaliseSettings } from '@/lib/settings';

export async function GET() {
  return handle(async () => {
    await requireUser();
    return ok({ settings: await getSettings() });
  });
}

export async function PUT(req: Request) {
  return handle(async () => {
    const admin = await requireAdmin();
    const c = normaliseSettings(await body(req));
    if (!c.ok) return fail(c.message);
    await query(
      `INSERT INTO settings (key, value) VALUES ('club', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
      [JSON.stringify(c.settings)],
    );
    await audit(admin.id, 'settings_update', 'settings:club', { ...c.settings });
    return ok({ settings: c.settings, message: 'Saved.' });
  });
}
