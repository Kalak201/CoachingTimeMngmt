import { currentUser } from '@/lib/auth';
import { one } from '@/lib/db';
import { handle, ok } from '@/lib/http';

/** Who is signed in, and whether the app still needs its first admin. */
export async function GET() {
  return handle(async () => {
    const user = await currentUser();
    const anyone = await one('SELECT 1 FROM users LIMIT 1');
    return ok({ user, needsSetup: !anyone });
  });
}
