import { timetableSql } from './club-timetable';

/**
 * Database changes, applied in order on server start (lib/db.ts). Never edit one that has
 * shipped: add a new one.
 */
export const MIGRATIONS: { id: string; sql: string }[] = [
  {
    id: '001_initial',
    sql: `
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  role text NOT NULL CHECK (role IN ('admin', 'coach')),
  password_hash text NOT NULL,
  hourly_rate numeric(8,2) NOT NULL DEFAULT 20,
  job_title text NOT NULL DEFAULT 'Basketball Coach',
  utr_number text NOT NULL DEFAULT '',
  bank_name text NOT NULL DEFAULT '',
  bank_account_name text NOT NULL DEFAULT '',
  bank_sort_code text NOT NULL DEFAULT '',
  bank_account_number text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  active boolean NOT NULL DEFAULT true,
  session_version integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email_key ON users (lower(email));

CREATE TABLE sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  group_name text NOT NULL DEFAULT '',
  venue text NOT NULL DEFAULT '',
  weekdays smallint[] NOT NULL DEFAULT '{}',
  start_min smallint NOT NULL CHECK (start_min BETWEEN 0 AND 1439),
  end_min smallint NOT NULL CHECK (end_min BETWEEN 1 AND 1440),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_min > start_min)
);

-- One line per coach per session per day. The session's details and the coach's rate are
-- copied onto the line, so later changes to a session or a rate never rewrite past pay.
CREATE TABLE entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  coach_id uuid NOT NULL REFERENCES users(id),
  session_id uuid NOT NULL REFERENCES sessions(id),
  work_date date NOT NULL,
  session_name text NOT NULL,
  group_name text NOT NULL,
  venue text NOT NULL,
  session_start smallint NOT NULL,
  session_end smallint NOT NULL,
  actual_start smallint NOT NULL,
  actual_end smallint NOT NULL,
  paid_minutes integer NOT NULL,
  rate numeric(8,2) NOT NULL,
  amount numeric(10,2) NOT NULL,
  notes text NOT NULL DEFAULT '',
  created_by uuid NOT NULL REFERENCES users(id),
  updated_by uuid NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  deleted_by uuid REFERENCES users(id),
  CHECK (actual_end > actual_start)
);
CREATE UNIQUE INDEX entries_one_per_session_day ON entries (coach_id, session_id, work_date) WHERE deleted_at IS NULL;
CREATE INDEX entries_by_month ON entries (work_date) WHERE deleted_at IS NULL;

CREATE TABLE settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE login_attempts (
  id bigserial PRIMARY KEY,
  email text NOT NULL,
  ok boolean NOT NULL,
  at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX login_attempts_recent ON login_attempts (lower(email), at);

-- Who changed what, kept for the club's records.
CREATE TABLE audit_log (
  id bigserial PRIMARY KEY,
  actor_id uuid REFERENCES users(id),
  action text NOT NULL,
  target text NOT NULL,
  detail jsonb NOT NULL DEFAULT '{}',
  at timestamptz NOT NULL DEFAULT now()
);
`,
  },
  {
    // The club's weekly timetable, so coaches can log time from day one (empty database only).
    id: '002_club_timetable',
    sql: timetableSql(),
  },
  {
    // Short venue code for the invoice (empty = worked out from the venue name, lib/venue-code.ts).
    id: '003_venue_code',
    sql: `
ALTER TABLE sessions ADD COLUMN venue_code text NOT NULL DEFAULT '';
ALTER TABLE entries ADD COLUMN venue_code text NOT NULL DEFAULT '';
`,
  },
];
