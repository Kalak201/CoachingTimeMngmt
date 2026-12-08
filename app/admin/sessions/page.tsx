'use client';

import { useCallback, useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { Badge, Button, Card, Empty, Field, Input, Modal, Notice, PageHeader, Spinner, cx } from '@/components/ui';
import { api } from '@/lib/client';
import type { Session } from '@/lib/data';
import { WEEKDAYS, WEEKDAYS_SHORT } from '@/lib/dates';
import { duration, hhmm } from '@/lib/pay';
import { venueCode } from '@/lib/venue-code';

export default function Page() {
  return (
    <AppShell adminOnly>
      <Sessions />
    </AppShell>
  );
}

const blank = { name: '', groupName: '', venue: '', venueCode: '', weekdays: [] as number[], start: '', end: '' };
// Monday first, as the club week reads.
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

function Sessions() {
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [editing, setEditing] = useState<Session | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api<{ sessions: Session[] }>('/api/sessions?all=1').then(({ data }) => setSessions(data.sessions || [])), []);
  useEffect(() => {
    load();
  }, [load]);

  const startAdd = () => {
    setEditing(null);
    setForm(blank);
    setError('');
    setOpen(true);
  };
  const startEdit = (s: Session) => {
    setEditing(s);
    setForm({ name: s.name, groupName: s.groupName, venue: s.venue, venueCode: s.venueCodeSet, weekdays: s.weekdays, start: hhmm(s.startMin), end: hhmm(s.endMin) });
    setError('');
    setOpen(true);
  };

  const save = async () => {
    setBusy(true);
    setError('');
    const r = editing ? await api(`/api/sessions/${editing.id}`, { method: 'PATCH', body: form }) : await api('/api/sessions', { body: form });
    setBusy(false);
    if (!r.ok) return setError(r.data.error || 'Couldn’t save.');
    setOpen(false);
    load();
  };

  const setActive = async (s: Session, active: boolean) => {
    await api(`/api/sessions/${s.id}`, { method: 'PATCH', body: { active } });
    load();
  };

  const toggleDay = (d: number) =>
    setForm({ ...form, weekdays: form.weekdays.includes(d) ? form.weekdays.filter((x) => x !== d) : [...form.weekdays, d] });

  const byDay = (list: Session[]) =>
    DAY_ORDER.map((d) => ({ day: d, list: list.filter((s) => s.weekdays.includes(d)).sort((a, b) => a.startMin - b.startMin) })).filter((g) => g.list.length);

  const active = (sessions || []).filter((s) => s.active);
  const archived = (sessions || []).filter((s) => !s.active);

  return (
    <>
      <PageHeader
        title="Sessions"
        subtitle="The club’s regular sessions. Coaches pick one when they log time; pay is capped at the session length."
        actions={<Button onClick={startAdd}>+ Add session</Button>}
      />
      <Card>
        {!sessions ? (
          <Spinner />
        ) : !active.length ? (
          <Empty title="No sessions yet">Add each regular session: its day, times and venue.</Empty>
        ) : (
          <div className="divide-y divide-slate-100">
            {byDay(active).map((g) => (
              <section key={g.day} className="px-5 py-3">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">{WEEKDAYS[g.day]}</h2>
                <ul className="space-y-2">
                  {g.list.map((s) => (
                    <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-2">
                      <div className="w-28 text-sm font-semibold tabular-nums text-slate-900">
                        {hhmm(s.startMin)}–{hhmm(s.endMin)}
                        <div className="text-xs font-normal text-slate-500">{duration(s.endMin - s.startMin)}</div>
                      </div>
                      <div className="flex-1 min-w-48">
                        <div className="text-sm font-semibold text-slate-900">{s.name}</div>
                        <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-1.5">
                          {s.groupName ? <span>{s.groupName} ·</span> : null}
                          <span>{s.venue}</span>
                          <span className="font-mono font-semibold text-slate-700 bg-slate-100 rounded px-1" title="Venue code on invoices">
                            {s.venueCode}
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Button variant="ghost" className="h-8 px-2.5" onClick={() => startEdit(s)}>
                          Edit
                        </Button>
                        <Button variant="ghost" className="h-8 px-2.5" onClick={() => setActive(s, false)}>
                          Archive
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </Card>

      {archived.length ? (
        <Card className="mt-6">
          <h2 className="px-5 pt-4 text-sm font-bold text-slate-900">Archived</h2>
          <p className="px-5 text-xs text-slate-500">Hidden from coaches. Past timesheet lines are unaffected.</p>
          <ul className="divide-y divide-slate-100 mt-2">
            {archived.map((s) => (
              <li key={s.id} className="flex items-center gap-4 px-5 py-3">
                <div className="flex-1 text-sm text-slate-600">
                  <span className="font-semibold">{s.name}</span> · {s.weekdays.map((d) => WEEKDAYS_SHORT[d]).join(', ')} {hhmm(s.startMin)}–{hhmm(s.endMin)} · {s.venue}
                </div>
                <Badge>Archived</Badge>
                <Button variant="secondary" className="h-8 px-3" onClick={() => setActive(s, true)}>
                  Restore
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit session' : 'Add a session'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={save} disabled={busy}>
              {busy ? 'Saving…' : editing ? 'Save changes' : 'Add session'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Name" hint="As coaches know it, e.g. “U12 Saturday”.">
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Group / task (optional)" hint="Shown on the invoice line, e.g. “U12 Mixed – practice”.">
            <Input value={form.groupName} onChange={(e) => setForm({ ...form, groupName: e.target.value })} />
          </Field>
          <div className="grid grid-cols-[1fr_7rem] gap-3">
            <Field label="Venue">
              <Input value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} />
            </Field>
            <Field label="Code">
              <Input
                value={form.venueCode}
                maxLength={5}
                placeholder={venueCode(form.venue) || 'KLC'}
                onChange={(e) => setForm({ ...form, venueCode: e.target.value.toUpperCase() })}
                className="w-full font-mono uppercase"
              />
            </Field>
          </div>
          <p className="text-xs text-slate-500 -mt-2">
            The code goes in the invoice’s venue column; the full name is listed under the table. Leave it empty to use{' '}
            <span className="font-mono font-semibold">{venueCode(form.venue) || 'the automatic one'}</span>.
          </p>
          <div>
            <span className="block text-sm font-medium text-slate-800 mb-1.5">Day(s)</span>
            <div className="flex flex-wrap gap-1.5">
              {DAY_ORDER.map((d) => (
                <button
                  type="button"
                  key={d}
                  aria-pressed={form.weekdays.includes(d)}
                  onClick={() => toggleDay(d)}
                  className={cx(
                    'h-9 px-3 rounded-lg border text-sm font-semibold transition',
                    form.weekdays.includes(d) ? 'bg-brand text-white border-brand' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50',
                  )}
                >
                  {WEEKDAYS_SHORT[d]}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Starts">
              <Input type="time" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} />
            </Field>
            <Field label="Ends">
              <Input type="time" value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} />
            </Field>
          </div>
          {editing ? <p className="text-xs text-slate-500">Changes apply to sessions logged from now on; lines already logged keep their details.</p> : null}
          {error ? <Notice tone="error">{error}</Notice> : null}
        </div>
      </Modal>
    </>
  );
}
