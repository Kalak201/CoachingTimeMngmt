'use client';

import { useCallback, useEffect, useState } from 'react';
import { AppShell, useMe } from '@/components/AppShell';
import { CoachPicker } from '@/components/CoachPicker';
import { EntryForm } from '@/components/EntryForm';
import { MonthPicker } from '@/components/MonthPicker';
import { Badge, Button, Card, Empty, LinkButton, Notice, PageHeader, Spinner, Stat } from '@/components/ui';
import { api } from '@/lib/client';
import type { Entry, Session } from '@/lib/data';
import { dateLabel, monthLabel, monthRange, thisMonth, todayLondon } from '@/lib/dates';
import { duration, hhmm, hoursDecimal, money } from '@/lib/pay';

export default function Page() {
  return (
    <AppShell>
      <Timesheet />
    </AppShell>
  );
}

function Timesheet() {
  const me = useMe();
  const [month, setMonth] = useState(thisMonth());
  const [coachId, setCoachId] = useState(me.id);
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [rate, setRate] = useState(0);
  const [editing, setEditing] = useState<Entry | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);
  const [loadError, setLoadError] = useState('');

  const load = useCallback(async () => {
    setLoadError('');
    const r = await api<{ entries: Entry[] }>(`/api/entries?month=${month}&coachId=${coachId}`);
    if (!r.ok) return setLoadError(r.data.error || 'Couldn’t load the timesheet.');
    setEntries(r.data.entries);
  }, [month, coachId]);

  useEffect(() => {
    setEntries(null);
    load();
  }, [load]);

  useEffect(() => {
    api<{ sessions: Session[] }>('/api/sessions').then(({ data }) => setSessions(data.sessions || []));
  }, []);

  useEffect(() => {
    if (coachId === me.id) api<{ me: { hourlyRate: number } }>('/api/me').then(({ data }) => setRate(data.me?.hourlyRate || 0));
    else api<{ coaches: { id: string; hourlyRate: number }[] }>('/api/coaches').then(({ data }) => setRate(data.coaches?.find((c) => c.id === coachId)?.hourlyRate || 0));
  }, [coachId, me.id]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const remove = async (e: Entry) => {
    if (!window.confirm(`Remove ${e.sessionName} on ${dateLabel(e.date)} from the timesheet?`)) return;
    const r = await api(`/api/entries/${e.id}`, { method: 'DELETE' });
    setToast(r.ok ? { text: 'Removed from the timesheet.', tone: 'success' } : { text: r.data.error || 'Couldn’t remove it.', tone: 'error' });
    load();
  };

  const { last } = monthRange(month);
  const today = todayLondon();
  const defaultDate = today < last ? today : last;
  const minutes = (entries || []).reduce((s, e) => s + e.paidMinutes, 0);
  const total = (entries || []).reduce((s, e) => s + e.amount, 0);
  const forSomeoneElse = coachId !== me.id;

  // Group lines by day, newest day first.
  const days = new Map<string, Entry[]>();
  for (const e of [...(entries || [])].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.actualStart - b.actualStart))) {
    days.set(e.date, [...(days.get(e.date) || []), e]);
  }

  return (
    <>
      <PageHeader
        title={forSomeoneElse ? 'Timesheet' : 'My timesheet'}
        subtitle="Log each session you coached. Pay is worked out from the session times."
        actions={
          <>
            {me.role === 'admin' ? <CoachPicker value={coachId} onChange={setCoachId} meId={me.id} /> : null}
            <MonthPicker month={month} onChange={setMonth} />
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              + Log a session
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-6">
        <Stat label="Sessions" value={entries ? entries.length : '–'} sub={monthLabel(month)} />
        <Stat label="Paid hours" value={entries ? hoursDecimal(minutes).toFixed(2) : '–'} sub={entries ? duration(minutes) : undefined} />
        <Stat label="Total" value={entries ? money(total) : '–'} sub={rate ? `at ${money(rate)}/h` : undefined} />
      </div>

      {toast ? (
        <div className="mb-4">
          <Notice tone={toast.tone}>{toast.text}</Notice>
        </div>
      ) : null}

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200">
          <h2 className="text-sm font-bold text-slate-900">{monthLabel(month)}</h2>
          <div className="flex gap-2">
            <LinkButton href={`/api/invoice?month=${month}&coachId=${coachId}`} newTab>
              View invoice (PDF)
            </LinkButton>
            <LinkButton href={`/api/invoice?month=${month}&coachId=${coachId}&format=csv`} download>
              CSV
            </LinkButton>
          </div>
        </div>
        {loadError ? (
          <div className="p-5">
            <Notice tone="error">{loadError}</Notice>
          </div>
        ) : !entries ? (
          <Spinner />
        ) : !entries.length ? (
          <Empty title="No sessions logged this month">Use “Log a session” after each session you coach.</Empty>
        ) : (
          <ul className="divide-y divide-slate-100">
            {[...days.entries()].map(([day, list]) => (
              <li key={day} className="px-5 py-3">
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">{dateLabel(day)}</div>
                <ul className="space-y-2">
                  {list.map((e) => {
                    const partial = e.paidMinutes < e.sessionEnd - e.sessionStart;
                    return (
                      <li key={e.id} className="flex flex-wrap items-center gap-x-4 gap-y-2">
                        <div className="flex-1 min-w-52">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900">{e.sessionName}</span>
                            {partial ? <Badge tone="amber">Part session</Badge> : null}
                          </div>
                          <div className="text-xs text-slate-600 mt-0.5">
                            {[e.groupName, e.venue].filter(Boolean).join(' · ')} · session {hhmm(e.sessionStart)}–{hhmm(e.sessionEnd)}
                          </div>
                          {e.notes ? <div className="text-xs text-slate-500 mt-0.5 italic">{e.notes}</div> : null}
                        </div>
                        <div className="text-sm text-slate-700 tabular-nums w-28">
                          {hhmm(e.actualStart)}–{hhmm(e.actualEnd)}
                          <div className="text-xs text-slate-500">paid {duration(e.paidMinutes)}</div>
                        </div>
                        <div className="text-sm font-bold text-slate-900 tabular-nums w-20 text-right">{money(e.amount)}</div>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            className="h-8 px-2.5"
                            onClick={() => {
                              setEditing(e);
                              setFormOpen(true);
                            }}
                          >
                            Edit
                          </Button>
                          <Button variant="ghost" className="h-8 px-2.5 text-red-700 hover:bg-red-50" onClick={() => remove(e)}>
                            Remove
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <EntryForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={(text) => {
          setFormOpen(false);
          setToast({ text, tone: 'success' });
          load();
        }}
        sessions={sessions}
        entry={editing}
        coachId={coachId}
        rate={rate}
        defaultDate={defaultDate}
      />
    </>
  );
}
