# CoachingTimeMngmt – LK Timesheets

Coach timesheets and monthly invoices for London Knights Basketball Club. A standalone app: its own
database, its own logins and no link to the club app or website.

## What it does

- **Coaches** sign in and log each session they coached: pick the date, pick the session, adjust the
  start / finish times if they differ.
- **Pay rule** (same as the club app): paid for the session's time only. A late start isn't deducted;
  an early finish is (paid up to the finish time). No overtime.
- **Invoices**: one per coach per month, built from the timesheet. Download as **PDF** (ready to send)
  or **CSV**.
- **Admin**: month overview of every coach with their invoices, an all-coaches CSV for the treasurer,
  coaches (add, rate, reset password, deactivate), the club's sessions, and the club details printed
  on invoices.

Nothing is ever hard-deleted: removed timesheet lines are kept (marked removed), sessions and
coaches are archived / deactivated, and every change is recorded in `audit_log`. A line keeps the
rate and session details it was logged with, so later changes never rewrite past pay.

## Running it

Needs Node 20+ and a Postgres database.

```bash
cp .env.example .env.local   # fill in DATABASE_URL and SESSION_SECRET
npm install
npm run dev                  # http://localhost:3000
```

The database tables are created automatically on first start (`lib/schema.ts`), with the club's
weekly timetable loaded into an empty database. The first visit asks you to create the admin account.

## Environment

| Variable | What |
|---|---|
| `DATABASE_URL` | Postgres connection string (Neon in production) |
| `SESSION_SECRET` | 32+ random characters; signs the sign-in cookie. Changing it signs everyone out. |

## Checks

```bash
npm test           # pay rule, validation, invoice maths, PDF and CSV
npm run typecheck
npm run lint
npm run build
```

## Where things are

| Path | |
|---|---|
| `lib/pay.ts` | The pay rule |
| `lib/invoice.ts`, `lib/invoice-pdf.ts`, `lib/csv.ts` | Invoice maths, PDF and CSV |
| `lib/schema.ts` | Database tables (add a new migration; never edit a shipped one) |
| `app/api/*` | Server routes (every write checks who is signed in) |
| `app/*` | Screens |
