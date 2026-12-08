import 'server-only';
import { connection, NextResponse } from 'next/server';
import { unstable_rethrow } from 'next/navigation';
import { currentUser, type CurrentUser } from './auth';
import { query } from './db';

export function ok(data: Record<string, unknown> = {}, status = 200) {
  return NextResponse.json({ success: true, ...data }, { status, headers: { 'Cache-Control': 'no-store' } });
}

export function fail(error: string, status = 400) {
  return NextResponse.json({ success: false, error }, { status, headers: { 'Cache-Control': 'no-store' } });
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Runs a route handler; turns thrown errors into a clean JSON reply (never a stack trace). */
export async function handle(fn: () => Promise<Response>): Promise<Response> {
  // Every API reply is per request (signed-in user, live data): never prerendered at build time.
  await connection();
  try {
    return await fn();
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof HttpError) return fail(e.message, e.status);
    if ((e as any)?.code === '23505') return fail('That already exists.', 409);
    console.error('[lk-timesheets]', e);
    return fail('Something went wrong on the server. Please try again.', 500);
  }
}

export async function requireUser(): Promise<CurrentUser> {
  const u = await currentUser();
  if (!u) throw new HttpError(401, 'Please sign in.');
  return u;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const u = await requireUser();
  if (u.role !== 'admin') throw new HttpError(403, 'Only the club admin can do that.');
  return u;
}

export async function body(req: Request): Promise<Record<string, any>> {
  try {
    const b = await req.json();
    return b && typeof b === 'object' && !Array.isArray(b) ? b : {};
  } catch {
    return {};
  }
}

export async function audit(actorId: string | null, action: string, target: string, detail: Record<string, unknown> = {}) {
  await query('INSERT INTO audit_log (actor_id, action, target, detail) VALUES ($1, $2, $3, $4)', [actorId, action, target, JSON.stringify(detail)]);
}

export const text = (v: unknown, max = 120) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
