import 'server-only';
import { createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { cookies } from 'next/headers';
import { one } from './db';

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export const COOKIE = 'lkts_session';
const SESSION_DAYS = 30;

export type Role = 'admin' | 'coach';
export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error('SESSION_SECRET must be set (at least 32 characters).');
  return s;
}

// ---------- passwords ----------

export const MIN_PASSWORD = 8;

export function passwordProblem(pw: unknown): string | null {
  if (typeof pw !== 'string' || pw.length < MIN_PASSWORD) return `Password: at least ${MIN_PASSWORD} characters.`;
  if (pw.length > 200) return 'Password is too long.';
  return null;
}

export async function hashPassword(pw: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(pw, salt, 64);
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`;
}

export async function checkPassword(pw: string, stored: string): Promise<boolean> {
  const [kind, saltB64, keyB64] = stored.split('$');
  if (kind !== 'scrypt' || !saltB64 || !keyB64) return false;
  const expected = Buffer.from(keyB64, 'base64');
  const actual = await scrypt(pw, Buffer.from(saltB64, 'base64'), expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

// ---------- signed session cookie ----------
// Payload: userId.version.expiry, signed with HMAC-SHA256. "version" lets an admin sign a
// user out everywhere (password reset, deactivation) by bumping users.session_version.

function sign(payload: string): string {
  return createHmac('sha256', secret()).update(payload).digest('base64url');
}

export function makeToken(userId: string, version: number, now = Date.now()): string {
  const payload = `${userId}.${version}.${now + SESSION_DAYS * 86_400_000}`;
  return `${payload}.${sign(payload)}`;
}

export function readToken(token: string | undefined, now = Date.now()): { userId: string; version: number } | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 4) return null;
  const [userId, version, expiry, sig] = parts;
  const expected = sign(`${userId}.${version}.${expiry}`);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  if (!(Number(expiry) > now)) return null;
  return { userId, version: Number(version) };
}

export async function setSessionCookie(userId: string, version: number): Promise<void> {
  (await cookies()).set(COOKIE, makeToken(userId, version), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_DAYS * 86_400,
  });
}

export async function clearSessionCookie(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

/** The signed-in user, or null. Checks the account is still active and the session not revoked. */
export async function currentUser(): Promise<CurrentUser | null> {
  const t = readToken((await cookies()).get(COOKIE)?.value);
  if (!t || !/^[0-9a-f-]{36}$/i.test(t.userId)) return null;
  const u = await one<{ id: string; name: string; email: string; role: Role; active: boolean; session_version: number }>(
    'SELECT id, name, email, role, active, session_version FROM users WHERE id = $1',
    [t.userId],
  );
  if (!u || !u.active || u.session_version !== t.version) return null;
  return { id: u.id, name: u.name, email: u.email, role: u.role };
}
