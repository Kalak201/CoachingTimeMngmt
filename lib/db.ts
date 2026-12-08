import 'server-only';
import { Pool, type PoolClient } from 'pg';
import { MIGRATIONS } from './schema';

declare global {
  var __lkPool: Pool | undefined;
  var __lkReady: Promise<void> | undefined;
}

function pool(): Pool {
  if (!globalThis.__lkPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error('DATABASE_URL is not set.');
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(connectionString);
    // TLS for anything that isn't this machine; the URL's own sslmode is dropped so this
    // setting (verify the certificate) is the one used.
    const url = local ? connectionString : connectionString.replace(/([?&])sslmode=[^&]*&?/, '$1').replace(/[?&]$/, '');
    globalThis.__lkPool = new Pool({
      connectionString: url,
      max: 5,
      ssl: local ? undefined : { rejectUnauthorized: true },
    });
  }
  return globalThis.__lkPool;
}

/** Brings the database up to date once per server start (safe to run on every start). */
// One transaction, with a transaction-scoped lock: two servers starting together can't both
// apply a change, and it is safe through Neon's connection pooler (the lock ends with the
// transaction, so it can never be left behind on a pooled connection).
async function migrate(): Promise<void> {
  const client = await pool().connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(728301)');
    await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (id text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
    const done = new Set((await client.query<{ id: string }>('SELECT id FROM schema_migrations')).rows.map((r) => r.id));
    for (const m of MIGRATIONS) {
      if (done.has(m.id)) continue;
      await client.query(m.sql);
      await client.query('INSERT INTO schema_migrations (id) VALUES ($1)', [m.id]);
    }
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

async function ready(): Promise<void> {
  if (!globalThis.__lkReady) {
    globalThis.__lkReady = migrate().catch((e) => {
      globalThis.__lkReady = undefined;
      throw e;
    });
  }
  return globalThis.__lkReady;
}

export async function query<T extends Record<string, any> = Record<string, any>>(sql: string, params: unknown[] = []): Promise<T[]> {
  await ready();
  const res = await pool().query<T>(sql, params as any[]);
  return res.rows;
}

export async function one<T extends Record<string, any> = Record<string, any>>(sql: string, params: unknown[] = []): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] ?? null;
}

export async function transaction<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  await ready();
  const client = await pool().connect();
  try {
    await client.query('BEGIN');
    const out = await fn(client);
    await client.query('COMMIT');
    return out;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}
