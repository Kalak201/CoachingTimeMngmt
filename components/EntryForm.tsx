'use client';

import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/client';
import { dateLabel, todayLondon, weekdayOf, WEEKDAYS } from '@/lib/dates';
import { amountFor, computePay, duration, hhmm, money, toMinutes } from '@/lib/pay';
import type { Entry, Session } from '@/lib/data';
import { Button, Field, Input, Modal, Notice, Textarea, cx } from './ui';

interface Props {
  open: boolean;
  onClose: () => void;
  onSaved: (message: string) => void;
  sessions: Session[];
  /** Line being edited, or null to add one. */
  entry: Entry | null;
  /** Whose timesheet (admin logging for a coach). */
  coachId: string;
  rate: number;
  defaultDate: string;
}

export function EntryForm({ open, onClose, onSaved, sessions, entry, coachId, rate, defaultDate }: Props) {
  const [date, setDate] = useState(defaultDate);
  const [sessionId, setSessionId] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [notes, setNotes] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setBusy(false);
    if (entry) {
      setDate(entry.date);
      setSessionId(entry.sessionId);
      setStart(hhmm(entry.actualStart));
      setEnd(hhmm(entry.actualEnd));
      setNotes(entry.notes);
      setShowAll(!sessions.some((s) => s.id === entry.sessionId && s.weekdays.includes(weekdayOf(entry.date))));
    } else {
      setDate(defaultDate);
      setSessionId('');
      setStart('');
      setEnd('');
      setNotes('');
      setShowAll(false);
    }
  }, [open, entry, defaultDate, sessions]);

  const weekday = date ? weekdayOf(date) : -1;
  const onDay = useMemo(() => sessions.filter((s) => s.weekdays.includes(weekday)), [sessions, weekday]);
  const choices = showAll ? sessions : onDay;
  // An edited line whose session was archived since: keep it selectable.
  const keptSession: Session | null =
    entry && !sessions.some((s) => s.id === entry.sessionId)
      ? { id: entry.sessionId, name: entry.sessionName, groupName: entry.groupName, venue: entry.venue, venueCode: entry.venueCode, venueCodeSet: '', weekdays: [], startMin: entry.sessionStart, endMin: entry.sessionEnd, active: false }
      : null;
  const allChoices = keptSession ? [keptSession, ...choices] : choices;
  const session = allChoices.find((s) => s.id === sessionId) || null;

  const pickSession = (id: string) => {
    setSessionId(id);
    const s = allChoices.find((x) => x.id === id);
    // Times start as the session times: the coach only changes them if they differ.
    if (s) {
      setStart(hhmm(s.startMin));
      setEnd(hhmm(s.endMin));
    }
  };

  const a = toMinutes(start);
  const b = toMinutes(end);
  const preview = session && a !== null && b !== null && b > a ? computePay({ sessionStart: session.startMin, sessionEnd: session.endMin, actualStart: a, actualEnd: b }) : null;
  const lineRate = entry ? entry.rate : rate;

  const save = async () => {
    setError('');
    if (!session) return setError('Choose a session.');
    setBusy(true);
    const payload = { coachId, sessionId, date, actualStart: start, actualEnd: end, notes };
    const r = entry ? await api(`/api/entries/${entry.id}`, { method: 'PATCH', body: payload }) : await api('/api/entries', { body: payload });
    setBusy(false);
    if (!r.ok) return setError(r.data.error || 'Couldn’t save.');
    onSaved(entry ? 'Session updated.' : 'Session added to your timesheet.');
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={entry ? 'Edit session' : 'Log a session'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={busy || !session}>
            {busy ? 'Saving…' : entry ? 'Save changes' : 'Add to timesheet'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Date">
          <Input
            type="date"
            max={todayLondon()}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              if (!entry) setSessionId('');
            }}
          />
        </Field>

        <div>
          <div className="flex items-baseline justify-between mb-1.5">
            <span className="text-sm font-medium text-slate-800">Session</span>
            <button type="button" onClick={() => setShowAll(!showAll)} className="text-xs font-semibold text-brand hover:underline">
              {showAll ? `Only ${date ? WEEKDAYS[weekday] : 'that day'}’s sessions` : 'Show all sessions'}
            </button>
          </div>
          {allChoices.length ? (
            <div className="space-y-2" role="radiogroup" aria-label="Session">
              {allChoices.map((s) => (
                <button
                  type="button"
                  role="radio"
                  aria-checked={s.id === sessionId}
                  key={s.id}
                  onClick={() => pickSession(s.id)}
                  className={cx(
                    'w-full text-left rounded-lg border px-3.5 py-2.5 transition',
                    s.id === sessionId ? 'border-brand bg-brand/5 ring-2 ring-brand/20' : 'border-slate-300 hover:border-slate-400 bg-white',
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-slate-900">{s.name}</span>
                    <span className="text-sm font-medium text-slate-700 tabular-nums">
                      {hhmm(s.startMin)}–{hhmm(s.endMin)}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">{[s.groupName, s.venue].filter(Boolean).join(' · ')}</div>
                </button>
              ))}
            </div>
          ) : (
            <Notice>
              No sessions run on {date ? dateLabel(date).split(' ')[0] : 'that day'}.{' '}
              <button type="button" className="font-semibold text-brand underline" onClick={() => setShowAll(true)}>
                Show all sessions
              </button>
            </Notice>
          )}
        </div>

        {session ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Started">
                <Input type="time" value={start} onChange={(e) => setStart(e.target.value)} />
              </Field>
              <Field label="Finished">
                <Input type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
              </Field>
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-3">
              {preview ? (
                <div className="flex items-center justify-between">
                  <div className="text-sm text-slate-700">
                    Paid <span className="font-semibold text-slate-900">{duration(preview.paidMinutes)}</span>
                    <span className="text-slate-500"> of {duration(preview.sessionMinutes)}</span> at {money(lineRate)}/h
                  </div>
                  <div className="text-base font-bold text-slate-900 tabular-nums">{money(amountFor(preview.paidMinutes, lineRate))}</div>
                </div>
              ) : (
                <div className="text-sm text-slate-600">Enter a start and finish time.</div>
              )}
              <p className="text-xs text-slate-500 mt-1.5">
                Paid for the session’s time only. A late start isn’t deducted; an early finish is (paid up to the finish time).
              </p>
            </div>
            <Field label="Notes (optional)">
              <Textarea rows={2} maxLength={300} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. covered for another coach" />
            </Field>
          </>
        ) : null}

        {error ? <Notice tone="error">{error}</Notice> : null}
      </div>
    </Modal>
  );
}
